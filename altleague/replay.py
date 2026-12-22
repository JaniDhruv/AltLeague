"""Compare an independent replay with published results and F1DB round totals."""

import json
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile

from .championship import aggregate
from .domain import FinishStatus
from .import_2025 import load_2025, rows
from .ordering import order
from .scoring import event_points


def _checkpoints(archive):
    totals = defaultdict(dict)
    for kind in ("driver", "constructor"):
        name = f"f1db-races-{kind}-standings.csv"
        for line, row in rows(archive, name, f"year raceId {kind}Id points"):
            if row["year"] != "2025":
                continue
            group = totals[row["raceId"], kind + "s"]
            identifier = row[kind + "Id"]
            if identifier in group:
                raise ValueError(f"{name}:{line}: duplicate standing for {identifier}")
            group[identifier] = int(row["points"])
    return dict(totals)


def reconcile(results, sessions, cumulative, final):
    """Consume normalized results in calendar order. References only enter comparisons."""
    errors = []

    def compare(scope, key, expected, actual):
        if expected != actual:
            errors.append(dict(scope=scope, key=key, expected=expected, actual=actual))

    published = {}
    for session in sessions:
        for car, _, _, _, points in session["rows"]:
            key = (session["raceId"], session["session"], car)
            if key in published:
                raise ValueError(f"Duplicate official reference {key}")
            published[key] = points

    rounds = defaultdict(list)
    computed = {}
    for row in results:
        entry = row.entry
        session = entry.session
        key = (session.event_id, session.kind.value, entry.car)
        rounds[session.event_id].append(row)
        points = event_points(session, row.classification)
        compare("source", key, row.source_points, points)
        if row.classification.status != FinishStatus.WITHDRAWN:
            computed[key] = points
    for key in sorted(published.keys() | computed.keys()):
        compare("published", key, published.get(key), computed.get(key))

    history = []
    if not rounds:
        raise ValueError("Cannot replay an empty season")
    remaining = set(cumulative)
    for event_id, weekend in rounds.items():
        history.extend(weekend)
        totals = aggregate(history)
        for kind in ("drivers", "constructors"):
            key = event_id, kind
            remaining.discard(key)
            records = getattr(totals, kind)
            expected = cumulative.get(key, {})
            if not expected:
                compare("cumulative", key, "standings", None)
                continue
            # Early F1DB tables can omit entrants with no points.
            for name in sorted(records.keys() | expected.keys()):
                actual = records[name].points if name in records else None
                if name in expected or actual != 0:
                    compare("cumulative", (*key, name), expected.get(name), actual)
    for key in sorted(remaining):
        compare("cumulative", key, cumulative[key], None)

    report = {
        "snapshot": history[0].entry.session.season.snapshot,
        "rounds": len(rounds),
        "sourceRows": len(history),
        "publishedRows": len(published),
        "cumulativeRows": sum(map(len, cumulative.values())),
    }
    for title, records in (("driverStandings", totals.drivers),
                           ("constructorStandings", totals.constructors)):
        table = []
        for group in order(records):
            if group.requires_fia:
                compare("unresolved", (title, group.rank), "FIA determination", sorted(group.members))
            # Stable display within a reported tie has no sporting significance.
            table.extend([name, records[name].points] for name in sorted(group.members))
        report[title] = table
        expected = final[title]
        for i in range(max(len(table), len(expected))):
            compare(title, i + 1, expected[i] if i < len(expected) else None,
                    table[i] if i < len(table) else None)
    report["mismatches"] = errors
    return report


def replay_2025(root=Path(".")):
    results = load_2025(root)
    audit = root / "docs/data-audit"
    sessions = json.loads((audit / "2025-session-oracles.json").read_text(encoding="utf-8"))
    final = json.loads((audit / "2025-official-oracles.json").read_text(encoding="utf-8"))
    with ZipFile(root / "data/raw" / results[0].entry.session.season.snapshot / "f1db-csv.zip") as archive:
        cumulative = _checkpoints(archive)
    return reconcile(results, sessions["sessions"], cumulative, final)


if __name__ == "__main__":
    report = replay_2025()
    print(json.dumps(report, indent=2))
    raise SystemExit(int(bool(report["mismatches"])))
