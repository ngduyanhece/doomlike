import assert from "node:assert/strict";
import test from "node:test";
import { createEntityList, ENTITY_KINDS, renderSprites } from "../src/render/sprites/index.js";

function target(width = 9, height = 9) { return { width, height, data: new Uint8ClampedArray(width * height * 4) }; }
function rays(width, depth = Infinity) { return Array.from({ length: width }, () => ({ hit: Number.isFinite(depth), correctedDistance: depth })); }

test("a sprite behind a wall is occluded while a closer sprite is drawn", () => {
  const pose = { x: 1.5, y: 1.5, angle: 0 };
  const blocked = target();
  renderSprites({ target: blocked, rays: rays(blocked.width, 1), pose, entities: [{ id: "behind", x: 3.5, y: 1.5, kind: ENTITY_KINDS.PICKUP }] });
  assert.equal(blocked.data.some((value) => value !== 0), false);

  const visible = target();
  renderSprites({ target: visible, rays: rays(visible.width, 3), pose, entities: [{ id: "front", x: 2.2, y: 1.5, kind: ENTITY_KINDS.PICKUP }] });
  assert.equal(visible.data.some((value) => value !== 0), true);
});

test("nearer sprites win shared columns regardless of entity input order", () => {
  const frame = target();
  const result = renderSprites({ target: frame, rays: rays(frame.width), pose: { x: 1, y: 1, angle: 0 }, entities: [
    { id: "near", x: 2, y: 1, kind: ENTITY_KINDS.PICKUP },
    { id: "far", x: 3, y: 1, kind: ENTITY_KINDS.DECORATIVE },
  ] });
  assert.equal(result.depthBuffer[Math.floor(frame.width / 2)], 1);
});

test("a pickup marks itself collected when the player overlaps it", () => {
  const entities = createEntityList([{ id: "coin", x: 2.35, y: 2, kind: ENTITY_KINDS.PICKUP }]);
  const collected = entities.collectPickups({ pose: { x: 2, y: 2, angle: 0 }, radius: 0.2 });
  assert.equal(collected[0].id, "coin");
  assert.equal(entities.active.length, 0);
});
