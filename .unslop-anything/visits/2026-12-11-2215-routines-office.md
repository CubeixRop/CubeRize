# Routine production office review

Verdict: The office now has a production workflow behind the furniture; its small secondary type still asks for good eyesight.

Stack: React 19, TypeScript, Vite, native SVG, Electron desktop application.

Reviewed: Running Routines workspace at 1440×1000 and the desktop minimum of 1000×680. Tasks: choose a routine, inspect each of six agents and saved instructions, edit and save setup, start from a saved idea or a new prompt, and open a real review checkpoint/video. Headless installed Microsoft Edge used an isolated frozen backend and private temporary database. Production user data and credentials were not used.

Score: 21/24 Discharged. Task path 3 · Truth 4 · Native fit 4 · States and input 4 · Access 2 · Specificity 4.

- Task path 3: The two creation paths work: the office toolbar consumes the saved idea queue and the composer starts its supplied prompt. Their neighboring labels remain similar.
- Truth 4: Run status, completed stages, waiting counts and video counts were checked against actual API records. Disconnected model copy was corrected to “Local workflow” / “Offline agents.”
- Native fit 4: Actual buttons and native select elements work by keyboard. All 18 room, stage-path and agent-list controls showed visible 2px focus and selected with Enter or Space. Fullscreen, zoom limits and reset worked.
- States and input 4: Empty, real waiting-review and request-failure states were exercised. A failed new prompt now remains in the composer with a recoverable inline error.
- Access 2: Desktop controls have names and adequate minimum pointer targets, but much secondary information remains 9–10px. Actual browser zoom and a screen reader were not checked; the CSS 200% rendering check is supporting evidence only.
- Specificity 4: The room arrangement, varied production furniture, agents and work stages visibly belong to this video workflow and satisfy the supplied office reference.

Performance: Not profiled. This run verifies behavior and layout, not release performance.

## Findings fixed during this review

- `src/App.tsx:357`: A failed prompt request was caught and resolved in the App callback, which caused the child composer to clear the failed draft. The callback now rethrows after the existing notification. A deliberately failed request retained its exact prompt and displayed the inline error on retest.
- `src/RoutineWorkspace.css:176`: The selected-agent Edit action was 23×20px. It now has a 28×26px minimum target, and the final DOM probe reports no undersized controls.
- `src/RoutineWorkspace.css:207`: The compact office originally used a 124% scene width, cropping both lateral edges. The 112% scene fits the 1000×680 desktop canvas. The compact stage text was increased where space permits.
- `src/RoutineWorkspace.tsx:108`: The setup control now has an explicit accessible name when its visible text is hidden at compact widths.
- `src/RoutineWorkspace.tsx:136`: “Manual handoff” was inaccurate for the actual disconnected provider workflow. The final label identifies offline agents.
- Waiting-review links originally repeated the same generic action. They now show the actual video title plus the actual stage and required action, with the full value in the accessible name and title. The run summary says “Awaiting approval” so it cannot be confused with the sixth Review agent. Final inspection confirmed all three real waiting entries.

## Minor

- `src/RoutineWorkspace.css:103`: Section headings and secondary model/status information use small 9–10px type. It matches the dense supplied reference, but stronger secondary text would help users who need larger type.
- `src/RoutineWorkspace.tsx:108` and `src/RoutineWorkspace.tsx:133`: The saved-idea and supplied-prompt actions have similar “Make a video” labels. The saved-idea action has a specific title, and both flows were verified independently. This remains a small learning cost.

## Accepted reference choices

- Glass and restrained translucent materials are expressly requested by the user. The detector's `glass-everywhere` lead is accepted within this scoped reference treatment.
- Small tracked uppercase section labels follow the supplied screenshot. The detector's `tracked-caps-label` lead is recorded as a reference choice; legibility remains the minor finding above.
- The `status-dot` lead is the schedule switch thumb, backed by the actual On/Off text. It is not meaning carried by color alone.
- Long run/video titles intentionally truncate in the narrow rail. The full accessible name remains present and the item opens the editor, where the full title is readable.
- The DOM probe's one contrast lead is a decorative, aria-hidden path arrow. It does not carry the stage name or interaction.

## Wiring preservation

Root recorded the wiring baseline before the App edits. The final checker reports 4/4 links, 14/14 fields, 20/20 files, 189/195 handler patterns and 6/7 raw IDs. Its missing patterns are accounted for by the authorized redesign: routine row buttons became a native select, old routine cards were replaced by the office, inline callbacks changed shape, and `routine-live-prompt` became a unique React ID still connected to its label. Runtime checks verified the chooser, new routine dialog, setup save, saved-idea run, supplied-prompt run, video navigation, agent selection, zoom and fullscreen. The checker is not reported as clean; its exact final output is `wiring-check.txt` in the evidence folder.

## Evidence

All evidence is under `../CubeRize-validation-v012/`:

- `audit-results.json`: 14 checks completed successfully after the prompt recovery fix, with zero page errors.
- `saved-idea-results.json` and `saved-idea-run.json`: One additional real saved-idea test, including cursor 0→1 and the exact consumed idea.
- `final-label-inspection.json`: Final video/stage names and “Awaiting approval” summary verified after the last copy change.
- `real-run.json`: Real prompt-created workflow and routine/style/space snapshots. It reached `waiting_review` with script complete and five queued stages; UI waiting counts matched API records.
- `prompt-failure.json`: Retained input and visible inline error after deliberately interrupting one request. Positive workflow tests used the real backend without API mocks.
- `after-routines-1440x1000.png`, `after-routines-1000x680.png`: Final clean screenshots with live review-state fixture data.
- `after-real-run-editor.png`, `after-fullscreen.png`, `after-prompt-error.png`: Interaction states.
- `dom-probe-1440x1000.json`, `dom-probe-1000x680.json`: Final probes report no unnamed controls, no undersized targets, no clickable non-controls, no page overflow and no color-only meaning. Intentional long-title truncation is listed above.
- `unslop-detector.json`: All three scoped files scanned; three contextualized leads listed above.
- `audit-routines.cjs`: Reproducible isolated harness; `--screens-only` captures final views and `--saved-idea-only` tests queue consumption. All owned services and the headless browser are stopped in `finally`.

Build passed. Lint passed with the existing Fast Refresh warning for exporting the SVG component and coordinate constants from one module. `graphify update .` completed after the final source fixes: 896 nodes and 2022 edges.

## Not checked

- Release packaging, installation, native Electron window behavior and final executable delivery belong to the main release task and were not run in this visual audit.
- Performance, browser zoom, screen-reader output, high-contrast mode and forced colors were not profiled or certified. A CSS 200% render was inspected; it preserves page width but is not equivalent to browser zoom and should not be treated as that check.
- A connected external model, assistant handoff, full video render/export and automatic schedule execution were not exercised. This audit intentionally inherited no provider credentials.
- Phone/tablet layouts are outside the requested desktop reference scope. Only the stated desktop minimum and larger target were accepted here.
- The file named `before-routines-1440.png` was captured after the new office landed during startup. It is initial-render evidence, not a valid old-design baseline.

The fresh screenshot-only reviewer confirmed that the office is the strongest product-specific element, and identified the earlier compact crop and weak secondary type. The confirming look verified that the crop was fixed and found the repeated review links; those links were then given video/stage identity and checked in the final DOM. The type limitation remains recorded.
