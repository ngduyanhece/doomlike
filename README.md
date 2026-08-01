# doomlike

A browser-based, Wolfenstein-style raycasting FPS scaffold. This project contains
only the application shell; rendering, levels, combat, AI, and audio are not yet
implemented.

## Run locally

```bash
npm install
npm run dev
```

Build the production bundle with `npm run build`, and run the smoke test with
`npm test`.

## Module layout

- `src/app/` — browser entry point and application shell
- `src/engine/` — game loop and player systems
- `src/world/` — maps and levels
- `src/render/` — raycaster, textures, and sprites
- `src/gameplay/` — combat and AI
- `src/audio/` — sound effects
- `maps/` — map fixtures
- `assets/` — future art and audio assets
