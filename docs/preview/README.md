# Skybound on screen

[Desktop opening](home.png) · [Phone opening](home-390.png) · [Full board](board-1440.png) · [Landscape warning](warning-844.png) · [After the first ring falls](holes-390.png) · [Final Island](final-320.png)

[First crack](first-crack.png) · [Crown](crown.png) · [Running pawn](stride.png) · [Queen reaction](queen-offer.png) · [Quake](quake.png)

## Initial match rendering cost

The production build starts with all 64 tiles and 32 pieces. With the tip dismissed, Playwright measured these submissions to the visible WebGL framebuffer in Chromium at the default quality setting.

| CSS viewport | Draw calls | Triangles |
| --- | ---: | ---: |
| 390 × 844 | 27 | 76,676 |
| 1440 × 900 | 38 | 88,620 |

The counters include all instances and exclude offscreen passes such as shadow maps. These samples describe the opening match position. Physical device frame rates and user readability studies remain untested.

## Reproduce

Run from the project root with Chromium installed for Playwright.

```sh
npm ci
npx playwright install chromium
npm run build
npm run test:e2e
```

The render tests print the counters. The Skybound tests use a scripted opponent to reach rounds 3, 10 and 22 through legal moves. Inspect the PNGs under `test-results/` at 320 × 568, 390 × 844, 844 × 390 and 1440 × 900. Other browser tests play against the local worker.
