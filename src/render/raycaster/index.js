const DEFAULT_FOV = Math.PI / 3;
const DEFAULT_MAX_DISTANCE = 32;

const DEFAULT_PALETTE = {
  ceiling: [28, 34, 48, 255],
  floor: [38, 35, 31, 255],
  walls: {
    1: [190, 73, 62, 255],
    2: [72, 135, 186, 255],
  },
  fallbackWall: [168, 168, 168, 255],
};

/** Cast one grid ray with the DDA algorithm. Coordinates are in map cells. */
export function castRay(map, pose, angle, maxDistance = DEFAULT_MAX_DISTANCE) {
  assertMap(map);
  assertPose(pose);
  if (!Number.isFinite(angle)) throw new TypeError("Ray angle must be finite.");

  const rayX = Math.cos(angle);
  const rayY = Math.sin(angle);
  let mapX = Math.floor(pose.x);
  let mapY = Math.floor(pose.y);
  const deltaX = rayX === 0 ? Infinity : Math.abs(1 / rayX);
  const deltaY = rayY === 0 ? Infinity : Math.abs(1 / rayY);
  const stepX = rayX < 0 ? -1 : 1;
  const stepY = rayY < 0 ? -1 : 1;
  let sideX = rayX < 0 ? (pose.x - mapX) * deltaX : (mapX + 1 - pose.x) * deltaX;
  let sideY = rayY < 0 ? (pose.y - mapY) * deltaY : (mapY + 1 - pose.y) * deltaY;
  let side = "x";

  while (true) {
    if (sideX < sideY) {
      mapX += stepX;
      const distance = sideX;
      sideX += deltaX;
      side = "x";
      if (distance > maxDistance) return miss(angle);
    } else {
      mapY += stepY;
      const distance = sideY;
      sideY += deltaY;
      side = "y";
      if (distance > maxDistance) return miss(angle);
    }

    const wallId = map.getCell(mapX, mapY);
    if (wallId === undefined) return miss(angle);
    if (wallId !== 0) {
      const distance = side === "x"
        ? (mapX - pose.x + (1 - stepX) / 2) / rayX
        : (mapY - pose.y + (1 - stepY) / 2) / rayY;
      return { hit: true, angle, distance: Math.abs(distance), wallId, mapX, mapY, side };
    }
  }
}

/** Cast a ray for each output column. The returned distance is fish-eye corrected. */
export function castRays(map, pose, width, { fov = DEFAULT_FOV, maxDistance = DEFAULT_MAX_DISTANCE } = {}) {
  if (!Number.isInteger(width) || width <= 0) throw new RangeError("Render width must be a positive integer.");
  if (!Number.isFinite(fov) || fov <= 0 || fov >= Math.PI) throw new RangeError("FOV must be between 0 and π.");

  return Array.from({ length: width }, (_, column) => {
    const cameraX = (column + 0.5) / width - 0.5;
    const angle = pose.angle + cameraX * fov;
    const ray = castRay(map, pose, angle, maxDistance);
    return ray.hit ? { ...ray, correctedDistance: ray.distance * Math.cos(angle - pose.angle) } : ray;
  });
}

/**
 * Render a first-person view into an ImageData-compatible buffer. Supplying a
 * target lets callers reuse a canvas ImageData allocation each frame.
 */
export function renderRaycast(map, pose, options = {}) {
  const width = options.width ?? options.target?.width;
  const height = options.height ?? options.target?.height;
  if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) {
    throw new RangeError("Render width and height must be positive integers.");
  }
  const target = options.target ?? { width, height, data: new Uint8ClampedArray(width * height * 4) };
  if (target.width !== width || target.height !== height || !(target.data instanceof Uint8ClampedArray) || target.data.length !== width * height * 4) {
    throw new TypeError("Render target must be ImageData-compatible.");
  }

  const palette = mergePalette(options.palette);
  fillRows(target, 0, Math.ceil(height / 2), palette.ceiling);
  fillRows(target, Math.ceil(height / 2), height, palette.floor);
  const rays = castRays(map, pose, width, options);

  rays.forEach((ray, x) => {
    if (!ray.hit) return;
    const wallHeight = Math.min(height, Math.round(height / Math.max(ray.correctedDistance, 0.0001)));
    const start = Math.max(0, Math.floor((height - wallHeight) / 2));
    const end = Math.min(height, start + wallHeight);
    const base = palette.walls[ray.wallId] ?? palette.fallbackWall;
    // x-facing walls are slightly darker, making corners legible without textures.
    const shade = Math.max(0.16, 1 / (1 + ray.correctedDistance * 0.18)) * (ray.side === "x" ? 0.78 : 1);
    for (let y = start; y < end; y += 1) setPixel(target, x, y, shadeColor(base, shade));
  });

  return { target, rays };
}

export class Raycaster {
  constructor({ width, height, fov = DEFAULT_FOV, maxDistance = DEFAULT_MAX_DISTANCE, palette } = {}) {
    if (!Number.isInteger(width) || !Number.isInteger(height)) throw new TypeError("Raycaster requires integer width and height.");
    this.width = width;
    this.height = height;
    this.options = { fov, maxDistance, palette };
    this.target = { width, height, data: new Uint8ClampedArray(width * height * 4) };
  }

  render(map, pose) {
    return renderRaycast(map, pose, { ...this.options, target: this.target });
  }
}

export function createRaycaster(options) {
  return new Raycaster(options);
}

function miss(angle) { return { hit: false, angle, distance: Infinity, wallId: 0, mapX: null, mapY: null, side: null }; }
function assertMap(map) { if (!map || typeof map.getCell !== "function") throw new TypeError("A map with getCell(x, y) is required."); }
function assertPose(pose) { if (!pose || !Number.isFinite(pose.x) || !Number.isFinite(pose.y) || !Number.isFinite(pose.angle)) throw new TypeError("Pose requires finite x, y, and angle values."); }
function mergePalette(palette = {}) { return { ...DEFAULT_PALETTE, ...palette, walls: { ...DEFAULT_PALETTE.walls, ...palette.walls } }; }
function shadeColor([r, g, b, a], shade) { return [Math.round(r * shade), Math.round(g * shade), Math.round(b * shade), a]; }
function setPixel(target, x, y, color) { target.data.set(color, (y * target.width + x) * 4); }
function fillRows(target, start, end, color) { for (let y = start; y < end; y += 1) for (let x = 0; x < target.width; x += 1) setPixel(target, x, y, color); }

export const DEFAULT_RAYCASTER_OPTIONS = { fov: DEFAULT_FOV, maxDistance: DEFAULT_MAX_DISTANCE, palette: DEFAULT_PALETTE };
