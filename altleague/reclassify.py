"""Change a single finish without mutating the historical result set."""

from dataclasses import replace

from .domain import FinishStatus, Scenario
from .scenario import validate


def reclassify(results, scenario: Scenario):
    history = tuple(results)
    selected = validate(history, scenario)
    field = [r for r in history if r.entry.session == scenario.session and r is not selected]
    classified = sorted((r for r in field if r.classification.position),
                        key=lambda r: r.classification.position)
    excluded = [r for r in field if r.classification.position is None]

    # A finish assumption conveys no lap count. Original evidence stays attached.
    finish = replace(selected.classification, status=FinishStatus.CLASSIFIED,
                     position=scenario.position, retired=False, laps=None)
    classified.insert(scenario.position - 1, replace(selected, classification=finish))
    for place, row in enumerate(classified, 1):
        if row.classification.position != place:
            classified[place - 1] = replace(row, classification=replace(row.classification, position=place))

    revised = iter(classified + excluded)
    return tuple(next(revised) if row.entry.session == scenario.session else row for row in history)
