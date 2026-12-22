# Offline fixtures

The weekend folder contains two invented drivers and two teams in a fictional sprint and race. AltLeague created these four results to exercise the CSV importer, including a quoted comma, missing points and the same car appearing in both sessions. The tests compress the files in memory. No downloaded ZIP or API access is required.

The column names follow [F1DB v2026.23.0](https://github.com/f1db/f1db/releases/tag/v2026.23.0) by Marcel Overdijk and contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The small historical examples in test_f1db.py adapt selected fields from that release and the [reviewed corrections](../../docs/data-audit/README.md#session-reconciliation). Other named examples are hand-worked domain checks.

Keep raw downloads under data/raw and local normalized exports under data/normalized. The [Stage A evidence](../../docs/data-audit/README.md) is tracked separately from importer fixtures. The full archive check runs locally with `python -m altleague.import_2025`.
