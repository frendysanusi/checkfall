# Checkfall · Technical plan

[Product requirements](PRD.md) · [PR checklist](TODO.md)

[Flow](#from-play-to-the-next-island) · [Decisions](#decisions-and-proposed-defaults) · [Files](#frontend-ownership) · [Rules](#one-engine-for-humans-bots-and-lessons) · [Runtime](#turn-ownership-and-worker-safety) · [3D and input](#presentation-and-device-behavior) · [Verification](#verification-and-evidence) · [Estimate](#estimate-by-playable-outcome)

## From Play to the next island

1. **Load once.** Restore the saved language or start in Bahasa Indonesia before the first frame. Prepare local assets, renderer, worker or legal fallback, and controls. Run Home on an isolated demo. Enable Play as soon as input is ready.
2. **Start fresh.** Generate a seed and schedule, restore the full board and frame White. The optional lesson uses its own session.
3. **Take turns.** Commit a legal action, including any automatic passes and waves. Present the resulting events. Ask for input only when ready.
4. **Finish and replay.** Render the recorded outcome. Retry keeps the seed. Rematch changes it. Either replaces the entire session.

### What exists today

- The planning baseline was an empty repository. PRs 01–03 introduce the rules, offline match and accessible controls. Paths below describe the target architecture.
- The [PRD](PRD.md) defines visual direction and behavior. Use rendered screenshots to tune projection, legibility and performance.

## Decisions and proposed defaults

### Established requirements

- One root page, local state, Vite, strict TypeScript, Three.js, DOM/CSS and a module worker. No API endpoints, database, server functions, remote fonts or runtime services.
- White always moves first. King capture wins immediately. Attacks permit risky moves. Only a simultaneous king fall draws. Round 24 is the hard stop.
- Build the deterministic engine first, then a playable loop, then presentation and production verification. The three budgets and performance figures are initial targets.

### Product choices for the spec owner

| Open choice | Recommended starting behavior | Alternative and tradeoff |
| --- | --- | --- |
| How strong is the early side bias? | Shuffle the four pairs on files a/h, ranks 3–6, into wave one. All eight avoid starting armies. This deliberately makes wave one fixed across seeds. | Weight those pairs more heavily among eligible outer pairs if playtests call for earlier variation. |
| What does sharing mean? | Display a decimal unsigned seed, include it in copyable results and support local Retry island. Describe it as island identity. Bot timing can change moves. | Add seed entry for remote recreation if requested. A shared replay would also need the move transcript. |
| Which title can be earned? | Show “Last Knight Standing” for a win where White’s only surviving non-king piece is a knight. Otherwise omit the title. | Define more predicates later if testing shows the reward is too rare. |

### Technical choices for the team

- **Seed stability.** Use a small fixed 32-bit generator such as Mulberry32 with an explicit shuffle order and golden fixtures. An external generator adds a dependency and version drift.
- **Offline worker.** Prefer a bundled, self-contained module worker retained in memory. An independently fetched chunk would require explicit retention for offline replacement. Prove the production path in PR 02.
- **Test tooling.** Start with Vitest for pure fixtures and Playwright for browser flows. Manual checks still cover perceived scale, device performance and two-second recognition.

## Frontend ownership

| Proposed files | Responsibility and boundary |
| --- | --- |
| `index.html`, `src/main.ts`, `src/app/session.ts` | Bootstrap, one renderer and frame loop, in-memory screens, worker lifecycle, pending presentation and session invalidation. Only the session commits transitions. |
| `src/game/` | `state.ts`, `schedule.ts`, `moves.ts`, `resolve.ts` and `events.ts` own coordinates, attacks, legality, forecasting, terminal reasons and event order. `stats.ts` folds committed events once. No clock, DOM, Three.js, storage or search policy. |
| `src/bot/` | `client.ts` owns worker requests. `search.worker.ts`, `search.ts` and `evaluate.ts` search snapshots using the game engine. No UI state. |
| `src/scene/` | `board.ts` owns cameras and rendering. `court.ts` batches tiles, pieces and shadows from snapshots. `models.ts` builds shared geometry. `opening.ts` and `skybound.ts` animate the demo and scenery independently of match state. |
| `src/ui/` | `screens.ts`, `board.ts`, `input.ts`, `lesson.ts`, `preferences.ts` and `styles.css` translate actions and display engine facts. Both input methods dispatch the same intents. |
| `src/ui/i18n/` | Bundle `id.ts` and `en.ts` with the initial page. Give both catalogs the same typed keys and format parameters. Keep event reasons, piece IDs, coordinates and numbers language-independent. Format full messages in the UI, including live announcements and share text. |
| `src/audio/effects.ts` | Gesture-activated Web Audio effects driven by presentation events. Audio is optional and has no authority over timing or outcomes. |
| `tests/` and root tooling | Unit, replay, worker and browser suites. Include `package.json`, `package-lock.json`, strict `tsconfig.json`, Vite config as needed and README. Keep browser fixtures out of production entry points. |

## One engine for humans, bots and lessons

### Represent the island once

- Use index `8 × (rank − 1) + fileOffset` with a1 = 0 and h8 = 63. A serializable position contains pieces by square, side, round and optional terminal outcome. Associate it with a versioned seed and a 64-entry fall-round array.
- Keep an explicit completed-round value or intact mask. During round 6 the round-6 batch is intact. In a terminal fall snapshot it is gone, while Black capturing White’s king leaves the batch intact. Do not infer terminal terrain solely from the displayed round.
- Use zero-based file and rank distances to the nearest edge for ring membership. Pair index `i` with `63 − i`, enumerate only the lower index in ascending order and shuffle whole pairs with seeded Fisher–Yates. Use separate randomness for decoration and bot sampling.

| Ring | Pair allocation by round | Remaining squares |
| --- | --- | --- |
| Outer · 14 pairs | R3 takes 4 side pairs. Reserve e1/d8 and e8/d1. Shuffle the other 8 pairs, take 4 for R6 and combine the last 4 with both reserves for R9. | 56 → 48 → 36 |
| Second · 10 pairs | R12 takes 5, R15 takes 5. | 26 → 16 |
| Third · 6 pairs | R18 takes 3, R21 takes 3. | 10 → 4 |
| Center · 2 pairs | R24 takes both. A live match cannot continue. | 0 |

- `forecast(square)` reads the schedule. For the next wave, `due − round` of 2, 1 or 0 yields dots, amber “2” or critical “1”. Show the absolute round in full preview. Derive Final Island from four intact tiles and count inclusively through round 24.

### Commit one decision

1. `legalMoves(position)` uses intact terrain, piece rules and occupancy only. `attacks(position, side)` includes pawn diagonals and king adjacency. Evaluate selected destinations after vacating the origin and removing any captured piece. Expose attack and imminent fall separately, without filtering risky moves.
2. `advance(position, move)` validates the choice, applies movement, capture and promotion, and emits ordered events. On king capture return the result immediately. For a blocked side emit a pass instead of requesting an action.
3. After a White action switch to Black. After a Black action collect every due square and occupant from the same pre-wave snapshot. Remove the batch atomically, emit one wave event, then evaluate both kings together. Record cause, king coordinates, winner or draw, and the actual ending round.
4. If live after Black, increment the round and set White. Continue automatic passes until a choice or terminal result. Bound work by the remaining half-turns through round 24, at most 48. Assert on overflow. Never manufacture a draw to hide a bug.
5. Return the next snapshot and ordered events, including pass explanations and wave occupants. Only committed play updates captures and void counts. Replay from the versioned seed and accepted moves for both sides. Passes and waves derive from the engine.

### Lesson fixtures

- Start directly in round 9 with rounds 3 and 6 resolved. Place only the specified kings and rook. The outer ring reserve protects e1. Squares b2 through f2 belong to the intact second ring.
- Guide White e1→e2. First run Black b2×e2 through the engine and finish before the wave. On retry with a White pawn on c2, assert the capture is absent. A proposed scripted Black king move f6→f5 lets the actual wave remove e1 while e2 survives. Keep retry and exit independent of the main match.

## Turn ownership and worker safety

| Controller state | Accepted work and transition |
| --- | --- |
| Home / lesson | Demo and lesson own disposable positions. Play or exit invalidates old callbacks. Start with a fresh session ID even for the same seed. |
| Human turn | Accept selection, preview and one valid White move. Lock synchronously before committing. Clear selection when leaving the turn. |
| Resolving | Store the final engine snapshot first. Present intermediate frames from the prior snapshot and event list. Completion or skip reconciles to the final snapshot, then routes by result and side. No gameplay decisions in animation callbacks. |
| Bot turn | Issue one request for the current Black choice. Accept only a matching, legal response. A forced pass never enters the worker. |
| Paused | Remember the interrupted state. Stop rendering and sound when hidden, invalidate active searches and freeze presentation. On explicit resume reconcile any committed transition and issue fresh work only if Black still owns a choice. |
| Finished | Show the immutable reason and stats. Next actions are copy, same-seed retry, new-seed rematch and Home. No worker reply can reopen the match. |

### Search contract

- Send a serializable snapshot, schedule, difficulty, match ID, unique turn/request ID and budget. Return IDs, candidate move and optional local test diagnostics. Never transfer ownership of live state buffers.
- Check IDs, pending request, phase, side and current legal moves before committing. Ignore stale messages. For current illegal replies, crashes or watchdog expiry, retire that request and choose an immediate winning capture or the first stable legal move. An old timeout cannot trigger a second move.
- Bundle the worker with no late imports and keep its code available offline for replacement. Start it during loading. Bound the ready handshake. On startup error or timeout, retire that worker and enable Play with the legal fallback. Terminate obsolete searches on pause, restart, navigation and context loss. Exercise the built artifact offline with a forced replacement.
- Chill samples from decent moves with occasional weaker picks after checking wins. Normal scores replies. Ruthless uses iterative deepening, alpha-beta pruning, wins and escapes first, and a capped transposition table keyed by placement, terrain/schedule identity, round and side. Store search depth and bound type.
- Score terminal wins and losses first, then king safety, future escape squares, attacks, mobility, useful material and terrain. Discount doomed pieces and value knights over gaps. Evaluate from a fixed side and inspect the actual next player after passes. A pass can give the same side another decision.
- Start at 60 / 250 / 700 ms. Poll deadlines inside search, keep a legal candidate before deeper work and publish only completed iterations. Use seeded sampling and fixed node limits in tests. Keep cosmetic timing outside the worker.

## Presentation and device behavior

### Keep the hit target independent of the model

1. Measure the canvas after dynamic viewport, safe areas and controls. Use a perspective camera for the isolated Home scene and a fixed orthographic camera for gameplay. After inspecting the first screenshots, PR 03 lowered the match camera from 75°/65° to 55° for narrow stages and 50° for wider stages. The movement pass lowers those angles to 50° and 46° so players can see the footwork. This reveals the figures and stone edges while keeping the tile-top hit plane aligned. Keep the board centered. Once an entire outer ring disappears, refit the remaining square and collapse the matching outer tracks in the input grid. Refit on resize and rotation. See the [Skybound captures and render counts](docs/preview/README.md).
2. Map client coordinates through the current canvas rectangle to normalized device coordinates, cast an orthographic ray to the tile-top plane, convert the hit to a file and rank and reject bounds or missing tiles. Ignore faces, helmets, particles and invisible meshes. Cancel a pending pointer on cancellation, layout change, pause or session change.
3. Route tap and keyboard to one selection handler. Use a semantic 8×8 grid with one tab stop, arrow navigation, Enter/Space activation, Escape cancellation and visible focus. Describe square, piece, terrain and risk. Preserve coordinates for holes and mark them unavailable. Announce passes, turns and results through a polite region.
4. Keep marks legible outside the piece base. Pair shape and copy with color. Provide persistent forecast toggle alongside hold, high contrast, motion preference and mute. Guard preference reads and writes, default to playable settings and respect system reduced motion.

### Language selection

- Read `checkfall.language` before rendering. Accept only `id` or `en`. Default to Bahasa Indonesia for missing, invalid or unreadable values, regardless of browser locale. Keep an in-memory choice if saving fails.
- Reuse a two-option radio group styled as a flag toggle beside sound on Home and in Pause. Bundle both flags locally and label the options 🇮🇩 ID and 🇬🇧 EN. Hide decorative flags from assistive technology, name the options “Bahasa Indonesia” and “English”, and show focus and selection independently of color.
- On selection, set the document language, refresh visible text and accessible labels, and retain focus. Preserve the pause state, board, selection, seed, stats and turn IDs. Never restart a worker or resume play on a language change. Both catalogs and flags must work offline.

### Render and recover

- Use seeded basalt variants, vertex gradients, hemisphere fill, warm key, rim highlights and tile-bound contact shadows. Share geometries and materials, instance repeated blocks and details, and pool chips and riders. Use procedural local assets, one renderer and one frame loop. Avoid per-frame allocations, physics engines and full-screen effects.
- Follow [S6 and S7](PRD.md) for silhouette, opening and motion timing. Ease piece transforms between snapshots. Use gravity and varied angular velocities for a single synchronized wave. Reduced motion jumps to equivalent readable cues. Route optional synthesized effects through a single mute control.
- Cap mobile pixel ratio near 1.5. Sample sustained active frame times. Step down resolution, cloud layers, debris and shadow complexity, then recover after a longer stable interval to avoid oscillation. Never reduce semantic overlays or hit targets. Throttle idle frames, suspend hidden work and clamp elapsed time on return.
- Keep match data outside WebGL. On context loss pause, discard stale work, retain the snapshot and show recovery controls in DOM. Rebuild GPU resources and render the same snapshot before resume. If initialization or restoration fails, offer retry and a clear explanation. Dispose unused buffers, listeners, timers and workers.

### Static delivery and trust boundaries

- Serve only local assets. Validate worker messages and stored preferences. Use text nodes for summaries and a user-triggered copy action with selectable text fallback. No secrets, accounts, untrusted markup, telemetry or server requests.
- Vercel Hobby handoff for personal, non-commercial use. App directory is the repository root, preset Vite, install `npm ci`, build `npm run build`, output `dist`. No environment variables, functions, publishing or account connection.

## Verification and evidence

| Layer | Required proof |
| --- | --- |
| Engine | Cover all movement and variant exceptions, capture precedence, single and double falls, pass chains and last wave. Across at least 100 seeds assert exact counts, symmetry, uniqueness, protected starts, transitions, transcript replay and termination by round 24. |
| Bot and session | Run forced wins, escape and doomed capture fixtures. Test startup failure and a silent worker before Play. Inject malformed, duplicate, late and missing replies. Pause or restart during search and collapse. Compare uninterrupted and skipped outcomes, including same-seed retries. |
| Languages | Check catalog parity, Indonesian first paint in an English browser, saved English on reload, invalid settings and blocked storage. Switch both ways offline on Home and in Pause. Verify no extra move, translated lesson, announcements, warnings and copied summary, plus text fit at every viewport. |
| Input and visuals | Inspect opening, warnings, collapse and endgame at 320×568, 390×844, 844×390 and 1440×900. Test e2 versus e1, rotation, touch, keyboard, focus, preferences, lesson and two-second recognition. Record screenshots at actual viewing size. |
| Production | Run `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and `npm run preview`. Check `npm run dev` separately. Confirm hard refresh at `/`, built worker and no backend calls. Disconnect after readiness, play a decisive game, read the result and rematch. |
| Performance | Define readiness as Play enabled with all local dependencies ready. Measure cold transfer through the first playable move and time to input with recorded fast 4G settings. Sample draw calls, triangles and active frame distributions at documented quality levels. Track memory and live resources through ten restarts and context recovery. |
| Handoff | Use the [release checklist](TODO.md#release-evidence). Compare measured results with PRD goals. Separate physical hardware, emulation, human matches and simulations. Record misses, unavailable checks, commands, launch steps and deviations in the README. |

## Estimate by playable outcome

- Planning assumption for one agent working sequentially, roughly one point per working day including review, QA and routine waiting. These are estimates. Revisit after the first complete match and the first phone screenshots.
- PR 02 intentionally uses a baseline opponent and simple original pieces. Later PRs introduce finished features only when their controls work. PR 05 can proceed after 02 while the visual work continues.

| PR / story | Acceptance criteria and review demo | Needs | Points |
| --- | --- | --- | --- |
| [01 · S1](TODO.md#pr-01-resolve-a-full-survival-match-from-a-seed) | 1a–1e · Replay a full legal match and verify the outcome. | — | 3 |
| [02 · S2](TODO.md#pr-02-play-a-complete-match-and-immediately-play-again) | 2a–2d, 5d · Play, switch between Indonesian and English, finish and retry offline. | 01 | 6 |
| [03 · S3](TODO.md#pr-03-read-threats-and-select-the-intended-square) | 3a–3d · Select accurately, inspect hazards and play by keyboard. | 02 | 4 |
| [04 · S4](TODO.md#pr-04-try-the-rook-lesson-and-start-fresh) | 4a–4c, 2a · Learn from both rook positions and start clean. | 03 | 2 |
| [05 · S5](TODO.md#pr-05-pick-chill-normal-or-ruthless) | 5a–5d, 2a · Choose among three tested search policies. | 02 | 3 |
| [06 · S6](TODO.md#pr-06-open-on-a-living-skybound-island) | 6a–6c · See the original Skybound opening and readable armies. | 03 | 5 |
| [07 · S7](TODO.md#pr-07-follow-a-moving-piece-and-a-whole-falling-wave) | 7a–7b, 2a, 3d · Follow a wave with motion, skip and audio controls. | 06 | 3 |
| [08 · S8](TODO.md#pr-08-keep-the-match-playable-under-load-and-recover-graphics) | 8a–8b · Restore the match under graphics loss and pass production acceptance. | 04, 05, 07 | 3 |
| **Total** | About 29 working days |  | **29** |

### Not in the estimate

- Additional worlds, multiplayer, languages beyond Indonesian and English, persistent replays and offline cold starts.
- External device procurement, participant recruitment, extended balance studies or major art redirection.
- Hosting setup, account linking and deployment.
