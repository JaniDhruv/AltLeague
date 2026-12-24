"""Independent 2025 rules-based maxima with participation and exclusions fixed."""

from collections import Counter, defaultdict

from .championship import aggregate
from .domain import FinishStatus, SessionKind


def ceilings(history):
    rows = tuple(history)
    totals = aggregate(rows)
    fields = defaultdict(list)
    for row in rows:
        fields[row.entry.session].append(row)

    def baseline(records):
        return {name: dict(actual=r.points, race=0, sprint=0, maximum=0)
                for name, r in records.items()}

    drivers = baseline(totals.drivers)
    teams = baseline(totals.constructors)
    full = dict(drivers=0, teams=0)
    for session, field in fields.items():
        kind = session.kind
        awards = session.profile.race_points if kind == SessionKind.RACE else session.profile.sprint_points
        full["drivers"] += awards[0]
        full["teams"] += sum(awards[:2])
        if any(n > 2 for n in Counter(r.entry.constructor for r in field).values()):
            raise ValueError("More than two cars entered by one team")
        slots = Counter()
        for row in field:
            if row.classification.status not in (FinishStatus.CLASSIFIED, FinishStatus.NC):
                continue
            driver = row.entry.driver.id
            team = row.entry.constructor.id
            drivers[driver][kind.value] += awards[0]
            teams[team][kind.value] += awards[slots[team]]
            slots[team] += 1

    for table in (drivers, teams):
        for record in table.values():
            record["maximum"] = record["race"] + record["sprint"]
    return dict(full=full, drivers=drivers, teams=teams)
