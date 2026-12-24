# AltLeague 2025 demo

Open `data/normalized/altleague.html` in a browser. Once built, this single file works offline. Evidence links need internet access. The file includes precomputed results for ten confirmed mechanical retirements. It stays outside Git with other generated data.

## Single race walkthrough

1. Start on the 2025 Netherlands GP with Lando Norris. Point out his actual P18 after 64 laps. He retired but was still classified. He earned zero race points and ended the season on 423.
2. Choose P4 and acknowledge the assumption. Run the scenario. Norris gains 12 points, reaching 435. McLaren moves from 833 to 845.
3. Show the race table. The previous P4 through P17 move down one place. Ocon goes from P10 to P11 and loses one point. The unclassified cars stay excluded.
4. Switch to Drivers and Constructors. Haas loses three points across both cars. Aston Martin loses four. Norris remains champion.
5. Export the JSON, reset, then import it to restore the same comparison. To try another example, choose Fernando Alonso in China and enter P10. The three disqualifications stand.

The user supplies the finishing place. All other classified drivers keep their relative order and unedited sessions stay fixed. The demo makes no estimates of likely pace, pit strategy, knock-on incidents or victory probabilities. Single race accepts one change. Its JSON file stores an acknowledged assumption and version references, so it requires a compatible build.

## Full season walkthrough

Select **Full season** and expand **Try a scenario preset**. Review the evidence and edit the assumed finishes before confirming. Applying a preset replaces the current season changes. The four starting examples cover Norris and Alonso, Alonso in two races, Antonelli in two races and two different Haas drivers at the points cutoff.

Or choose any of the 30 sessions. Entries show the actual result, laps, points and eligibility. Editable races allow one confirmed mechanical retirement each. Remove an existing change before trying a different result in that race. Sprints remain historical. The independent Single race workspace keeps its own state.

Use **Drivers** and **Constructors** to check ranks and points. **Progression** shows each session's contribution and both running totals. For example, in the first preset Alonso gains one point in China and loses two when Norris moves to P4 in the Netherlands. He ends on 55 instead of 56. Remove the Dutch edit to see 57, or reset the season to restore 56.

**Export season** saves the confirmed assumptions in a versioned JSON file. **Import season** validates every entry before replacing current edits. Single-race files belong in the Single race workspace. The browser combines independent Python-scored fields and recomputes GP countback across the calendar. Run `node scripts/verify-season.mjs` after rebuilding to compare all single-edit standings with Python.

**Points ceilings** treats each row as an independent best case. A full schedule gives 24 GP wins and six sprint wins for 648 driver points. A two-car team taking first and second in every session earns 1,122. Individual rows preserve the actual drivers and teams at each event. A starter who retired can win. Disqualified entrants, non-starters and withdrawals cannot score. With the Las Vegas disqualifications preserved, Norris can reach 623 and McLaren 1,079. These limits are independent of the selected edits.

## Rebuild and rehearse

For CSS or JavaScript edits, open `altleague/web/index.html` after building once. It loads the source assets directly and reads `data/normalized/cases.js`. If using Live Server, serve the repository root. Rebuild to refresh the standalone `data/normalized/altleague.html` after editing.

Use the [pinned runtimes](toolchain.md) and place the [verified ZIP](data-audit/README.md#production-import) at `data/raw/f1db-v2026.23.0/f1db-csv.zip`. Run these commands from the repository root.

```sh
python -m unittest
node --test scripts/tests/*.test.mjs
python -m altleague.demo
node scripts/rehearse.mjs
```

If the Windows Python alias fails, use `uv run --offline --no-project python -m altleague.demo` with the pinned interpreter installed. The last command needs Chrome. Set `CHROME_PATH` to the executable on systems without Chrome at its default Windows location.

The rehearsal loads a test copy in headless Chrome, verifies the Dutch field and each driver and team delta against the frozen oracle, reads the export Blob in memory, restores it using a browser File, checks malformed input and resets to the original table. It does not automate the operating system file picker.

## Rehearsal record

On 2026-12-22 a clean Git index export passed 42 Python and 21 Node tests before adding data. With only the pinned ZIP added, the demo matched the working build byte for byte. Both builds passed the browser rehearsal. The [historical reconciliation](data-audit/2025-replay-report.json) remains the Stage C baseline.
