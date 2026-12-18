export function normalizePhone(raw = '') {
  const digits = String(raw).replace(/[^\d+]/g, '');
  if (!digits) return '';
  return digits;
}

export function parseOcrLines(rawText = '') {
  return String(rawText)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const phoneMatch = line.match(/(\+?\d[\d\s\-]{6,14}\d)/);
      const phone = phoneMatch ? normalizePhone(phoneMatch[1]) : '';

      const passesMatch =
        line.match(/(?:pases?|pax|entradas?|x)\s*[:#-]?\s*(\d{1,2})/i) ||
        line.match(/\((\d{1,2})\)/);
      const passes = passesMatch ? Math.max(1, Number(passesMatch[1])) : 1;

      const name = line
        .replace(phoneMatch?.[0] || '', ' ')
        .replace(passesMatch?.[0] || '', ' ')
        .replace(/^[\d.\-•)]+\s*/, '')
        .replace(/[|;/]+/g, ' ')
        .replace(/\s{2,}/g, ' ')
        .trim();

      return {
        tempId: `row-${Date.now()}-${index}`,
        name,
        passes,
        phone,
        selected: Boolean(name),
      };
    });
}
