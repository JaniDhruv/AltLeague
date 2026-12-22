import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL('../../docs/data-audit/2025-' + file, import.meta.url), 'utf8');
const {sessions} = JSON.parse(read('session-oracles.json'));
const reviews = () => JSON.parse(read('retirement-decisions.json')).decisions;

test('exactly one decision per pinned queue entry with original status and reason', () => {
  // The snapshot uses quoted fields with no embedded quotes or newlines.
  const rows = read('retirement-review.csv').trim().split(/\r?\n/).slice(1);
  const expected = rows.map(line => {
    assert.match(line, /^"[^"]*"(,"[^"]*"){11}$/);
    const [session,raceId,,driverId,,,status,,reason] = line.slice(1,-1).split('","');
    return [raceId,session,driverId,status,reason];
  });
  const actual = reviews().map(r => [r.raceId,r.session,r.driverId,r.sourceStatus,r.sourceReason]);
  assert.equal(new Set(actual.map(r => r.slice(0,3).join('/'))).size, 73);
  assert.deepEqual(actual.sort(), expected.sort());
});

test('review decisions agree with official positions and cite evidence', () => {
  for (const r of reviews()) {
    const s = sessions.find(x => x.raceId === r.raceId && x.session === r.session);
    const result = s.rows.find(row => row[0] === r.car);
    assert.equal(r.position, result ? result[1] : 'WITHDRAWN');
    assert.ok(['MECHANICAL_CONFIRMED','NON_MECHANICAL','AMBIGUOUS','UNSUPPORTED'].includes(r.decision));
    if (['DNS','DSQ','WITHDRAWN'].includes(r.position)) assert.equal(r.decision,'UNSUPPORTED');
    assert.ok(r.note.trim());
    assert.equal(new URL(r.evidenceUrl).protocol,'https:');
    if (r.decision === 'MECHANICAL_CONFIRMED') {
      assert.notEqual(r.evidenceUrl,s.url);
      assert.notEqual(new URL(r.evidenceUrl).hostname,'github.com');
    }
  }
});

test('preserve classified retirement, formation lap DNS and withdrawal', () => {
  const find = (raceId,car) => reviews().find(r => r.raceId === raceId && r.car === car);
  assert.equal(find('1140',4).position,18);
  assert.equal(find('1140',4).decision,'MECHANICAL_CONFIRMED');
  assert.equal(find('1126',6).position,'DNS');
  assert.equal(find('1134',18).position,'WITHDRAWN');
});
