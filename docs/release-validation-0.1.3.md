# CubeRize 0.1.3 validation

Checked 2026-12-12. The release updates Home from the supplied screenshots, fixes the gradient switch and assistant handoffs, adds warm-start instructions, and retains the six-room routine office.

| Check | Evidence and result |
| --- | --- |
| Backend tests | 74 passed. The two new tests failed before the fix (stale pending output; HTTP 409 guidance) and passed afterward. |
| TypeScript/Vite and lint | Passed. |
| Desktop/MCP checks | 15 passed against the versioned package. |
| Native executable | Started the real Electron window and frozen service using Windows-only PATH and a new temporary profile. Home rendered; the computed Electron app-region is drag; process exited 0 and stopped its service. |
| Packaged Settings/office | 16 passed, zero JavaScript errors. Both themes at 1440×1000 and 760×560; durable appearance survived a new service port and fresh browser storage; six rooms, Codex identity and numbered tasks beside zoom remained visible. |
| Home interaction/reflow | 23 checks passed in headless Edge, with no JavaScript errors. Both themes at 375, 768, 1280 and 1920 px; style selection preserves text/duration/review; duration entry accepts exact seconds; tabs do not submit; gallery collapses/expands; picker Escape returns focus. CSS rendering at 200% retained page width. |
| Gradient Off | No CSS background gradients on inspected Home, Styles, Videos and empty Routines surfaces in both themes; explicit off rules also cover pseudo-elements and modal surfaces. The requested office dot pattern and actual media remain. |
| Frozen render/export | Passed with installed Python/Node/FFmpeg excluded from PATH. UI, timezone, MP4 and export bundle work with private tools. |
| Executable MCP production | Real CubeRize.exe --mcp authored three handoffs and completed all six stages for an 8-second portrait and 65-second landscape video. H.264/AAC dimensions/duration and actual downloaded exports were checked. Guidance works without a provider connection and reaches the next task. |

The local evidence is ../CubeRize-validation-v013/: fixes-before.log, fixes-after.log, backend-tests.log, desktop-tests-final.log, native-smoke-final.log, packaged-settings-results.json, home-ui-results.json, live-mcp-narrated-result.json, runtime-smoke-final.log and the matching harnesses/screenshots. Each runtime harness uses a private data directory and stops only its own services. Production stores and the running older release were preserved.

The first default packaging attempt encountered files held by the older running app; the previous package was restored from its verified release archive. Final packaging used release/v0.1.3 and the matching source-built media tools. A later staging attempt ran out of disk space; the successful final build and acceptance supersede that failed attempt. The matching media source archive contains the unchanged upstream sources, build script, hashes and licenses.

## Practical limits

Windows WM_NCHITTEST additionally returned HTCAPTION (2) for the actual native drag strip at 125% DPI, with native menu handle 0 (native-drag-results.json). The diagnostic temporarily delayed smoke shutdown only and used a private profile. Physical mouse dragging and native minimize/maximize clicks were not automated. Source reflow at 200% used CSS zoom, not actual browser zoom. Screen-reader speech, forced colors, full accessibility certification, performance profiling, live paid providers and YouTube publishing were not checked. The PDF font remains unidentified; Inter is bundled and fonts are selectable in Settings. Empty libraries show honest empty states; style preview frames come from existing videos, with a book placeholder when no preview exists.

The regression-hunt campaign is incomplete: one unresolved candidate, no independently confirmed regression. See [regression review](regression-review-0.1.3.md). Automatic review rejected the reproduction worker for possible cybersecurity risk before it ran; unit tests are not presented as independent live reproduction.

## Final Home spacing and scrolling follow-up

The final layout enlarges the composer and positions it lower, with a larger gap before the gallery. Video groups use their saved style snapshot names and continue down the page with no eight-item cap. The style picker scrolls its whole popover within the available window height; its stacking order keeps it above real gallery cards.

The populated-collection harness passed 25 checks with 12 actual API-created video records in three style groups and 12 saved styles. It scrolled to the final video, verified every style was present in the scrolling picker, selected a style above gallery cards, and repeated both-theme/four-width and CSS 200% reflow checks. A fresh read-only visual review of desktop and narrow populated screenshots found no visible clipping or overlap. These are temporary test records, not shipped examples. The empty-library 23-check harness and final packaged/native checks also passed again after the spacing change. Evidence: home-scroll-results.json, home-scroll-final.log, packaged-settings-home-final.log and native-smoke-home-final.log.