export function buildAttendanceSheetData(event) {
  const guests = event?.guests || [];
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
    const passes = Math.max(1, Number(g.passes) || 1);
    const checked = Number(g.checkedInCount) || 0;
    const checkIns = Array.isArray(g.checkIns) ? g.checkIns : [];
    const lastCheckIn = checkIns.length ? checkIns[checkIns.length - 1] : '';
    const status =
      checked >= passes ? 'Completo' : checked > 0 ? 'Parcial' : 'Pendiente';

    return [
      g.name || '',
      g.phone || '',
      g.table || '',
      passes,
      checked,
      status,
      lastCheckIn,
    ];
  });

  return { columns, rows };
}
