import test from 'node:test';
import assert from 'node:assert/strict';
import { auditSessions } from '../lib/session-audit.mjs';

const row = { raceId:'1127', driverNumber:'22', constructorId:'racing-bulls',
  positionNumber:'9', positionText:'9', laps:'19', points:'' };
const reference = { raceId:'1127', session:'sprint', rows:[[22,9,'racing-bulls',19,0]] };

test('isolates sprint from race and accepts blank sprint P9 points', () => {
  const data = { sprint:[row], race:[{...row, points:'2'}] };
  assert.deepEqual(auditSessions(data,[reference])[0].differences, []);
  assert.throws(() => auditSessions({race:[row]},[{...reference,session:'race'}]), /points/);
});

test('preserves numeric retirements and separates NC, DNS and unpublished laps', () => {
  const rows = [row,{...row,driverNumber:'4',positionNumber:'',positionText:'DNF',laps:'0'},
    {...row,driverNumber:'5',positionNumber:'',positionText:'DNS',laps:''}];
  const expected = {...reference,rows:[...reference.rows,[4,'NC','racing-bulls',0,0],[5,'DNS','racing-bulls',null,0]]};
  const report = auditSessions({sprint:rows},[expected])[0];
  assert.deepEqual(report.differences, []);
  assert.equal(report.unpublishedLapCounts,1);
});

test('rejects empty or duplicate evidence, unknown session types and bad source fields', () => {
  const run = (refs, actual=row) => auditSessions({sprint:[actual]},refs);
  assert.throws(()=>run([]), /empty/i);
  assert.throws(()=>run([reference,reference]), /duplicate/i);
  assert.throws(()=>run([{...reference,session:'practice'}]), /session/i);
  for (const change of [{laps:' '},{points:' '},{positionText:'DNS'},{positionNumber:'0'}])
    assert.throws(()=>run([reference],{...row,...change}), /invalid/i);
});
