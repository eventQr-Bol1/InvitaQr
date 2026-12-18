export function loadSheetJsOnce() {
  const src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (window.XLSX) return resolve(window.XLSX);
      existing.addEventListener('load', () => resolve(window.XLSX));
      existing.addEventListener('error', () => reject(new Error('No se pudo cargar XLSX')));
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve(window.XLSX);
    script.onerror = () => reject(new Error('No se pudo cargar el lector de Excel'));
    document.head.appendChild(script);
  });
}

export async function parseXlsxFileToTable(file) {
  const XLSX = await loadSheetJsOnce();
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheet];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  const columns = (matrix[0] || []).map((c) => String(c ?? ''));
  const rows = matrix.slice(1);
  return { columns, rows, sheetName: firstSheet };
}
