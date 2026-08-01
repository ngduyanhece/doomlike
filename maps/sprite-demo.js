import { createEntityList, ENTITY_KINDS } from "../src/render/sprites/index.js";
import { createMap } from "../src/world/map/index.js";

export const spriteDemoMap = createMap({
  width: 8,
  height: 7,
  cells: [
    [1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 2, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 2, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 1],
  ],
});

export const spriteDemoEntities = createEntityList([
  { id: "fern", kind: ENTITY_KINDS.DECORATIVE, x: 3.5, y: 2.5 },
  { id: "medallion", kind: ENTITY_KINDS.PICKUP, x: 5.4, y: 4.5 },
  { id: "corner-fern", kind: ENTITY_KINDS.DECORATIVE, x: 2.2, y: 5.1 },
]);
