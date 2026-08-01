# Signal Run

A compact, playable FPS-style level slice: make your way through Arrival Bay,
Reactor Access, and the Escape Shaft. Each sector is tougher than the last;
find a key to unlock the lifts in the final two.

## Play

Open `index.html` in a modern browser (or serve this directory with any static
file server). Use **WASD** or the arrow keys to move, **Space** to fire, and
**R** to restart after a win or loss. The HUD shows HP, ammo, and the active
objective. Red blocks are hostile; orange blocks are exits; gold blocks are
keys.

Level content lives in `src/world/levels/maps/`; the small DOM HUD lives in
`src/world/levels/hud/`. Run the smoke tests with `npm test`.
