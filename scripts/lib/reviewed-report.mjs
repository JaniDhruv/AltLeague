import { deepStrictEqual } from 'node:assert/strict';

export function verifyReview(report, reviewed, data) {
  deepStrictEqual(report, reviewed, 'Session report changed. Review differences before updating the snapshot.');
  const keys = new Set(report.sessions.map(s => s.raceId + '/' + s.session));
  for (const [session, rows] of Object.entries(data)) {
    for (const {raceId} of rows) {
      const key = raceId + '/' + session;
      if (!keys.has(key)) throw Error('Unreviewed source session ' + key);
    }
  }
}
