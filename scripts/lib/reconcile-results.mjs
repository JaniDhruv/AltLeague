// Offline evidence comparison only; no scoring or result reclassification.
const fields = ['position', 'team', 'laps', 'points'];

function indexRows(rows, side) {
  if (!Array.isArray(rows) || rows.length === 0) throw new Error(`Empty or invalid ${side} rows`);
  const index = new Map();
  for (const row of rows) {
    const validPosition = Number.isInteger(row?.position) && row.position > 0
      || ['NC', 'DSQ', 'DNS'].includes(row?.position);
    if (!Number.isInteger(row?.car) || row.car <= 0 || !validPosition
      || typeof row.team !== 'string' || !row.team.trim()
      || !(row.laps === null || Number.isInteger(row.laps) && row.laps >= 0)
      || typeof row.points !== 'number' || !Number.isFinite(row.points) || row.points < 0) {
      throw new Error(`Invalid ${side} row`);
    }
    if (index.has(row.car)) throw new Error(`Duplicate car in ${side}: ${row.car}`);
    index.set(row.car, row);
  }
  return index;
}

export function reconcileResults(actual, expected) {
  const actualByCar = indexRows(actual, 'actual');
  const expectedByCar = indexRows(expected, 'expected');
  const differences = [];
  for (const [car, reference] of expectedByCar) {
    const observed = actualByCar.get(car);
    if (!observed) {
      differences.push({ car, field: 'entry', expected: 'present', actual: 'missing' });
      continue;
    }
    for (const field of fields) {
      // An unpublished lap count is an explicit gap in the comparison scope.
      if (field === 'laps' && reference.laps === null) continue;
      if (observed[field] !== reference[field]) {
        differences.push({ car, field, expected: reference[field], actual: observed[field] });
      }
    }
  }
  for (const car of actualByCar.keys()) {
    if (!expectedByCar.has(car)) differences.push({ car, field: 'entry', expected: 'absent', actual: 'present' });
  }
  return differences;
}
