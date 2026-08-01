const TAU = Math.PI * 2;
const DEFAULT_FOV = Math.PI / 3;

/** Kinds understood by the built-in procedural sprite set. */
export const ENTITY_KINDS = Object.freeze({
  DECORATIVE: "decorative",
  PICKUP: "pickup",
  ENEMY: "enemy",
});

// These small pixel patterns are deliberately original, code-native art. A
// null palette entry is transparent, which makes billboards blend cleanly
// with the raycast scene without needing an image-loading step.
export const DEFAULT_SPRITES = Object.freeze({
  [ENTITY_KINDS.DECORATIVE]: makeSprite([
    "....gg....",
    "...gggg...",
    "..gllllg..",
    ".gllllllg.",
    ".gllggllg.",
    ".gllllllg.",
    "..gggggg..",
    "...g..g...",
  ], { g: [42, 128, 77, 255], l: [108, 190, 91, 255] }),
  [ENTITY_KINDS.PICKUP]: makeSprite([
    "...yy...",
    "..yyyy..",
    ".yywwyy.",
    ".ywwwwy.",
    ".ywwwwy.",
    ".yywwyy.",
    "..yyyy..",
    "...yy...",
  ], { y: [240, 191, 48, 255], w: [255, 244, 191, 255] }),
  [ENTITY_KINDS.ENEMY]: makeSprite([
    "...rr...",
    "..rrrr..",
    ".rkyykr.",
    ".rkkkkr.",
    ".rkkkkr.",
    "..r..r..",
    ".r....r.",
  ], { r: [170, 48, 48, 255], k: [62, 42, 42, 255], y: [255, 218, 89, 255] }),
});

/** A mutable collection of non-blocking world entities. */
export class EntityList {
  constructor(entities = []) {
    if (!Array.isArray(entities)) throw new TypeError("EntityList requires an array of entities.");
    this.entities = [];
    entities.forEach((entity) => this.add(entity));
  }

  add(entity) {
    const value = normaliseEntity(entity, `entity-${this.entities.length}`);
    if (this.entities.some((item) => item.id === value.id)) throw new RangeError(`Entity id '${value.id}' already exists.`);
    this.entities.push(value);
    return value;
  }

  get active() { return this.entities.filter((entity) => !entity.collected && !entity.dead); }

  /**
   * Mark pickups touched by a player as collected.  A Player instance, its
   * pose, or another pose-like object can be supplied; Player.radius is used
   * when present to make overlap agree with the engine's collision body.
   */
  collectPickups(playerOrPose) {
    const pose = poseFor(playerOrPose);
    const playerRadius = Number.isFinite(playerOrPose?.radius) ? playerOrPose.radius : 0;
    const collected = [];
    for (const entity of this.entities) {
      if (entity.collected || entity.kind !== ENTITY_KINDS.PICKUP) continue;
      if (Math.hypot(entity.x - pose.x, entity.y - pose.y) <= entity.radius + playerRadius) {
        entity.collected = true;
        collected.push(entity);
      }
    }
    return collected;
  }

  update(playerOrPose) { return this.collectPickups(playerOrPose); }
}

export function createEntityList(entities) { return new EntityList(entities); }

/**
 * Paint visible billboard entities into a raycaster target. `rays` is the
 * `renderRaycast` result and supplies the wall-depth buffer used for occlusion.
 */
export function renderSprites({ target, rays, pose, entities, fov = DEFAULT_FOV, sprites = DEFAULT_SPRITES } = {}) {
  assertTarget(target);
  assertPose(pose);
  if (!Array.isArray(rays) || rays.length !== target.width) throw new TypeError("Sprite rendering requires one ray per target column.");
  if (!Number.isFinite(fov) || fov <= 0 || fov >= Math.PI) throw new RangeError("FOV must be between 0 and π.");

  const values = entities instanceof EntityList ? entities.active : Array.isArray(entities) ? entities.filter((entity) => !entity.collected) : [];
  const depthBuffer = rays.map((ray) => ray?.hit ? ray.correctedDistance : Infinity);
  const projectionPlane = target.width / (2 * Math.tan(fov / 2));
  const visible = values
    .map((entity) => projectEntity(entity, pose, target, projectionPlane, fov, sprites))
    .filter(Boolean)
    .sort((a, b) => b.depth - a.depth);

  for (const sprite of visible) drawSprite(target, sprite, depthBuffer);
  return { target, depthBuffer, sprites: visible };
}

