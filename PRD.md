# Checkfall · Product requirements

**64 tiles. Two kings. One survivor.** Checkfall is a mobile-first, single-player 3D browser game. Every three rounds, part of the board falls away. Both players can see it coming. Cutting off the other king’s escape can be worth more than taking a queen.

[Technical plan](TECHNICAL-PLAN.md) · [Delivery checklist](TODO.md)

## Who it serves

| Player | What success looks like |
| --- | --- |
| A newcomer on a phone | Open the link, recognize a crumbling island, press Play and make a move in two taps. No signup, mandatory lesson or countdown. |
| A chess player | Read the next wave, weigh material against safe routes, and win by capture or collapse. |
| A returning player | Skip the opening flourish, choose an opponent, retry a known island or get a new one immediately. |

**Release test.** On a phone-sized production build, play a decisive match against a bot, explain the result from the screen and immediately start another match. After initial loading, the whole sequence must also work disconnected.

## V1 boundaries

- One original environment (Skybound), one survival ruleset, White human versus a local Black bot, three difficulties, optional lesson, pause, results and replay. Use short, playful copy in **Bahasa Indonesia by default**, with English available at any time from Home or Pause. English feature names in this document refer to both versions.
- One static page. All game assets and logic ship locally. No backend, remote dependencies at runtime, accounts, credentials, matchmaking, multiplayer UI, analytics or hosted AI. No requirement to cold-load offline.
- No move clock, extra worlds, paid services or external art tools needed to build. Browser accessibility is the only reference to Magical Chess. All assets, motion, screens and camera work must be original.
- When tradeoffs arise, protect accurate input, legible danger, fluid play and a complete match before adding decoration.

## Acceptance criteria by player story

### S1. Trust the rules and predict the island

- **1a · Start and movement.** Start with 64 intact squares, the standard 32 pieces, White on ranks 1–2 moving toward rank 8, and White to act in round 1. Use a1–h8. Standard captures and movement apply with these exceptions. Holes block landing and sliding rays. Sliders stop at the first occupant. Knights jump gaps and pieces. Pawns need clear, intact forward squares for a single or starting double step, capture diagonally and auto-promote to queen on the original last rank.
- **1b · King safety.** An attack is a warning. Kings may stand adjacent or enter danger, and any piece may ignore a threat to its king. No checkmate, castling, en passant or repetition draw. Capturing either king ends play immediately, even on a tile about to fall.
- **1c · Round order.** White acts, then Black. A side with no legal move automatically passes with a reason. After Black moves or passes, all due tiles and occupants fall together. One fallen king loses, two draw. Only a surviving match advances. Continue through double passes without waiting for input, never beyond round 24.
- **1d · Fair island.** Display a shareable 32-bit seed. Fix every fall round before the first move. Clear concentric rings from outside in. Shuffle whole 180° pairs within rings, favor side edges away from the armies in wave one, and reserve both e1/d8 and e8/d1 for round 9. Same seed and moves reproduce the same match under the same rules.
- **1e · Finale.** When four tiles remain in a live match, announce **Final Island** and count down the remaining rounds. If both kings last to the final wave, explain the simultaneous fall and draw.

| End of round | Ring size before its first wave | Tiles lost | Tiles left |
| ---: | ---: | ---: | ---: |
| 3 | 28 | 8 | 56 |
| 6 | 28 | 8 | 48 |
| 9 | 28 | 12 | 36 |
| 12 | 20 | 10 | 26 |
| 15 | 20 | 10 | 16 |
| 18 | 12 | 6 | 10 |
| 21 | 12 | 6 | 4 |
| 24 | 4 | 4 | 0 |

### S2. Finish a match and choose what happens next

