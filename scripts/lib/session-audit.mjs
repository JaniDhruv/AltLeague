import { reconcileResults } from './reconcile-results.mjs';

function integer(value) {
  if (!/^\d+$/.test(value)) throw Error('Invalid CSV integer');
  return Number(value);
}

function normalize(row, cutoff) {
  const { positionNumber, positionText } = row;
  if (positionNumber && positionNumber !== positionText) throw Error('Invalid position');
  const position = positionNumber ? integer(positionNumber)
    : positionText === 'DNF' ? 'NC' : positionText;
  if (row.points === '' && position <= cutoff) throw Error('Missing scoring points');
  return {
    car: integer(row.driverNumber), position, team: row.constructorId,
    laps: row.laps === '' ? null : integer(row.laps),
    points: row.points === '' ? 0 : integer(row.points),
  };
}

export function auditSessions(data, references) {
  if (!references.length) throw Error('Empty reference set');
  const seen = new Set();
  return references.map(({raceId, session, url, rows}) => {
    if (!['race', 'sprint'].includes(session)) throw Error('Invalid session');
    const key = raceId + '/' + session;
    if (seen.has(key)) throw Error('Duplicate session ' + key);
    seen.add(key);
    const actual = data[session].filter(row => row.raceId === raceId)
      .map(row => normalize(row, session === 'race' ? 10 : 8));
    const expected = rows.map(([car, position, team, laps, points]) =>
      ({car, position, team, laps, points}));
    return { raceId, session, url, rowsChecked: rows.length,
      unpublishedLapCounts: expected.filter(row => row.laps === null).length,
      differences: reconcileResults(actual, expected) };
  });
}
