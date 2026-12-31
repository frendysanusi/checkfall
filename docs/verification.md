# Running Checkfall

Use Node 22.12+ and npm. A clean checkout needs `npm ci`. For development run `npm run dev`. For a production check run the following, leaving port 4173 free for Playwright.

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

Vercel Hobby can serve the root project with Vite, `npm ci`, `npm run build` and output directory `dist`. No environment variables, server functions or additional routes are required. The worker is bundled inline. Reloading requires a connection. After loading, play and retries work offline.

All models and scenery are generated locally with Three.js and original SVGs. Effects use Web Audio after input. WebGL loss pauses the turn and offers an accessible 2D board until graphics return. Use Retry 3D to request a fresh renderer. The three worker search targets in [search.ts](../src/bot/search.ts) are 60, 250 and 700 ms. The last complete search depth wins when time expires.

## Milestone 8 measurements

The clean installation, development smoke test, typecheck, 43 unit tests and production build passed on Node 26.7.0 and npm 11.19.0. Vite warns about a 643 kB minified JavaScript chunk. The worker and game are kept together to allow offline restarts.

One production Chromium run at 390 × 844 with touch emulation, disabled cache, 40 ms latency, 4 Mbps down and 1 Mbps up gave the following results. Run [the budget test](../e2e/budget.spec.ts) to repeat it.

- The page loaded in 1.12 s. The first legal destination appeared within 2.16 s including automation time. The network reported 174,972 transferred bytes through selection. HTTP requests stayed on the preview origin.
- Seven consecutive frame intervals during the first move were 33, 33, 17, 33, 17, 33 and 17 ms. Several exceeded the 16.7 ms goal. This is a short sample on an emulated viewport.
- After a bot reply and ten offline retries, tracked WebGL buffers stayed at 245. Live workers went from one to zero while waiting for the next move. The JavaScript heap after forced collection rose from 5,051 to 5,266 KiB. These counts do not measure total GPU memory or rule out leaks.
- [Opening board measurements](preview/README.md) describe the original visible pass. Geometry counts can vary slightly with the seed.
- Startup without WebGL, restoration during an offline move and a retry after a failed context creation were exercised in Chromium.

Physical phones, human match duration, draw rate and two-second recognition trials remain unmeasured. The automated checks exercise specific game lines and emulated layouts. They do not establish those human outcomes.

On island 42 the automated White king walk ended with a capture on b6 in round six in both languages. Both rematches opened offline. The simultaneous fall is covered separately by engine tests.

## Perspective camera and character animation

The final camera angles are 43° above the board on stages narrower than 600 CSS pixels and 38° on wider stages. The nearest row is wider than the farthest row. The touch plane, visual markers and keyboard grid use the same projection. The projection test compares the center of every surviving cell against Three.js across all four ring sizes.

An isolated Chromium run of the budget test with the same network profile reached the first legal target at 2.64 s with 179,526 bytes transferred. The first interval on e2–e4 was 117 ms and the remaining 24 intervals were 17–33 ms. This misses the smooth-frame goal at takeoff. Ten retries held at 317 tracked buffers and at most one worker. The collected heap went from 5,443 to 5,599 KiB.

Running multiple software-rendered browsers and recording the game at the same time pushed the first target to 5.79 s and the first interval to 283 ms. Run the budget test alone when comparing builds. Neither run measures a physical phone.
