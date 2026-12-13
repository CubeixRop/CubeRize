# CubeRize v0.1.4 regression review

Reviewed 2026-12-13 with the regression-hunt campaign for the v0.1.2-to-v0.1.3 change range (`e706077` to `35f1749`). This record describes regression investigation only; it does not claim that the candidate was fixed.

## Result

Static discovery covered all 33 changed paths and identified one candidate: Windows text-editing shortcuts after removal of the native Electron Edit menu. The menu/title strip removal was intentional. Frozen S0 installed native Edit roles for undo, redo, cut, copy, paste, and select-all; S1 removes the application menu, while its keyboard handler explicitly retains F11 and Ctrl/Meta zoom shortcuts. The Home composer still contains an editable narration textarea.

The candidate remains **UNRESOLVED**. No regression was confirmed or refuted. The reproduction attempt could not send keyboard chords through the available background-control interface and stopped before building or launching either pinned state. Therefore no same-condition observation exists for typing, undo/redo, select-all, cut/copy/paste, and no S1-only failure can be attributed. Potential Chromium behavior without menu roles and pre-existing focus/clipboard issues also remain untested.

## Evidence and coverage

The campaign evidence is preserved outside the source repository at `../CubeRize-regression-v014-20261212/`. The key records are:

- `attempts/a001/prepare.json`: frozen v0.1.2/v0.1.3 source and range inventory.
- `attempts/a002/hunt.json` and `attempts/a002/h001-001.json`: static discovery, all 33 paths, and the candidate hypothesis.
- `attempts/a003/reproduce.json` and `attempts/a003/background-control-capability.json`: reproduction limitation and no paired runs.
- `attempts/a007/decision.json`: independent adjudication, accepted as UNRESOLVED with the cited source evidence included in its sealed inputs.
- `attempts/a010/reports/`: campaign-wide report for the accepted adjudication; `report.md`, `report.json`, and `index.html` were generated and validated, with the sealed report-stage record at `attempts/a010/report-stage.json`.

Coverage is **INCOMPLETE**: no frozen build was launched, no keyboard interaction was observed, and no independent live replay was possible. The campaign does not establish behavior under accessibility, performance, or unrelated runtime conditions. A follow-up should run comparable pinned Windows Electron builds in isolated profiles and exercise harmless text editing and clipboard shortcuts through real application input, then independently replay any S1-only failure.

The v0.1.4 changes in this repository update product-name capitalization and version metadata. They do not include a code fix for this unresolved candidate.