/** Render a raycast frame and then composite its entities in one call. */
export function renderSpriteScene(rendered, pose, entities, options = {}) {
  if (!rendered?.target || !rendered?.rays) throw new TypeError("rendered must be a renderRaycast result.");
  return renderSprites({ target: rendered.target, rays: rendered.rays, pose, entities, ...options });
}

function normaliseEntity(entity = {}, fallbackId) {
  const { id = fallbackId, x, y, kind = ENTITY_KINDS.DECORATIVE, radius } = entity;
  if (typeof id !== "string" || !id) throw new TypeError("Entity id must be a non-empty string.");
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw new TypeError("Entity position requires finite x and y values.");
  if (!Object.values(ENTITY_KINDS).includes(kind)) throw new RangeError(`Unsupported entity kind '${kind}'.`);
  const defaultRadius = kind === ENTITY_KINDS.PICKUP ? 0.28 : 0.35;
  if (radius !== undefined && (!Number.isFinite(radius) || radius <= 0)) throw new RangeError("Entity radius must be positive.");
  if (kind === ENTITY_KINDS.ENEMY) {
    const maxHp = entity.maxHp ?? entity.hp ?? 100;
    const hp = entity.hp ?? maxHp;
    if (!Number.isFinite(maxHp) || maxHp <= 0 || !Number.isFinite(hp) || hp < 0 || hp > maxHp) throw new RangeError("Enemy hp must be between zero and maxHp.");
    return { id, x, y, kind, radius: radius ?? defaultRadius, hp, maxHp, dead: Boolean(entity.dead) || hp === 0, collected: false };
  }
  return { id, x, y, kind, radius: radius ?? defaultRadius, collected: Boolean(entity.collected), dead: Boolean(entity.dead) };
}

function projectEntity(entity, pose, target, projectionPlane, fov, sprites) {
  const definition = sprites[entity.kind];
  if (!definition) return null;
  const dx = entity.x - pose.x;
  const dy = entity.y - pose.y;
  const distance = Math.hypot(dx, dy);
  const relativeAngle = normaliseSigned(Math.atan2(dy, dx) - pose.angle);
  if (distance === 0 || Math.abs(relativeAngle) > fov / 2 + 0.35) return null;
  const depth = distance * Math.cos(relativeAngle);
  if (depth <= 0) return null;
  const side = distance * Math.sin(relativeAngle);
  const height = Math.max(1, Math.round((target.height / depth) * definition.scale));
  const width = Math.max(1, Math.round(height * (definition.width / definition.height)));
  const centerX = Math.round(target.width / 2 + (side / depth) * projectionPlane);
  const left = centerX - Math.floor(width / 2);
  const top = Math.round((target.height - height) / 2 + height * definition.anchorY);
  if (left >= target.width || left + width <= 0 || top >= target.height || top + height <= 0) return null;
  return { entity, definition, depth, left, top, width, height };
}

function drawSprite(target, sprite, depthBuffer) {
  const { definition, depth, left, top, width, height } = sprite;
  for (let screenX = Math.max(0, left); screenX < Math.min(target.width, left + width); screenX += 1) {
    if (depth >= depthBuffer[screenX]) continue;
    const sourceX = Math.floor(((screenX - left) / width) * definition.width);
    for (let screenY = Math.max(0, top); screenY < Math.min(target.height, top + height); screenY += 1) {
      const sourceY = Math.floor(((screenY - top) / height) * definition.height);
      const color = definition.pixels[sourceY * definition.width + sourceX];
      if (color) target.data.set(color, (screenY * target.width + screenX) * 4);
    }
    depthBuffer[screenX] = depth;
  }
}

function makeSprite(rows, palette, { scale = 0.85, anchorY = 0.5 } = {}) {
  const width = rows[0].length;
  if (!rows.every((row) => row.length === width)) throw new RangeError("Sprite rows must have matching widths.");
  return Object.freeze({ width, height: rows.length, scale, anchorY, pixels: Object.freeze([...rows.join("")].map((key) => palette[key] ?? null)) });
}
function poseFor(playerOrPose) { const pose = playerOrPose?.pose ?? playerOrPose; assertPose(pose); return pose; }
function assertPose(pose) { if (!pose || !Number.isFinite(pose.x) || !Number.isFinite(pose.y) || !Number.isFinite(pose.angle)) throw new TypeError("Pose requires finite x, y, and angle values."); }
function assertTarget(target) { if (!target || !Number.isInteger(target.width) || !Number.isInteger(target.height) || !(target.data instanceof Uint8ClampedArray) || target.data.length !== target.width * target.height * 4) throw new TypeError("Render target must be ImageData-compatible."); }
function normaliseSigned(angle) { return ((angle + Math.PI) % TAU + TAU) % TAU - Math.PI; }
