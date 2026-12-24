# Race Room · 2025

Local, non-commercial historical replay. The standalone file contains adapted timing data. Keep it separate from the Core release and out of Git.

## Evidence

- [TracingInsights RaceData e3dc87c](https://github.com/TracingInsights/RaceData/releases/tag/data-e3dc87c), compiled from Ergast and [Jolpica F1](https://github.com/jolpica/jolpica-f1/blob/main/TERMS.md). The adapted timing data remains under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Filtered to 2025 Grands Prix, joined drivers to cars by race, converted lap milliseconds for display and attached pit durations by driver and lap. No training, hosting or commercial clearance is assumed.
- [F1DB v2026.23.0](https://github.com/f1db/f1db/releases/tag/v2026.23.0), Marcel Overdijk and contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Core's [reconciled results](data-audit/README.md) supply each weekend's constructor, final classification and points. Round and car number connect the two archives. Their race IDs are different.
- [F1 Circuits by Tomislav Bacinger](https://github.com/bacinger/f1-circuits/tree/fda4a2f74728fa033c81ba8d3b628966a4a095d2), MIT. Circuit outlines projected north up for orientation. These are schematic and may reflect layout changes.

A lap is a driver's completed lap number. This does not synchronize lapped cars in wall-clock time. A missing time cannot establish a retirement or its cause. Disqualifications can leave historical lap times intact. The import checks unique positions, a leader on each lap, contiguous observations, stop matches and all available final lap counts. It does not independently verify every time with the FIA.
