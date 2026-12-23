# CubeRize 0.1.5 validation

Checked 2026-12-23 on Windows x64. This candidate adds explicit window-scoped editing accelerators while retaining the hidden native menu, and isolates the Electron MCP launcher cache from the desktop and other assistant sessions. Package, lockfile, generated MCP package, executable and API versions are 0.1.5.

| Check | Observed result |
| --- | --- |
| Source checks | Lint and TypeScript/Vite production build passed. |
| Backend | 74 tests passed with isolated Python 3.12 dependencies. |
| Desktop/MCP | 19 tests passed against the new package, including simultaneous packaged MCP sessions, stdio shutdown, live IPC and client identity. The parallel test rejects Chromium cache creation/move errors. |
| Native editing | The real packaged Home textarea accepted text, selected all, undid, and redid through both Ctrl+Y and Ctrl+Shift+Z. Hosted Windows run [51241422288](https://github.com/CubeixRop/CubeRize/actions/runs/51241422288) additionally passed actual copy/cut/paste and clipboard-value assertions against the hash-verified uploaded v0.1.5 ZIP. The application menu remained absent. These checks use Electron native input, not DOM keyboard events. The disposable runner clipboard is separate from the shared user desktop. |
| Native window | Isolated executable smoke exited 0 using the frozen backend and Windows-only PATH. Windows hit testing returned HTCAPTION (2) on the drag strip; native menu handle was 0. F11 entered/exited fullscreen, zoom increased by 0.5 and reset to 0. |
| Frozen runtime | Windows-only PATH check passed UI, timezone, MP4 rendering and export using bundled service/media tools, without external Python. |
| Assistant video acceptance | Short 720×1280 and long 1280×720 videos completed all six stages, including three assistant handoffs and next-stage guidance without a provider URL. Both had H.264 video/AAC system narration, requested duration and downloadable captioned exports. A second diagnostic run also passed both formats. |
| Home | 23 checks passed: form preservation, style picker, gallery, tabs, themes, gradient Off, 375/768/1280/1920 px reflow, 200% CSS zoom and no JavaScript errors. |
| Settings/routine office | 16 checks passed across dark/light at 1440×1000 and 760×560, including durable appearance after a fresh service origin. |
| Branding | Rendered wordmark/page title are CubeRize; packaged API reports 0.1.5. |
| Distribution | Complete ZIP has 979 entries and all 12 required runtime/media/license entries, with zero unexpected private/database/key entries. Direct EXE reports 0.1.5. ASAR main/helper/assistant code and all 26 service app files match source. |
| Media sources/notices | Both media binaries match recorded hashes. All three upstream source archives match their declared hashes. Source manifest, provenance and build script match the package; Python inventory license paths are present. |
| Text scans | Zero high-confidence credential findings in 122 tracked/unignored source text files after documentation/code-graph refresh and 1,685 packaged text files. Binary executables are outside text-scan coverage. |
| Knowledge graph | `graphify update .` completed without a provider key: 1,098 nodes, 2,397 edges, 62 communities. This is an AST code refresh, not new semantic extraction of changed prose. CSS is not modeled by this extractor; three entry/script files yielded no symbols. |

The full portable folder is in `release/v0.1.5/CubeRize-win32-x64/`; the separate executable requires adjacent support files from the ZIP. Matching media sources and SHA256SUMS.txt accompany it. Previous releases and user data were preserved.

Harnesses, JSON observations and screenshots are retained outside Git at `../../CubeRize-validation-v015/` relative to this document. Current-package CI evidence is in its `ci-v015/` folder. The pinned regression campaign is separately retained at `../../CubeRize-regression-v015-20261213/`; see [regression review](regression-review-0.1.5.md).

The first current-package hosted run (51236807131) stopped before app execution because its read-only workflow token could not download a draft release. Granting the short-lived repository workflow token push access enabled draft downloads; no personal token was passed to CI. The succeeding run above passed. Two earlier baseline CI attempts exposed harness bugs (main-process require scope and asynchronous Electron clipboard calls); those were corrected before the paired run 51233485316 passed. These setup failures are retained separately from app results.

An early parallel validation run timed out in MCP startup and reported Chromium cache access errors. The isolated launcher change was followed by passing simultaneous-session checks. One earlier narrated acceptance returned a non-JSON get_run error under concurrent validation load; it did not recur in two complete short/long acceptance runs, including a diagnostic service launcher. Its original error is retained as a validation observation rather than attributed to a proven root cause.

These checks establish behavior for the stated workflows and environment. They do not prove absence of all bugs or certify every provider/model, physical keyboard route, every clipboard format/control, accessibility mode or performance condition. The exact design-board font remains unknown; Inter is the bundled default.

## Dependency advisory assessment

The final `npm audit --json` reports two underlying advisories across five
dependency nodes (four high, one low). This is not a clean dependency audit.
`plist@3.1.1` is affected by high-severity
[GHSA-rwwr-mcmf-whxp](https://github.com/advisories/GHSA-rwwr-mcmf-whxp),
patched in 5.0.1. Its paths are development-only Electron packager/macOS
signing/universal tooling; the four flagged packages are absent from the Windows
app ASAR. `hono@4.13.24`, pulled through the MCP SDK and shipped in the ASAR,
is affected by low-severity
[GHSA-fchq-xxfc-3c5m](https://github.com/advisories/GHSA-fchq-xxfc-3c5m),
patched in 4.13.26. That advisory concerns AWS Lambda/ALB adapters; CubeRize's
reviewed assistant entry uses `StdioServerTransport` and private local IPC,
with no Lambda adapter entry. No reachable exposure was demonstrated in the
scoped Windows desktop deployment. These dependencies were not upgraded in
this release and remain maintenance debt; this assessment does not certify
other deployment modes. The raw audit is retained as
`../../CubeRize-validation-v015/dependency-audit.json`.
