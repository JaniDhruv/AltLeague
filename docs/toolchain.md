# Core toolchain

Use CPython 3.14.7 for the engine, pinned in [.python-version](../.python-version). Standard library csv, dataclasses, fractions and unittest cover structured import, immutable records, exact point arithmetic and tests. Keep the engine independent of transport and rendering. Python also leaves the same records available to future modelling work.

Use native HTML, CSS and JavaScript modules for the initial browser UI. Exchange JSON with Python and keep sporting calculations in one place. Use Node 22.18.0 from [.node-version](../.node-version) for the existing evidence checks and browser-independent JavaScript tests.

There are no third-party runtime or test packages to install. Pin any later additions with a lockfile when introduced. The local F1DB comparison additionally uses Windows PowerShell and ignored downloads. The ordinary test suite must run without them.

## Local verification

Node 22.18.0 and npm 10.9.3 were available. The Windows Store python alias failed, but uv 0.13.0 listed managed Python installations and CPython 3.14.7 ran successfully by executable path. Use the pinned interpreter through uv or directly. No global Python configuration changes are needed.
