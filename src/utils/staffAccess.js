export function normalizeStaffCode(code) {
  return String(code || '').trim().toUpperCase();
}

export function findEventByStaffCode(events, rawCode) {
  const target = normalizeStaffCode(rawCode);
  if (!target || !Array.isArray(events)) return null;

  for (const ev of events) {
    const codes = Array.isArray(ev.staffCodes) ? ev.staffCodes : [];
    const match = codes.find(
      (c) => c && c.active !== false && normalizeStaffCode(c.code) === target
    );
    if (match) {
      return { event: ev, codeEntry: match };
    }
  }
  return null;
}

export function createStaffCode(label = 'Puerta') {
  const clean = String(label || 'STAFF')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6) || 'STAFF';
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${clean}-${suffix}`;
}

export function getEventAttendanceSummary(guests = []) {
  let totalGuests = 0;
  let checkedInGuests = 0;
  let totalPasses = 0;
  let checkedInPeople = 0;
  const byStaff = {};

  for (const g of guests) {
    totalGuests += 1;
    const passes = Math.max(1, Number(g.passes) || 1);
    const checked = Math.max(0, Number(g.checkedInCount) || 0);
    totalPasses += passes;
    checkedInPeople += checked;
    if (checked > 0) checkedInGuests += 1;

    const logs = Array.isArray(g.checkIns) ? g.checkIns : [];
    for (const item of logs) {
      const code = normalizeStaffCode(item?.staffCode || 'ADMIN');
      const count = Math.max(1, Number(item?.count) || 1);
      if (!byStaff[code]) {
        byStaff[code] = {
          code,
          label: item?.staffLabel || code,
          scans: 0,
          people: 0,
        };
      }
      byStaff[code].scans += 1;
      byStaff[code].people += count;
    }
  }

  return {
    totalGuests,
    checkedInGuests,
    totalPasses,
    checkedInPeople,
    remainingPeople: Math.max(0, totalPasses - checkedInPeople),
    byStaff: Object.values(byStaff),
  };
}
