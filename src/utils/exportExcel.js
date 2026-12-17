import * as XLSX from 'xlsx';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { formatEventStats } from './storage.js';

function sanitizeName(name, fallback = 'evento') {
  const clean = String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return clean || fallback;
}

function safeSheetName(name, usedNames) {
  let base = String(name || 'Evento')
    .replace(/[\\/?*[\]:]/g, ' ')
    .trim()
    .slice(0, 28);
  if (!base) base = 'Evento';
  let candidate = base;
  let i = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    candidate = `${base.slice(0, 25)} ${i}`;
    i += 1;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

function buildGuestRows(event) {
  const guests = event?.guests || [];
  return guests.map((g, idx) => {
    const passes = Number(g.passes || 1);
    const entered = Number(g.checkedInCount || 0);
    const attended = entered > 0;
    const times = (g.checkIns || [])
      .map((c) => (c?.time ? `${c.time}${c.count > 1 ? ` (${c.count})` : ''}` : ''))
      .filter(Boolean)
      .join(', ');
    const statusText = entered >= passes ? 'Completo' : attended ? 'Parcial' : 'No ingresó';

    return {
      'N°': idx + 1,
      'Nombre del Invitado': g.name || '',
      'Teléfono': g.phone || '',
      'Mesa / Zona': g.table || '',
      'Pases Asig.': passes,
      'Pases Ingr.': entered,
      'Hora de Entrada': times,
      'Asistencia': attended ? '✅' : '🚫',
      'Estado': statusText
    };
  });
}

function applyColumnWidths(ws, widths) {
  ws['!cols'] = widths.map((wch) => ({ wch }));
}

async function saveAndShareWorkbook(wb, fileName, title) {
  const base64Data = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });

  if (Capacitor.isNativePlatform()) {
    try {
      await Filesystem.writeFile({
        path: `InvitaQR/${fileName}`,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true
      });
    } catch {
      // Continuar con Cache para compartir
    }

    const cached = await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: Directory.Cache
    });

    await Share.share({
      title,
      text: `Reporte Excel de asistencia (${fileName})`,
      files: [cached.uri],
      dialogTitle: 'Guardar o compartir Excel de asistencia'
    });
  } else {
    XLSX.writeFile(wb, fileName);
  }
}

export async function exportEventAttendanceExcel(event) {
  if (!event) return;
  const stats = formatEventStats(event);
  const guests = event.guests || [];
  const enteredGuests = guests.filter((g) => Number(g.checkedInCount || 0) > 0).length;
  const absentGuests = Math.max(0, guests.length - enteredGuests);
  const pct = guests.length > 0 ? `${((enteredGuests / guests.length) * 100).toFixed(1)}%` : '0.0%';

  const wb = XLSX.utils.book_new();

  const summaryRows = [
    { Campo: 'Evento', Valor: event.name || '' },
    { Campo: 'Tipo', Valor: event.type || '' },
    { Campo: 'Fecha', Valor: event.date || '' },
    { Campo: 'Hora', Valor: event.time || '' },
    { Campo: 'Lugar', Valor: event.location || '' },
    { Campo: 'Invitados totales', Valor: stats.totalGuests },
    { Campo: 'Entraron ✅', Valor: enteredGuests },
    { Campo: 'No fueron 🚫', Valor: absentGuests },
    { Campo: 'Pases asignados', Valor: stats.totalPasses },
    { Campo: 'Pases ingresados', Valor: stats.checkedInPasses },
    { Campo: 'Pases pendientes', Valor: stats.pendingPasses },
    { Campo: '% Asistencia', Valor: pct }
  ];
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  applyColumnWidths(wsSummary, [22, 32]);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');

  const guestRows = buildGuestRows(event);
  const wsGuests = XLSX.utils.json_to_sheet(
    guestRows.length > 0
      ? guestRows
      : [{ 'N°': '', 'Nombre del Invitado': 'Sin invitados registrados', 'Teléfono': '', 'Mesa / Zona': '', 'Pases Asig.': '', 'Pases Ingr.': '', 'Hora de Entrada': '', 'Asistencia': '', 'Estado': '' }]
  );
  applyColumnWidths(wsGuests, [6, 28, 16, 15, 12, 12, 18, 12, 14]);
  XLSX.utils.book_append_sheet(wb, wsGuests, 'Asistencia');

  const dateTag = new Date().toISOString().slice(0, 10);
  const fileName = `asistencia-${sanitizeName(event.name)}-${dateTag}.xlsx`;
  await saveAndShareWorkbook(wb, fileName, `Asistencia - ${event.name}`);
}

export async function exportAllEventsExcel(events) {
  if (!events || events.length === 0) {
    alert('No hay eventos para exportar.');
    return;
  }

  const wb = XLSX.utils.book_new();
  const usedNames = new Set(['resumen de eventos']);

  const summaryRows = events.map((ev) => {
    const stats = formatEventStats(ev);
    const guests = ev.guests || [];
    const enteredGuests = guests.filter((g) => Number(g.checkedInCount || 0) > 0).length;
    const absentGuests = Math.max(0, guests.length - enteredGuests);
    const pct = guests.length > 0 ? `${((enteredGuests / guests.length) * 100).toFixed(1)}%` : '0.0%';

    return {
      Evento: ev.name || '',
      Tipo: ev.type || '',
      Fecha: ev.date || '',
      Hora: ev.time || '',
      Lugar: ev.location || '',
      Invitados: stats.totalGuests,
      'Entraron ✅': enteredGuests,
      'No fueron 🚫': absentGuests,
      'Pases Asig.': stats.totalPasses,
      'Pases Ingr.': stats.checkedInPasses,
      '% Asistencia': pct
    };
  });

  const wsSum = XLSX.utils.json_to_sheet(summaryRows);
  applyColumnWidths(wsSum, [24, 14, 12, 10, 22, 11, 13, 14, 12, 12, 13]);
  XLSX.utils.book_append_sheet(wb, wsSum, 'Resumen de Eventos');

  events.forEach((ev) => {
    const sheetName = safeSheetName(ev.name, usedNames);
    const guestRows = buildGuestRows(ev);
    const wsEv = XLSX.utils.json_to_sheet(
      guestRows.length > 0
        ? guestRows
        : [{ 'N°': '', 'Nombre del Invitado': 'Sin invitados registrados', 'Teléfono': '', 'Mesa / Zona': '', 'Pases Asig.': '', 'Pases Ingr.': '', 'Hora de Entrada': '', 'Asistencia': '', 'Estado': '' }]
    );
    applyColumnWidths(wsEv, [6, 28, 16, 15, 12, 12, 18, 12, 14]);
    XLSX.utils.book_append_sheet(wb, wsEv, sheetName);
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  const fileName = `invitaqr-asistencia-general-${dateTag}.xlsx`;
  await saveAndShareWorkbook(wb, fileName, 'Asistencia general InvitaQR');
}
