# 2025 Core performance check

Measured 2026-12-24 on Windows 10.0.26300, Intel Core i5-1135G7 at 2.40 GHz, 8 GB installed memory class (8,379,490,304 bytes reported), CPython 3.14.7, Node 22.18.0 and headless Chrome 159.0.8154.113 at 1280 × 800. Playwright Core 1.56.1 controls the installed browser.

Each run discards one warm-up and records 20 samples. The p95 value is the 19th smallest time. The initial observations informed the limits, with roughly twice the initial p95 for local variation. The verification run uses the limits in `scripts/benchmark.py` and exits nonzero if any p95 exceeds its limit.

| Operation | Initial p95 (ms) | Budget (ms) | Verification median (ms) | Verification p95 (ms) |
|---|---:|---:|---:|---:|
| Read and validate pinned archive | 256.45 | 500 | 222.29 | 335.47 |
| Open local HTML | 72.4 | 150 | 43.95 | 57.3 |
| Apply Dutch P4 | 3.1 | 8 | 2.2 | 2.9 |
| Apply Dutch P4 and China P10 | 6.0 | 12 | 3.6 | 5.6 |

Archive time includes the digest, CSV import, joins and evidence checks. Browser load starts at navigation and ends after the first table is populated and layout is requested. Scenario times start at submission and end after synchronous layout. Single-race results are precomputed. The two-race preset also recomputes the championship in JavaScript. Browser startup, user input, screen paint, network transfers and initial HTML generation are outside these measures.

## Reproduction

From the repository root build the demo with `python -m altleague.demo`. Install the optional test driver with `npm install --prefix scripts --ignore-scripts --no-save --no-package-lock playwright-core@1.56.1`. Use `npm.cmd` on Windows if necessary. Set `CHROME_PATH` when Chrome is outside its normal installation path.

Run `python -m scripts.benchmark`. Use an idle machine with similar hardware when interpreting these local limits. These timings are not hosted service targets.
