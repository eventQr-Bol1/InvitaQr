import { loadSheetJsOnce } from './readXlsxFile.js';

function normalizeHeader(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function normalizeExcelUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return '';

  const sheetMatch = url.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (sheetMatch) {
    const gidMatch = url.match(/[?&]gid=(\d+)/);
    const gidParam = gidMatch ? `&gid=${gidMatch[1]}` : '';
    return `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/export?format=xlsx${gidParam}`;
  }

  return url;
}

export function formatPassLabel(passes) {
  const count = Math.max(1, Number(passes) || 1);
  return count === 1 ? '1 pase (1 persona)' : `1 pase para ${count} personas`;
}

export async function fetchGuestsFromExcelUrl(rawUrl, generateId) {
  const normalized = normalizeExcelUrl(rawUrl);
  if (!normalized) throw new Error('Ingresa un enlace valido de Excel.');
  const sheetMatch = String(rawUrl || '').match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  const gidMatch = String(rawUrl || '').match(/[?&]gid=(\d+)/);
  const gidParam = gidMatch ? `&gid=${gidMatch[1]}` : '';
  const candidates = sheetMatch
    ? [normalized, `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/gviz/tq?tqx=out:csv${gidParam}`]
    : [normalized];
  let workbook = null;
  let lastStatus = '';
  const XLSX = await loadSheetJsOnce();
  for (const url of candidates) {
    try {
      const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
      if (!res.ok) { lastStatus = `HTTP ${res.status}`; continue; }
      if (url.includes('tqx=out:csv')) {
        const csvText = await res.text();
        workbook = XLSX.read(csvText, { type: 'string' });
      } else {
        const buf = await res.arrayBuffer();
        workbook = XLSX.read(new Uint8Array(buf), { type: 'array' });
      }
      break;
    } catch (_) {}
  }
  if (!workbook) {
    throw new Error(lastStatus ? `No se pudo leer la hoja (${lastStatus}). Compartela como publica o sube el archivo .xlsx/.csv.` : 'No se pudo descargar el enlace (CORS/red). Compartela como publica o sube el archivo .xlsx/.csv.');
  }
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const matrix = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });
  if (!matrix.length) return [];
  const headers = matrix[0].map(normalizeHeader);
  const findCol = (aliases, fallback) => { const idx = headers.findIndex((h) => aliases.includes(h)); return idx >= 0 ? idx : fallback; };
  const nameIdx = findCol(['invitado','nombre','name','guest'], 0);
  const phoneIdx = findCol(['telefono','tel','celular','phone','whatsapp'], 1);
  const tableIdx = findCol(['mesa','table','zona','sector'], 2);
  const passesIdx = findCol(['pases','personas','cupos','passes','cantidad'], 3);
  return matrix.slice(1).map((row) => {
    const name = String(row[nameIdx] ?? '').trim();
    if (!name) return null;
    const rawPasses = Number(String(row[passesIdx] ?? '1').replace(/[^\d]/g, ''));
    const passes = Number.isFinite(rawPasses) && rawPasses > 0 ? rawPasses : 1;
    return { id: typeof generateId === 'function' ? generateId() : `${Date.now()}-${Math.random()}`, name, phone: String(row[phoneIdx] ?? '').trim(), table: String(row[tableIdx] ?? '').trim(), passes, checkedInCount: 0, checkIns: [] };
  }).filter(Boolean);
}
