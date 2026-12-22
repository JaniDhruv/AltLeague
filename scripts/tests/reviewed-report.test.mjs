import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyReview } from '../lib/reviewed-report.mjs';

const difference = { car: 16, field: 'laps', expected: 0, actual: null };
const session = { raceId: '1131', session: 'sprint', rowsChecked: 20, differences: [difference] };
const reviewed = {sessions: [session]};
const data = {sprint: [{raceId: '1131'}], race: []};
const check = (changes) => verifyReview({sessions: [{...session, ...changes}]}, reviewed, data);

test('reject raw sessions omitted from both the references and report', () => {
  assert.throws(() => verifyReview(reviewed, reviewed, {...data, race: data.sprint}), /unreviewed/i);
});

test('accept the reviewed report with raw differences intact', () => {
  check({differences: [{...difference}]});
});

test('reject changed, new, duplicate or obsolete differences', () => {
  for (const changes of [{car: 17}, {field: 'points'}, {expected: 1}, {actual: 0}]) {
    assert.throws(() => check({differences: [{...difference, ...changes}]}), /review/i);
  }
  assert.throws(() => check({differences: [difference, difference]}), /review/i);
  assert.throws(() => check({differences: []}), /review/i);
});

test('bind decisions to the complete reviewed session inventory', () => {
  for (const changes of [{raceId: '1132'}, {session: 'race'}, {rowsChecked: 19}]) {
    assert.throws(() => check(changes), /review/i);
  }
  assert.throws(() => verifyReview({sessions: []}, reviewed, data), /review/i);
});
