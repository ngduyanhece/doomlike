import assert from "node:assert/strict";
import test from "node:test";
import { createMap } from "../src/world/map/index.js";
import { castRay, renderRaycast } from "../src/render/raycaster/index.js";
import { DEFAULT_TEXTURES, sampleTexture, textureForWall } from "../src/render/textures/index.js";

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
  // At this close fixed pose the wall fills every row. These exact pixels are
  // a compact deterministic golden test for texture-column sampling.
  assert.deepEqual(pixel(0, 0), [45, 25, 24, 255]);
  assert.deepEqual(pixel(6, 5), [45, 25, 24, 255]);
  assert.deepEqual(pixel(11, 9), [108, 41, 36, 255]);
});

test("wall ids select distinct procedural texture materials", () => {
  const brick = textureForWall(DEFAULT_TEXTURES, 1);
  const panel = textureForWall(DEFAULT_TEXTURES, 2);
  assert.notEqual(brick, panel);
  assert.notDeepEqual(sampleTexture(brick, 0.25, 0.25), sampleTexture(panel, 0.25, 0.25));
});