- **2a · Enter.** Home shows Play, difficulty with Normal preselected, How to Play and sound. Play works the moment the game is ready. Start a fresh full board with no modal. Pause manually or on a hidden tab. Returning cannot grant an extra bot move.
- **2b · Understand the ending.** Show the winner or draw, exact cause, relevant square(s) and round, surviving tile count, captures and own pieces lost to the void. Example copy is “Your king fell on e1 after round 9.” Show at most one earned title, only if the recorded play supports it.
- **2c · Play again.** Rematch creates a different seed. Retry island restores the same starting island. Both reset pieces, round and stats. Home exits cleanly. A copyable plain-text summary includes the seed and outcome. A loaded match and another game require no network.
- **2d · Choose a language.** On first visit, show Bahasa Indonesia regardless of browser language. Place a two-option flag toggle **🇮🇩 ID / 🇬🇧 EN** beside sound on Home and in Pause. Mark the active choice visibly and give each option its full accessible name. Switching works offline, updates text immediately and keeps the current match paused until the player resumes. Remember the choice on this device without an account. If storage is unavailable, keep it for the session.

| Where | 🇮🇩 Bahasa Indonesia (default) | 🇬🇧 English |
| --- | --- | --- |
| Home | Main · Cara Main | Play · How to Play |
| First move | Ketuk bidak. Pilih petak yang menyala. Jauhkan rajamu dari petak retak. | Tap a piece. Pick a glowing tile. Keep your king off cracks. |
| Critical tile | Runtuh setelah giliran Hitam | Falls after Black moves |
| Finale | Pulau Terakhir | Final Island |
| Result | Rajamu jatuh di e1 setelah ronde 9. | Your king fell on e1 after round 9. |

Use the chosen language throughout, including the lesson, controls, warnings, accessibility announcements, errors and copied results. Keep names like Checkfall and Skybound, square coordinates and the numeric seed unchanged.

### S3. Make an informed move on any supported layout

- **3a · Read the board.** Show opponent, round, tile count and pause above play, with turn and next collapse countdown below or alongside. Forecast the upcoming wave identically for both sides. Offer hold and toggle access to every surviving tile’s fall round. Keep warnings visible under pieces.
- **3b · Choose deliberately.** Show selected piece name, movement hint, legal dots, capture rings, striped danger and an optional threat view. Distinguish attack from collapse. Warn clearly when the king is attacked or on critical ground. Explain blocked pieces. Show the last bot move’s origin and destination. Avoid a wall of attack lines or routine confirmations.
- **3c · Act accurately.** Tap a friendly piece then a destination. Another friendly piece switches selection. Re-selecting or tapping the background cancels. No drag, hover or timing required. Cancel interrupted gestures and ignore duplicate or out-of-turn moves. Tapping the e2 pawn’s base never selects the e1 king.
- **3d · Fit and access.** Keep White nearest, the board centered and still during decisions, and the tallest piece in frame. Use nearly the full width at 320 px, side controls in short landscape, safe areas and 44 CSS px controls where possible. Support rotation, visible keyboard focus, arrows, Enter/Space, Escape, meaningful square descriptions and polite turn/result announcements. Provide high contrast, mute and reduced motion. Preserve preferences locally when available and remain playable if storage fails.

| A tile due after round 6 | What the player sees |
| --- | --- |
| Round 4 | Subtle dotted outline |
| Round 5 | Amber cracks and a two-round marker |
| Round 6, both turns | Red fissures, one-round marker and “Falls after Black moves” |
| Round 7 | Open sky. A Black piece that landed there on move six fell unless it captured the king and ended play first. |

### S4. Learn why escape routes matter

- **4a · First play.** Show a dismissible strip on the first match. “Tap a piece. Pick a glowing tile. Keep your king off cracks.” Let the player move immediately.
- **4b · Try and retry.** In an optional interactive round 9 position, put White’s king on critical e1, Black’s rook on b2 and Black’s king on f6. Keep b2–f2 intact. Guide e1→e2, let the rook capture the king, explain the open line and offer retry.
- **4c · Discover the blocker.** Repeat with a White blocker on c2. Show why the rook cannot capture through it and why e2 survives that wave. Leaving or finishing the lesson always permits a clean standard match. Lesson moves never affect match stats.

