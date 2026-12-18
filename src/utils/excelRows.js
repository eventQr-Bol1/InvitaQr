function formatCheckIn(entry) {
  if (!entry) return '';
  if (typeof entry === 'string' || typeof entry === 'number') return String(entry);
  if (typeof entry === 'object') {
    return String(entry.at || entry.time || entry.timestamp || entry.date || '');
  }
  return '';
}

export function buildAttendanceSheetData(event) {
  const guests = Array.isArray(event?.guests) ? event.guests : [];
  const columns = [
    'Invitado',
    'Teléfono',
    'Mesa',
    'Pases',
    'Ingresaron',
    'Estado',
    'Último ingreso',
  ];

  const rows = guests.map((g) => {
    const passes = Math.max(1, Number(g?.passes) || 1);
    const checked = Number(g?.checkedInCount ?? g?.checked_in_count ?? 0) || 0;
    const checkIns = Array.isArray(g?.checkIns) ? g.checkIns : [];
    const lastCheckIn = checkIns.length ? formatCheckIn(checkIns[checkIns.length - 1]) : '';
    const status =
      checked >= passes ? 'Completo' : checked > 0 ? 'Parcial' : 'Pendiente';

    return [
      String(g?.name ?? ''),
      String(g?.phone ?? ''),
      String(g?.table ?? ''),
      passes,
      checked,
      status,
      lastCheckIn,
    ];
  });

  return { columns, rows };
}
