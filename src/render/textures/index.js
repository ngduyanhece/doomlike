const OPAQUE = 255;

/**
 * A small, immutable RGBA texture.  Keeping these textures in JavaScript makes
 * the renderer self-contained and ensures the art is original rather than
 * depending on game data files.
 */
export function createTexture(width, height, paint) {
  if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) {
    throw new RangeError("Texture dimensions must be positive integers.");
  }
  if (typeof paint !== "function") throw new TypeError("Texture paint must be a function.");

  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const color = paint(x, y);
      if (!Array.isArray(color) || color.length < 3) throw new TypeError("Texture paint must return an RGB or RGBA array.");
      const offset = (y * width + x) * 4;
      data[offset] = color[0];
      data[offset + 1] = color[1];
      data[offset + 2] = color[2];
      data[offset + 3] = color[3] ?? OPAQUE;
    }
  }
  return Object.freeze({ width, height, data });
}

/** Sample a repeating texture with normalized coordinates. */
export function sampleTexture(texture, u, v) {
  assertTexture(texture);
  const x = wrapCoordinate(u, texture.width);
  const y = wrapCoordinate(v, texture.height);
  const offset = (y * texture.width + x) * 4;
  return [texture.data[offset], texture.data[offset + 1], texture.data[offset + 2], texture.data[offset + 3]];
}

/** Default original materials indexed by map wall id. */
export function createDefaultTextureSet() {
  const brick = createTexture(16, 16, (x, y) => {
    const mortar = y % 8 === 0 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0;
    const highlight = (x * 3 + y * 5) % 11 === 0;
    return mortar ? [63, 35, 34] : highlight ? [190, 79, 65] : [151, 57, 51];
  });
  const panels = createTexture(16, 16, (x, y) => {
    const seam = x % 8 === 0 || y % 8 === 0;
    const rivet = (x % 8 === 2 || x % 8 === 6) && (y % 8 === 2 || y % 8 === 6);
    return rivet ? [181, 214, 218] : seam ? [39, 76, 96] : [73, 137, 165];
  });
  const stone = createTexture(16, 16, (x, y) => {
    const joint = y % 5 === 0 || (x + Math.floor(y / 5) * 3) % 9 === 0;
    return joint ? [57, 57, 61] : (x + y) % 7 === 0 ? [152, 151, 145] : [122, 121, 116];
  });
  return Object.freeze({ walls: Object.freeze({ 1: brick, 2: panels }), fallbackWall: stone });
}

export const DEFAULT_TEXTURES = createDefaultTextureSet();

export function textureForWall(textures, wallId) {
  const set = textures ?? DEFAULT_TEXTURES;
  const texture = set.walls?.[wallId] ?? set.fallbackWall;
  assertTexture(texture);
  return texture;
}

function wrapCoordinate(value, size) {
  if (!Number.isFinite(value)) throw new TypeError("Texture coordinates must be finite.");
  return Math.floor((((value % 1) + 1) % 1) * size) % size;
}

function assertTexture(texture) {
  if (!texture || !Number.isInteger(texture.width) || !Number.isInteger(texture.height)
    || !(texture.data instanceof Uint8ClampedArray) || texture.data.length !== texture.width * texture.height * 4) {
    throw new TypeError("A texture must have width, height, and RGBA Uint8ClampedArray data.");
  }
}
