"""Championship countback under 2025 Sporting Regulations article 7.2."""

from collections import Counter, defaultdict
from dataclasses import dataclass

from .championship import Record


@dataclass(frozen=True)
class RankGroup:
    rank: int
    members: frozenset[str]

    @property
    def requires_fia(self) -> bool:
        return len(self.members) > 1


def order(records: dict[str, Record]) -> tuple[RankGroup, ...]:
    """Keep an exhausted countback tied, without an ID or sprint tie-break."""
    places = sorted({p for record in records.values() for p in record.race_finishes})
    groups = defaultdict(set)
    for name, record in records.items():
        counts = Counter(record.race_finishes)
        key = record.points, tuple(counts[p] for p in places)
        groups[key].add(name)

    result = []
    rank = 1
    for key in sorted(groups, reverse=True):
        members = frozenset(groups[key])
        result.append(RankGroup(rank, members))
        rank += len(members)
    return tuple(result)
