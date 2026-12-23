# CubeRize v0.1.5 regression review

Reviewed 2026-12-23 using the installed regression-hunt skill. The investigation
pins v0.1.2 (`e70607717051ca9fafd8141f53a892a4f001095b`) as S0 and v0.1.4
(`ae3b77a941a16ee55a281b02ada70a73d93686fe`) as S1. Discovery accounts for
all 37 changed paths; its focused review lists 19 implementation/configuration paths. This
scope evaluates the release changes that preceded 0.1.5. Current-package
acceptance is separately described in [validation](release-validation-0.1.5.md).

## Result

There are **zero confirmed regressions, one rejected candidate and zero
unresolved candidates** in this scoped campaign. This is not proof that every
possible regression is absent.

Candidate `h001-001` alleged that removing Electron's application menu lost
Windows editing shortcuts. The paired unchanged source builds both retain
Ctrl+A, Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z with the Home textarea focused. S0
has Edit menu roles and S1 has no native menu. Disposable hosted Windows
checks on the published 0.1.2 and 0.1.4 packages also produce the expected
copy/cut/paste values and selection/history results. The native input route
is Electron `webContents.sendInputEvent`, not a DOM `KeyboardEvent`.

An independent read-only adjudicator rejected the specific hypothesis because
the required S1 failure is contradicted by the observed results. No defect
severity is assigned. v0.1.5's explicit editing dispatch is hardening; this
review does not reclassify the passing v0.1.4 behavior as a demonstrated bug.

## Evidence and limitations

The sealed external campaign is `../../CubeRize-regression-v015-20261213/`
relative to this document. Its accepted records are:

| Stage | Record | Result |
| --- | --- | --- |
| Preparation | `attempts/a001/prepare.json` | Frozen exact sources, diff and context. |
| Discovery | `attempts/a002/hunt.json` | All 37 paths accounted for; one candidate. |
| Paired experiment | `attempts/a004/reproduce.json` | Actual unchanged builds, matching native history/selection results. |
| Independent replay | `attempts/a005/replay.json` | Blocked before live execution; no behavior claimed. |
| Adjudication | `attempts/a010/decision.json` | REJECTED, with all cited files directly bound and scoped evidence reasons. |
| Final report | `attempts/a011/report-stage.json` | HTML, Markdown and JSON preserve one rejection, zero confirmed regressions and zero unresolved candidates. |

The final generated reports are `attempts/a011/reports/index.html`,
`report.md` and `report.json` inside that campaign. The renderer exited 0;
inspection found all 29 evidence links present and confined to the campaign,
with matching counts across formats and no inspection errors. Its immutable
index/ledger inputs are saved under `runtime/campaign-final-report-input.json`
and `runtime/progress-final-report-input.md`. Report production is complete;
the retained replay and coverage limits below still apply.

The dedicated replay was rejected by automatic host cybersecurity-risk review.
It performed no live runs. The separately existing coordinator-authored
[hosted baseline run 51233485316](https://github.com/CubeixRop/CubeRize/actions/runs/51233485316)
is corroborating execution, not a successful distinct-agent replay. An
evidenced exclusion can be adjudicated without replay; it contributes no
confirmed-regression count. The blocked record remains retained.

The original experiment used fresh profiles and hidden windows; clipboard
isolation could not be created locally, so that worker did not touch the shared
clipboard. The hosted runner provided disposable clipboard scope for the
separate acceptance. Physical input routing, real focus changes, every
keyboard layout/control and other platforms remain unverified. Numeric
baseline ZIP hashes are not printed in the retained hosted log, although the
workflow fails if a ZIP differs from its accompanying release manifest.

Initial worker handoffs summarized guidance rather than fully inlining it.
Workers subsequently read and verified exact saved guidance hashes before
target review. The coordinator finalized the original experiment's complete,
hash-verified build archives and sealed record after worker execution access
ended; that provenance is recorded in its setup. Unused unbound reservations
and early build/harness failures remain in the operational ledger. Hash seals
establish evidence integrity, not universal correctness.

The first rendered report (`attempts/a009/`) retained UNRESOLVED because ten
citations in a006 were only recursively sealed and the renderer required direct
bindings. No old record or seal was edited. A fresh adjudicator issued a010
after inspecting the same raw evidence, with a direct-citation audit showing
zero missing paths. Earlier reports remain intact for provenance.

## v0.1.5 changes and release acceptance

The release adds explicit window-scoped edit actions and preserves menu-free
chrome, bounded zoom, F11 and modifier pass-through. It also isolates Electron
MCP launcher caches after concurrent validation produced cache access errors.
The new two-session packaged test rejects those errors and passes.

The uploaded v0.1.5 ZIP passed hosted run 51241422288 for native text/history
and actual clipboard contents. Lint/build, 74 backend tests, 19 desktop/MCP
tests, native/frozen-runtime checks, 39 packaged UI checks and complete narrated
short/long render/export acceptance passed. A transient non-JSON `get_run`
observation did not recur in two complete acceptance runs; its cause is not
proven and the original diagnostic is retained. No exhaustive absence-of-bugs
claim follows from these checks.