### S5. Choose a distinct opponent

| Criterion | Observable play | Initial search budget |
| --- | --- | ---: |
| **5a · Chill** | Takes an immediate win, otherwise samples reasonable moves and sometimes makes mistakes. | 60 ms |
| **5b · Normal** | Looks at replies, protects the king and escape routes, and values useful material. | 250 ms |
| **5c · Ruthless** | Searches progressively deeper for tactical wins while accounting for the exact collapse schedule. | 700 ms |

- **5d · Reliable turns.** Search stays off the UI thread. A failed search still yields a legal turn. A late reply after pause, restart or navigation cannot change the game. Search budgets exclude cosmetic delays.

### S6. Recognize Skybound at a glance

- **6a · Opening.** A three-quarter view shows a separate demo position. A cracked corner sheds pebbles, a pawn looks down and falls with its tile, its helmet hangs briefly, and the custom CHECKFALL wordmark bounces in with a chipped tile under the final L. Keep the island visible, type compact and buttons tactile. Skip the flourish on repeat visits and reduced motion. Play restores all 64 tiles and the gameplay camera immediately or with a short ease.
- **6b · Island.** Sunlit honey limestone and jade turf alternate on flush beveled blocks. Broken basalt below gives way to blue depth and parallax. Frame the board with a turquoise-to-apricot sky, cream clouds, distant ruins, a red windmill, two misty waterfalls and an occasional bird. Keep text backgrounds quiet and shadows on surviving squares.
- **6c · Armies.** Ivory/blue and plum/vermilion teams have distinct base markings, expressive eyes and readable silhouettes around 70% of tile width. Look for three-point crown, star diadem, swept mane, split hood, square battlements and round helmets. At actual phone size, a newcomer should identify both kings, the next wave and the active side within two seconds.

### S7. Feel each move without losing control

- **7a · Motion.** Give characters time to leave their bases, run and land. A one-square move takes about 660 ms, with longer strides up to 1.39 seconds on a long capture. Knights vault, rooks lean and threatened kings recoil. Reduced motion shows the resulting position immediately. Keep idles staggered. A whole wave trembles, chips and drops in under one second. Pieces ride the blocks briefly before tumbling free. Only a decisive king fall may have a longer, skippable camera beat.
- **7b · Equivalent feedback.** Short original synthesized selection, landing, stone and debris sounds start after a gesture. Mute or audio failure leaves every important cue visible. Skipping motion, pausing and switching tabs converge to the same game state and result.

### S8. Play reliably on a phone

- **8a · Resilience.** Reduce decorative cost first on slower devices. Preserve labels, tap accuracy and feedback. Suspend hidden work. Recover from rendering loss with the same match intact and useful recovery controls.
- **8b · Release.** A clean static production build serves the game and worker from the same origin at the root page. Hard refresh online works. Verify the release test, accessibility and offline replay in both languages. Provide reproducible setup, measurement notes and Vercel Hobby settings without publishing or connecting accounts.

## How success will be measured

| Goal | Evidence to collect |
| --- | --- |
| Playable within 3 s on fast 4G, ≤3 MB compressed through first playable move | Document profile, cold transfers including assets and worker, and time to usable input. |
| Normal view ≤100 draw calls, ≤100k visible triangles | Record production renderer counters with scene and quality level. |
| Active frames around 16.7 ms on modern phones and 33.3 ms on budget phones | Report device, frame samples and slow frames separately from emulation. |
| Familiar matches roughly 3–5 minutes | Record actual durations, endings and draw frequency in playtests. Tune only with evidence. |

These are targets. Record misses and unavailable checks explicitly. Use local QA notes and voluntary playtests without in-game tracking. See [release evidence](TODO.md#release-evidence) for the required viewport and verification matrix.
