# Regression review for 0.1.1

The regression-hunt workflow reviewed the complete v0.1.0 first-parent change:

- Before: [`89541604fed7c504f9abaaea0b88d3f2e45464d4`](https://github.com/CubeixRop/CubeRize/commit/89541604fed7c504f9abaaea0b88d3f2e45464d4).
- After: [`24273560e241d9be4a1ffc544751b031cf845541`](https://github.com/CubeixRop/CubeRize/commit/24273560e241d9be4a1ffc544751b031cf845541), tagged v0.1.0.

Preparation, full-change discovery, live reproduction, independent replay,
adjudication, and report stages were sealed, integrity-checked, and accepted.
The reproducer, replayer, and adjudicator were distinct fresh agents on a shared
host; this is not an isolated-host verification claim. Discovery completed for
the pinned change, with one candidate, zero confirmed regressions, one rejected
claim, and zero unresolved candidates. Complete coverage does not mean bug-free.

## Empty-prompt routine compatibility

Both independent experiments built and ran the real before/after applications
through their HTTP APIs. The same unchanged workload created an empty-prompt
routine on the old version, ran it successfully using its generated fallback,
then restarted the new version against the same SQLite database. The new version
read the saved routine but returned HTTP 409 when asked to run it.

The before/after difference and its cause were demonstrated. The independent
adjudicator rejected it as a regression because v0.1.0 intentionally introduced
the same idea-or-direction requirement in setup validation, workspace controls,
and the API. The scoped evidence does not establish automatic migration between
packaged desktop data directories.

Version 0.1.1 deliberately restores the manual fallback for compatibility and
enables the corresponding manual controls. This is a compatibility improvement,
not a confirmed finding from the regression campaign. Scheduled runs continue
to require saved ideas.

## Separate defects corrected during release validation

- Assistant-authored runs omitted per-agent routine space instructions. The
  shared direction extraction now runs before selecting assistant/provider mode.
  A focused test failed before the fix and passes for all three persisted
  assistant requests, including guidance eligible only from later stages.
- The routine modal clipped the six-step header on desktop. It now uses the
  board's wider layout, stays inside the viewport, and allows content scrolling.
- Some routine agent arrows inherited an incorrect position. All five visible
  connectors now sit between their adjacent cards.
- Portrait previews used their intrinsic media size and overflowed the player.
  The video now fills the player bounds with `object-fit: contain`; actual short
  and landscape renders were inspected at desktop and minimum window sizes.
- The first frozen-service package omitted the Windows narration helper, causing
  a silent fallback even when Windows speech was available. Packaging now includes
  that helper. Real assistant-driven short and landscape renders verified spoken
  narration after the fix; the runtime smoke also checks that the helper is present.

These defects were found and fixed in the release working tree. They are not
counted as confirmed before/after findings from the frozen v0.1.0 campaign.
The full local evidence package retains actual source exports, setup, PoCs,
logs, checks, and rating/exclusion reasoning for human review.
