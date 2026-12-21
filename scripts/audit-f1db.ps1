param(
    [string]$DataDirectory = 'data/raw/f1db-v2026.23.0/csv',
    [int]$Season = 2025,
    [string]$OutputDirectory = 'docs/data-audit'
)
$ErrorActionPreference = 'Stop'
# Disposable evidence spike, not the production scoring engine.
$races = @(Import-Csv (Join-Path $DataDirectory 'f1db-races.csv') | Where-Object year -eq $Season)
$results = @(Import-Csv (Join-Path $DataDirectory 'f1db-races-race-results.csv') | Where-Object year -eq $Season)
$sprints = @(Import-Csv (Join-Path $DataDirectory 'f1db-races-sprint-race-results.csv') | Where-Object year -eq $Season)
if ($races.Count -eq 0) { throw 'No season records found' }
New-Item -ItemType Directory -Force $OutputDirectory | Out-Null
$exceptions = foreach ($row in @($results) + @($sprints)) {
    if ($row.reasonRetired -or $row.positionText -match '^[A-Za-z]') {
        $category = switch -Regex ($row.positionText) {
            '^DSQ$' { 'DSQ'; break }
            '^DNS$' { 'DNS'; break }
            default {
                if ($row.reasonRetired -match '^(Accident|Collision|Collision damage|Spun off)$') { 'NON_MECHANICAL' }
                else { 'AMBIGUOUS_REQUIRES_CONFIRMATION' }
            }
        }
        [pscustomobject]@{
            session = if ($sprints -contains $row) { 'sprint' } else { 'race' }
            raceId = $row.raceId; round = $row.round; driverId = $row.driverId
            constructorId = $row.constructorId; positionNumber = $row.positionNumber
            positionText = $row.positionText; laps = $row.laps; reasonRetired = $row.reasonRetired
            provisionalCategory = $category; evidenceUrl = ''; reviewed = $false
        }
    }
}
$exceptions | Export-Csv (Join-Path $OutputDirectory "$Season-retirement-review.csv") -NoTypeInformation -Encoding UTF8
$report = [ordered]@{
    season = $Season; raceCount = $races.Count; raceResultCount = $results.Count
    sprintCount = @($sprints.raceId | Sort-Object -Unique).Count
    sprintResultCount = $sprints.Count
    raceStatuses = @($results | Group-Object positionText | Where-Object Name -match '^[A-Za-z]' | Select-Object Name,Count)
    retirementReasons = @($results | Where-Object reasonRetired | Group-Object reasonRetired | Select-Object Name,Count)
    historicalTransfers = @($results | Where-Object { $_.driverId -in 'liam-lawson','yuki-tsunoda' -and [int]$_.round -le 3 } | Select-Object round,driverId,constructorId,points)
    warning = 'Source audit only. No official FIA cross-check or independent scoring replay completed. Categories require human evidence review.'
}
$report | ConvertTo-Json -Depth 6 | Set-Content (Join-Path $OutputDirectory "$Season-summary.json") -Encoding UTF8
$report | ConvertTo-Json -Depth 6
