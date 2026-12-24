"""Run from the project root after building the demo."""

import json
import math
import platform
import statistics
import subprocess
import sys
from time import perf_counter

from altleague.import_2025 import load_2025

# Warm-run p95 limits in milliseconds on the reference laptop.
BUDGETS = {"archive": 500, "open": 150, "single": 8, "season": 12}


def summarize(samples, budget):
    if not samples or any(not math.isfinite(v) or v < 0 for v in samples):
        raise ValueError("Invalid timings")
    p95 = sorted(samples)[math.ceil(len(samples) * .95) - 1]
    return dict(samples=len(samples), median_ms=round(statistics.median(samples), 3),
                p95_ms=round(p95, 3), budget_ms=budget, passed=p95 <= budget)


def measure():
    archive = []
    for i in range(21):
        start = perf_counter()
        results = load_2025()
        elapsed = (perf_counter() - start) * 1000
        if len(results) != 600:
            raise ValueError("Expected 600 imported entries")
        if i:
            archive.append(elapsed)
    machine = json.loads(subprocess.check_output(["node", "scripts/benchmark.mjs"]))
    machine["python"] = platform.python_version()
    samples = machine.pop("samples")
    samples["archive"] = archive
    return machine, samples


if __name__ == "__main__":
    machine, samples = measure()
    report = {name: summarize(samples[name], budget) for name, budget in BUDGETS.items()}
    print(json.dumps(dict(machine=machine, measurements=report), indent=2))
    sys.exit(int(not all(item["passed"] for item in report.values())))
