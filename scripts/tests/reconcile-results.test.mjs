import test from 'node:test';
import assert from 'node:assert/strict';
import { reconcileResults } from '../lib/reconcile-results.mjs';

const entry = (changes = {}) => ({ car: 4, position: 18, team: 'mclaren', laps: 64, points: 0, ...changes });

test('matches normalized classifications independently of row order', () => {
  const expected = [entry(), entry({ car: 81, position: 1, laps: 72, points: 25 })];
  assert.deepEqual(reconcileResults([...expected].reverse(), expected), []);
});

test('reports points and constructor differences with the driver key', () => {
  assert.deepEqual(reconcileResults([entry({ points: 12, team: 'ferrari' })], [entry()]), [
    { car: 4, field: 'team', expected: 'mclaren', actual: 'ferrari' },
    { car: 4, field: 'points', expected: 0, actual: 12 },
  ]);
});

test('reports missing and unexpected entrants', () => {
  assert.deepEqual(reconcileResults([entry({ car: 81 })], [entry()]), [
    { car: 4, field: 'entry', expected: 'present', actual: 'missing' },
    { car: 81, field: 'entry', expected: 'absent', actual: 'present' },
  ]);
});

test('rejects duplicate cars on either side instead of silently overwriting', () => {
  assert.throws(() => reconcileResults([entry(), entry()], [entry()]), /duplicate.*actual/i);
  assert.throws(() => reconcileResults([entry()], [entry(), entry()]), /duplicate.*expected/i);
});

test('keeps numeric classified retirement distinct from NC and DSQ', () => {
  for (const position of ['NC', 'DSQ']) {
    assert.deepEqual(reconcileResults([entry({ position })], [entry()]), [
      { car: 4, field: 'position', expected: 18, actual: position },
    ]);
  }
});

test('unknown official laps are not treated as zero, but known laps are compared', () => {
  assert.deepEqual(reconcileResults([entry({ position: 'DSQ', laps: 56 })], [entry({ position: 'DSQ', laps: null })]), []);
  assert.deepEqual(reconcileResults([entry({ laps: 63 })], [entry()]), [
    { car: 4, field: 'laps', expected: 64, actual: 63 },
  ]);
});

test('rejects malformed evidence and vacuous empty comparisons', () => {
  assert.throws(() => reconcileResults([], []), /empty/i);
  for (const changes of [{ points: null }, { points: '0' }, { car: 0 }, { position: 'DNF' }, { position: 0 }, { team: '' }, { laps: -1 }]) {
    assert.throws(() => reconcileResults([entry(changes)], [entry()]), /invalid/i);
  }
});
