"""Compute a single-race comparison and both championship tables."""

from .championship import aggregate
from .ordering import order
from .reclassify import reclassify
from .scoring import event_points


def _standings(before, after):
    def ranks(records):
        return {name: group for group in order(records) for name in sorted(group.members)}

    original = ranks(before)
    return [
        dict(id=name, beforeRank=original[name].rank, afterRank=group.rank,
             beforeTied=original[name].requires_fia, afterTied=group.requires_fia,
             beforePoints=before[name].points, afterPoints=after[name].points,
             delta=after[name].points - before[name].points)
        for name, group in ranks(after).items()
    ]


def compare(results, scenario):
    history = tuple(results)
    changed = reclassify(history, scenario)
    session = scenario.session
    baseline = {r.entry.driver: r.classification for r in history if r.entry.session == session}
    race = []
    for row in changed:
        entry = row.entry
        if entry.session != session:
            continue
        old = baseline[entry.driver]
        new = row.classification
        previous = event_points(session, old)
        points = event_points(session, new)
        race.append(dict(
            car=entry.car, id=entry.driver.id, team=entry.constructor.id,
            before=old.position or old.status.value, after=new.position or new.status.value,
            beforePoints=previous, afterPoints=points, delta=points - previous,
            lostCutoff=previous > 0 and points == 0,
        ))
    before, after = aggregate(history), aggregate(changed)
    return dict(race=race, drivers=_standings(before.drivers, after.drivers),
                teams=_standings(before.constructors, after.constructors))
