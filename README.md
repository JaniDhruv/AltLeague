# AltLeague
Explore the “what ifs” of sport, starting with Formula 1. Simulate alternate seasons, uncover maximum points potential, and imagine a driver’s perfect campaign by changing assumptions about performance, machinery, and luck.

## Run the offline tests

Install [CPython](https://www.python.org/downloads/) and [Node.js](https://nodejs.org/en/download) matching the versions in `.python-version` and `.node-version`. From the repository root run both commands. No package installation, credentials or race downloads are needed.

```sh
python -m unittest
node --test scripts/tests/*.test.mjs
```

On Windows with uv and the pinned interpreter already installed, use `uv run --offline --no-project python -m unittest` if the Store alias fails. The first command discovers engine tests in `tests/`. The second checks the committed evidence.

See the [toolchain](docs/toolchain.md), [2025 roadmap](docs/2025-roadmap.md) and [data audit](docs/data-audit/README.md) for the separate full-season comparison.
