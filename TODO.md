# Checkfall · Implementation checklist

[Product requirements](PRD.md) · [Technical plan](TECHNICAL-PLAN.md)

Each PR delivers one behavior a reviewer can exercise. Numbers are the suggested merge order. **Needs** lists dependencies so independent work can overlap. A large PR stays together when its parts need to work together for the demo. Check off work only with evidence.

| PR | Outcome | Needs | PRD criteria | Points |
| --- | --- | --- | --- | ---: |
| [01](#pr-01-resolve-a-full-survival-match-from-a-seed) | Replay a legal match to its exact ending | — | 1a–1e | 3 |
| [02](#pr-02-play-a-complete-match-and-immediately-play-again) | Play as White, switch languages and retry offline against a bot | 01 | 2a–2d, 5d | 6 |
| [03](#pr-03-read-threats-and-select-the-intended-square) | See danger and move accurately by touch or keyboard | 02 | 3a–3d | 4 |
| [04](#pr-04-try-the-rook-lesson-and-start-fresh) | Learn a losing escape and a safe one | 03 | 4a–4c, How to Play in 2a | 2 |
| [05](#pr-05-pick-chill-normal-or-ruthless) | Choose three different opponents | 02 | 5a–5d, difficulty in 2a | 3 |
| [06](#pr-06-open-on-a-living-skybound-island) | Enter Skybound and recognize every piece | 03 | 6a–6c | 5 |
| [07](#pr-07-follow-a-moving-piece-and-a-whole-falling-wave) | See and hear moves and collapses | 06 | 7a–7b, sound in 2a and 3d | 3 |
| [08](#pr-08-keep-the-match-playable-under-load-and-recover-graphics) | Finish even on slower phones or after graphics loss | 04, 05, 07 | 8a–8b, full regression | 3 |

**For every PR** include implementation and its tests together. Run typecheck, tests and build, record actual commands and outcomes, and note deviations. From PR 02 onward, smoke-test the playable build and attach relevant screenshots or recordings for UI changes. Ship each new screen, message and accessible label in both Bahasa Indonesia and English. Keep all prior demos working. Never expose controls for unfinished features.

## PR 01. Resolve a full survival match from a seed

**Demo** — Run a fixed move transcript twice. Compare the schedule, events, final position and exact reason for the result. This first slice is executable headlessly.

- [x] Set up npm, lockfile, strict TypeScript, Vite, test runner, dev/build/preview scripts and a minimal root entry. Keep the rules importable without DOM or WebGL.
- [x] Create standard setup, coordinate conversion, immutable match state and a seeded, versioned ring-pair schedule. Expose current warnings and the full forecast.
- [x] Implement legal moves, attacks, hints for blocked pieces, promotion, capture and terminal precedence, automatic passes, simultaneous removal, Final Island and round limit. Emit ordered events and derive stats from them.
- [x] Test every piece, holes and blockers, both pawn directions, double steps, promotion, knight jumps, adjacent kings, ignored threats and excluded special moves.
- [x] Test Black capturing a king on critical ground versus making a normal capture there. Cover one or both kings falling, one or both sides passing, Black passing into a wave and final draw.
- [x] Across ≥100 seeds verify exact counts, unique falls, pair symmetry, ring order, protected starts, all warning transitions and repeatability. Simulate legal games to termination with no round 25.

**Merge when** a clean install can reproduce those games and every outcome follows from the engine alone.

## PR 02. Play a complete match and immediately play again

**Demo** — Open in Bahasa Indonesia, disconnect, tap Main and move in two taps. Pause, switch to English, then resume the same turn. Finish against the baseline bot, copy the result, retry the island and start a fresh rematch.

- [x] Build Home, Play, an initial playable Three.js board and distinguishable pieces, turn/round/seed/tiles/countdown, basic legal highlights, critical warnings, results and Home navigation. Keep screens on one page.
- [x] Bundle Bahasa Indonesia and English catalogs. Default to Indonesian even in an English browser. Add a keyboard-accessible 🇮🇩 ID / 🇬🇧 EN flag toggle beside sound on Home and in Pause, with full language names for screen readers and a visible active state.
- [x] Update document language, UI, announcements and copied results immediately. Persist the choice locally without an account. Test reload, invalid preferences, blocked storage, matching translation keys and offline switching both ways without resuming or changing the match.
- [x] Implement the controller and snapshot presentation queue. Support selection, cancellation, restart, pause, hidden-tab suspension, resume, automatic pass explanations and input locking. Keep the board usable at phone width.
- [x] Start the module worker with a bounded readiness check. If creation fails or the worker stays silent, enable Play with the legal fallback. Use a single provisional opponent that takes wins and otherwise plays a legal move. Validate replies, time out failures, invalidate superseded work and resume pending Black exactly once. Add difficulty selection in PR 05.
- [x] Show the cause, squares, round, remaining tiles, captures and void losses. Test one data-backed title and its negative case. Include a selectable summary if clipboard access fails.
- [x] Reset stats and session identity on Retry island and Rematch, including when the seed repeats. Test Play with a missing or silent worker. Exercise worker errors, illegal moves, duplicate replies, restart mid-search, pause during resolution and Home during a delayed reply.
- [x] Smoke-test the built worker and offline first Black turn, complete match and rematch. Verify no lazy network dependency, including worker restart.

**Merge when** the demo works in both languages in production preview and invalid or late replies cannot change a replacement match.

## PR 03. Read threats and select the intended square

**Demo** — At 320×568 tap the base of e2 directly in front of e1, rotate, then finish a turn by keyboard. Inspect a round-6 tile in rounds 4–7.

- [x] Fit an orthographic camera to the full starting footprint, highest pieces, HUD and safe areas. Recompute on viewport changes. Use portrait and side layouts without page scroll traps.
- [x] Resolve the live canvas pointer against tile tops, reject holes and handle pointer cancellation. Test edges, different pixel ratios, changing selection, cancellation and double taps during resolution.
- [x] Add selection hints, blocked reasons, dots, capture rings, danger stripes, attack toggle, separate critical king warning, last bot move, Final Island countdown and full fall-round hold/toggle preview.
- [x] Add keyboard navigation, semantic grid, square labels, live announcements and focus restoration. Support high contrast, reduced motion and failure-safe local preferences.
- [x] Test all four [release viewports](#release-evidence), including a risky legal move, an occupied warning, a disappearing focused square, keyboard-only play and unavailable storage.

**Merge when** the e2 regression passes on each layout and a player can identify danger and act without color, sound, dragging or hover.

## PR 04. Try the rook lesson and start fresh

**Demo** — Lose on e2, retry, add the blocker, survive the wave, then play a real first move.

- [x] Add How to Play and the nonblocking, dismissible first-match strip. Returning visitors can skip both.
- [x] Build the two round-9 fixtures from the real schedule and engine. Guide e1→e2, play b2×e2, explain the capture and offer retry or the second position.
- [x] Add White on c2, demonstrate the blocked ray and resolve a legal Black reply through the wave. Explain why e2 survived.
- [x] Test replay, exit at either step, pause and clean entry to a 64-tile, 32-piece match at round 1 with empty stats and no pending lesson actions.

**Merge when** the engine proves both lessons and neither branch leaks into the real game.

## PR 05. Pick Chill, Normal or Ruthless

**Demo** — Select each opponent on Home and run the same tactical fixtures under deterministic node limits. Show how the choices and search depths differ.

- [x] Replace the provisional policy with Chill sampling, Normal reply-aware evaluation and Ruthless iterative deepening, alpha-beta ordering and bounded caching. Default to Normal.
- [x] Score survival and escapes ahead of material, including doomed pieces and knight mobility. Reuse engine pass, capture and wave behavior in every branch.
- [x] Enforce 60/250/700 ms initial budgets, frequent deadline checks, completed-depth fallback and a legal first candidate. Keep any presentation delay separate.
- [x] Cover immediate victory for all, saving a critical king and declining a doomed capture for stronger bots. Test cache isolation across side, position, round and schedule, deadline interruption and stale replies.
- [x] Run seeded legal matches with each bot. Repeat pause, restart during search, worker failure, offline retry and rematch using the production bundle.

**Merge when** each difficulty affects play, a timed-out active turn produces one legal move and a search cancelled by pause or restart produces none.

## PR 06. Open on a living Skybound island

**Demo** — Watch the corner crumble, press Play halfway through, then inspect the restored board on a small phone and desktop.

- [x] Create original seeded limestone and turf blocks, basalt facets, visible seams, layered sky, ruins, windmill, waterfalls, mist and bird. Share geometry and materials. Anchor contact shadows to intact tiles.
- [x] Model the six distinctive silhouettes and two marked teams from [S6](PRD.md#s6-recognize-skybound-at-a-glance). Tune lighting, projection and warning visibility with real screenshots.
- [x] Create the custom wordmark, tactile controls and independent demo choreography. Support Play during any demo frame, repeat visits, reduced motion and a clean transition to White’s view.
- [x] Inspect opening, warnings, holes and endgame at all four sizes. Repeat pawn-base selection with final meshes. Record initial draw-call and triangle counts and check readability at actual phone size.

**Merge when** Play never waits for the demo, no demo state affects the match and scenery leaves pieces, warnings and text legible.

## PR 07. Follow a moving piece and a whole falling wave

**Demo** — Watch a knight cross a hole and a king fall. Skip the ending, repeat with reduced motion and compare engine outcomes. Restart midway through a wave.

- [x] Animate piece-specific movement and idle reactions from events. Pool chips, drop the batch together, separate riders and offer a skip on the longer decisive fall only.
- [x] Add short original synthesized effects, gesture activation, Home and in-game mute, saved preference and silent fallback.
- [x] Verify move and wave durations, prompt input return, and equivalent state after skip, hidden tab, pause, restart mid-collapse and audio failure. Ensure expired animation callbacks cannot unlock a new match.

**Merge when** normal, interrupted and instant presentation of the same transcript produce identical results and only one next turn.

## PR 08. Keep the match playable under load and recover graphics

**Demo** — Reduce the rendering budget during play, lose and restore WebGL mid-turn, then finish and rematch offline without losing a move.

- [x] Adapt resolution, clouds, debris and shadows after sustained frame pressure. Add recovery hysteresis, idle throttling, delta clamping, hidden suspension and disposal. Preserve interaction and accessible labels.
- [x] Handle context loss at startup and during play with useful controls. Restore the authoritative match and safely resume or retry. Inspect GPU resources, worker counts and memory across ten restarts.
- [ ] Complete the release evidence below, address regressions and record measured misses. Check uninterrupted play and decisive endings with final visuals and bundled worker.
- [x] Supply README controls, rules, bot tuning, local launch, verification results, limitations, assets and static Vercel settings. Include lockfile and tests. Do not deploy or connect accounts.

**Merge when** the production acceptance game and rematch pass, the recovery demo preserves state and the handoff distinguishes measured results from goals and unchecked devices.

## Release evidence

Keep results with the release PR and summarize them in the README. See [verification notes](docs/verification.md) for recorded results and remaining checks.

- [x] Run `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and `npm run preview`. Verify `npm run dev` separately. Record versions and results. Refresh `/` online, inspect the bundled worker, disconnect after readiness and confirm zero backend or external requests.
- [ ] Inspect **320×568, 390×844, 844×390 and 1440×900**. Check both languages for clipping and wrapping. Capture opening, warning, collapse and endgame per layout. Check clipping, tall-piece occlusion, critical markers, text, focus, console errors and touch accuracy.
- [x] Exercise tap, rotation, arrows, Enter/Space, Escape, pause, tab hiding, mute, high contrast, reduced motion, lesson exit, result copy, Retry island and Rematch. Label emulation and list unavailable physical devices.
- [x] In each language on phone-sized production preview, play to a decisive result, verify the displayed cause against the actual ending and immediately start another game. Check the simultaneous draw separately.
- [x] Record profile and device, compressed transfer through first playable move, cold start, draw calls, visible triangles, active frame times, and ten-restart resource trends against [PRD goals](PRD.md#how-success-will-be-measured).
- [ ] Record actual two-second recognition checks, match lengths, sample size and draws where available. Separate automated games from human playtests. Mark unavailable evidence clearly.

## Follow-up 09. Tell the story before play

- [x] Establish the two armies, follow the falling corner and cut to the king with localized captions. Support instant play, skip, replay and reduced motion.

## Follow-up 10. React to the move

- [x] Update the menu, lesson, bot names, hints and results in both languages. React to actual events and yield to the next selection. Preserve unambiguous accessibility labels and warnings.

## Follow-up 11. Make pieces step off their bases

- [x] Pose feet, knees, arms and torso along the direction of travel. Give knights a vault, synchronize footsteps and show contact before captures. Check e2–e4 mid-stride and keep the reduced-motion path.

## Follow-up 12. Bring expressions and life to Skybound

- [x] Update the character faces, costumes and sky. Add moving water, petals, blossom trees and cloud companions. Reduce decorative load on slow frames and keep small boards clear.

## Follow-up 13. Lower the match camera

- [x] Project the board, markers and input grid through a shared perspective view. Check every square center at all four ring sizes and test taps on each side of the sloping boundary.
