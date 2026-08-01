# Signal Run demo

## Controls

- Move with **WASD** or the arrow keys.
- Press **Space** to fire.
- Press **R** to restart after a win or loss.

## Serve the production build

Build the static release with `npm run build`. It writes the deployable site to
`dist/`. Serve that directory with any static file server, for example:

```sh
npx serve dist
```

## Included slice

Signal Run contains three compact sectors in sequence:

1. Arrival Bay
2. Reactor Access
3. Escape Shaft

The final two sectors use a key-and-locked-lift objective. The HUD displays
health, ammunition, sector name, and the current objective.

## Source layout

- `src/app/` starts the browser game and draws the tile viewport.
- `src/engine/loop/` provides the animation-frame loop.
- `src/world/levels/` owns level data, progression, game state, and HUD rendering.
- `src/world/levels/maps/` contains the three level definitions.
- `tests/world/levels/` covers the core level progression rules.
