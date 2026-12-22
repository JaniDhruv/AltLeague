import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { auditSessions } from './lib/session-audit.mjs';
import { verifyReview } from './lib/reviewed-report.mjs';

const reference = JSON.parse(readFileSync('docs/data-audit/2025-session-oracles.json','utf8'));
const data = JSON.parse(execFileSync('powershell.exe', ['-NoProfile','-Command',`
  $ErrorActionPreference = 'Stop'
  $dir = 'data/raw/f1db-v2026.23.0/csv'
  function Read-SeasonRows($file) {
    Import-Csv (Join-Path $dir $file) | Where-Object year -eq '2025' |
      Select-Object raceId,driverNumber,constructorId,positionNumber,positionText,laps,points
  }
  @{
    race = @(Read-SeasonRows 'f1db-races-race-results.csv')
    sprint = @(Read-SeasonRows 'f1db-races-sprint-race-results.csv')
  } | ConvertTo-Json -Depth 4 -Compress
`], {encoding:'utf8'}));

const sessions = auditSessions(data, reference.sessions);
const report = {checkedOn:reference.checkedOn, scope:['car','position','team','published laps','points'],
  source:'F1DB v2026.23.0', sessions};
console.log(JSON.stringify(report, null, 2));
const reviewed = JSON.parse(readFileSync('docs/data-audit/2025-session-reconciliation.json', 'utf8'));
verifyReview(report, reviewed, data);
