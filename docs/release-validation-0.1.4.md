# CubeRize 0.1.4 validation

Checked 2026-12-13. This release updates the upper-left CubeRize wordmark and page/window title capitalization, with package and API metadata set to 0.1.4.

| Check | Result |
| --- | --- |
| Lint and UI build | `npm run lint` and `npm run build` passed. |
| Backend tests | 74 passed with the isolated Python 3.12 runtime dependencies. |
| Desktop/MCP tests | 15 passed, including packaged executable MCP checks using the v0.1.4 output. |
| Packaged Home | 23 checks passed: style selection, form preservation, gallery controls, tab behavior, dark/light reflow at 375/768/1280/1920 px, style-picker keyboard closing, 200% CSS zoom, and no JavaScript errors. |
| Packaged Settings and routine office | 16 checks passed at 1440×1000 and 760×560 in dark/light themes; the API reports 0.1.4, saved appearance survives a fresh service origin, and no frontend errors occurred. |
| Brand and page title | A real packaged-service browser check read the rendered upper-left `.brand` text and document title as `CubeRize`; the packaged API reported `0.1.4`. |
| Native executable | `CubeRize.exe --smoke-test` exited 0 with Windows-only `PATH`, isolated app data, and the real frozen backend. |
| Frozen service/media | Runtime smoke passed with Windows-only `PATH`; UI, time-zone data, MP4 rendering, and export bundle passed. |
| Windows ZIP | 908 entries; all 12 required executable, runtime, media, and license entries present; zero unexpected private/database/key entries. The packaged executable reports version 0.1.4. |
| Secret scans | Zero high-confidence findings across 112 tracked/working-tree source text files and 1,684 packaged text files. Binary executable contents are excluded from these text scans. |
| Release hashes | SHA-256 values for the ZIP, direct executable, and corresponding media source archive were re-read and verified against `release/v0.1.4/SHA256SUMS.txt`. |

Local evidence and harnesses are in `../../CubeRize-validation-v014/`. The media source archive retains the same exact FFmpeg/x264/zlib commits and hashes as 0.1.3; its manifest and download path identify the 0.1.4 archive. Older release folders were preserved.

## Regression-hunt status

The hunt reviewed all 33 paths in the v0.1.2-to-v0.1.3 change range and found one candidate about native Windows editing shortcuts after removal of the Edit menu. Menu removal itself is intentional. The paired live experiment did not run: the available background-control interface blocks keyboard chords, and foreground input was outside the experiment constraints. The candidate remains unresolved, not confirmed or refuted. The reproduction and independent adjudication records, coverage gaps, and campaign report are documented in [the 0.1.4 regression review](regression-review-0.1.4.md) and the external campaign evidence.

These release checks verify the scoped UI/version changes and the packaged runtime. They do not certify accessibility, performance, provider behavior across all models, or YouTube publishing.
