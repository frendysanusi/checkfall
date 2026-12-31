# Checkfall

**64 tiles. Two kings. One survivor.**

Every three rounds, part of the board falls into the clouds. Watch for cracks, then capture the enemy king or trap it on a falling tile.

![Checkfall’s Skybound island with gold-trimmed chess pieces, a windmill and waterfalls above the clouds](docs/preview/home.png)

[Full board](docs/preview/board-1440.png) · [Final four tiles on mobile](docs/preview/final-320.png)

Play 3D chess in your browser against a bot with three difficulty levels. Once loaded, the game works offline. The game starts in 🇮🇩 Bahasa Indonesia. Switch to 🇬🇧 English from Home or Pause.

## Play locally

Use Node.js 22.12+ and npm in the project folder.

```sh
npm ci
npm run dev
```

Open the local URL printed in your terminal and tap **Gas main** to play. Tap a piece and its destination, or use the arrow keys and Enter. Escape clears your selection. A cracked tile marked **1** falls after Black moves.

[Build, testing and performance notes](docs/verification.md) · [Graphics fallback](docs/preview/flat.png)

[Game rules](PRD.md#s1-trust-the-rules-and-predict-the-island) · [Technical plan](TECHNICAL-PLAN.md) · [Roadmap](TODO.md)
