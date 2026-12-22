import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => JSON.parse(readFileSync(new URL('../../docs/data-audit/2025-' + name + '.json', import.meta.url)));
const {sessions} = read('session-oracles');
const {driverStandings} = read('official-oracles');

test('hand-worked fields account for every entrant and preserve the published baseline', () => {
  const {decisions} = read('retirement-decisions');
  for (const example of read('acceptance').replacements) {
    const {raceId,car,position,classified,nc,dsq} = example;
    const {rows} = sessions.find(s => s.raceId === raceId && s.session === 'race');
    assert.equal(decisions.find(r => r.raceId === raceId && r.session === 'race' && r.car === car).decision,'MECHANICAL_CONFIRMED');
    assert.equal(classified[position-1],car);
    assert.deepEqual([...classified,...nc,...dsq].sort(), rows.map(r => r[0]).sort());
    assert.deepEqual(dsq, rows.filter(r => r[1] === 'DSQ').map(r => r[0]));
    assert.deepEqual(classified.filter(c => c !== car), rows.filter(r => Number.isInteger(r[1]) && r[0] !== car).map(r => r[0]));
    assert.deepEqual(nc,rows.filter(r => r[1] === 'NC' && r[0] !== car).map(r => r[0]));
  }
});

test('each championship tie witness agrees with official GP finishes and final order', () => {
  const gps = sessions.filter(s => s.session === 'race');
  for (const {points,orderedDrivers,cars,place,counts} of read('acceptance').ties) {
    assert.deepEqual(driverStandings.filter(r => r[1] === points).map(r => r[0]),orderedDrivers);
    const at = p => cars.map(car => gps.filter(s => s.rows.some(r => r[0] === car && r[1] === p)).length);
    for (let p=1; p<place; p++) assert.equal(new Set(at(p)).size,1);
    assert.deepEqual(at(place),counts);
    assert.ok(counts[0] > counts[1]);
  }
});
