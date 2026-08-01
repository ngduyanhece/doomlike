import assert from "node:assert/strict";
import test from "node:test";
import { createMap } from "../src/world/map/index.js";
import { castRay, renderRaycast } from "../src/render/raycaster/index.js";

const fixtureMap = createMap({
  width: 7,
  height: 7,
  wallIds: [1, 2],
  cells: [
    [1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 2, 1],
    [1, 0, 1, 0, 0, 0, 1],
    [1, 0, 1, 0, 1, 0, 1],
    [1, 0, 0, 0, 1, 0, 1],
    [1, 2, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1],
  ],
});

test("DDA ray reports its first wall hit", () => {
  const hit = castRay(fixtureMap, { x: 3.5, y: 3.5, angle: 0 }, 0);
  assert.deepEqual(hit, { hit: true, angle: 0, distance: 0.5, wallId: 1, mapX: 4, mapY: 3, side: "x" });
});

test("fixed map and pose produce stable column pixels", () => {
  const { target, rays } = renderRaycast(fixtureMap, { x: 3.5, y: 3.5, angle: Math.PI }, { width: 12, height: 10, fov: Math.PI / 3 });
  const pixel = (x, y) => Array.from(target.data.slice((y * target.width + x) * 4, (y * target.width + x + 1) * 4));
  assert.deepEqual(rays.map((ray) => [ray.wallId, Number(ray.correctedDistance.toFixed(3)), ray.side]), [
    [1, 0.5, "x"], [1, 0.5, "x"], [1, 0.5, "x"], [1, 0.5, "x"], [1, 0.5, "x"], [1, 0.5, "x"],
    [1, 0.5, "x"], [1, 0.5, "x"], [1, 0.5, "x"], [1, 0.5, "x"], [1, 0.5, "x"], [1, 0.5, "x"],
  ]);
  // At this close fixed pose the wall fills every row; its exact shaded RGBA
  // value makes this a compact golden test for the rendering path.
  assert.deepEqual(pixel(0, 0), [136, 52, 44, 255]);
  assert.deepEqual(pixel(6, 5), [136, 52, 44, 255]);
  assert.deepEqual(pixel(11, 9), [136, 52, 44, 255]);
});
