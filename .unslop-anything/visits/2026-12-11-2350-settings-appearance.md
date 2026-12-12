# Settings and desktop appearance review

Verdict: Settings now contains the preferences people expect to find there, while the office keeps the workspace's character.

Stack: React, TypeScript, native HTML dialog and controls, CSS variables, Electron desktop application.

Reviewed: Home, Settings Appearance/AI, Routines and routine setup at 1440×1000 and the new 760×560 desktop minimum, in light and dark. This is a desktop-only app scope. Existing isometric room artwork stays dark illustrated furniture in the light canvas. Native Windows packaging is a separate root release gate.

Performance: Not profiled.

## Explicit requests implemented

- Settings replaces the old sidebar AI connection item. The AI connection form and model chooser are inside Settings.
- Gradient on/off, two colors, intensity, and interface font are editable with immediate feedback. Inter is bundled; System, Arial, Georgia and Tahoma use installed fonts and fallback families.
- Light, Dark and System themes; smooth short transitions with a UI animations switch and an operating-system reduced-motion override.
- Quiet desktop/mac-like chrome retains glass without simulated operating-system titlebar buttons. Home replaces Create video; the account footer and global hierarchy/status bar are removed.
- The Home workflow's redundant local/offline/model status labels were removed after the fresh review. Actual unavailable-stage behavior remains explained in agent details.

## Runtime evidence

`../CubeRize-validation-v012/settings-audit-results.json` records **26 successful checks, zero failures and zero page errors**, using the source backend, real SQLite/API records and isolated data. The AI connection positive test used a local HTTP fixture provider, not a real external model or user credentials.

- Native modal state, reverse Tab focus containment, Escape and opener focus restoration.
- Gradient colors and intensity change actual computed page values; disabling the gradient sets its contribution to zero.
- Font family changes the actual computed body font and survives reload.
- Light/Dark/System switching, including a live change of the OS color preference.
- Motion off survives reload; reduced-motion overrides enabled pseudo-element transitions.
- Failed AI connection keeps endpoint/model fields, clears its key immediately, and presents a recoverable error. A fixture provider connects successfully through the existing real API.
- Appearance is durably stored through the local preferences API. The audit restarts the service with the same database on a different origin and verifies all preferences and the rendered Tahoma font. This proves app-service restart persistence, beyond a localStorage-only reload.
- Restore defaults changes appearance without deleting workflow data.
- Home, Settings, Routines and the wizard have no horizontal page overflow, unnamed controls, undersized controls or clipped text reported by the scoped final DOM probes at both desktop sizes and in both themes. The earlier Home prompt/menu labels and short text-link targets were fixed during this review.

The final Home status-label removal is confirmed separately by `settings-home-final-results.json` and refreshed `settings-home-{light,dark}-{760,1440}.png` screenshots. All audit-owned Vite, service, browser and fixture-provider processes stop in finally handlers.

Build and lint pass. Lint retains the known SVG Fast Refresh warning outside this scope. The detector scans all three new settings/appearance files with no findings, skipped or unreadable files (`settings-detector.json`).

## Wiring accounting

The root recorded the pre-change wiring. The final checker retains 4/4 links, 14/14 fields, 6/6 raw IDs, 22/22 files, and 195/199 handler patterns. It is **not** reported as clean. All four missing patterns are explained by explicit user changes: the global search/hierarchy/provider toolbar was removed, the sidebar's direct setModal callback now opens Settings, and the old topbar model Manage/refresh callbacks moved into the Settings AI pane. Video search remains in Videos, and the AI connection API/form behavior remains available in Settings. No business workflow was removed.

## Fresh look and limits

The root's fresh review found the remaining generic Local workflow label on Home. It was removed, along with the redundant Home provider badges, in one fix batch and checked again. The screenshot reference, glass and gradient are explicit user choices rather than detector-derived identity changes.

No accessibility certification is claimed. Real browser zoom, screen-reader output, forced colors, keyboard color-dialog behavior, animation frame timing, and performance profiling were not checked. Screenshot/DOM checks do not establish all contrast ratios, and some production-office secondary text remains small to match the dense supplied reference. Other installed fonts can differ across devices. The illustrated office's source attribution and Codex identity have a separate sibling review.
