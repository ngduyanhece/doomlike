/**
 * A small immutable grid map used by the renderer.  Zero is open space; a
 * positive value selects a wall colour/material.
 */
export class WorldMap {
  constructor({ width, height, cells, wallIds = [], floorId = 0, ceilingId = 0 }) {
    if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) {
      throw new RangeError("Map width and height must be positive integers.");
    }
    if (!Array.isArray(cells) || cells.length !== height || cells.some((row) => !Array.isArray(row) || row.length !== width)) {
      throw new RangeError("Map cells must match its width and height.");
    }
    if (!cells.flat().every((cell) => Number.isInteger(cell) && cell >= 0)) {
      throw new TypeError("Map cells must be non-negative integers.");
    }

    this.width = width;
    this.height = height;
    this.cells = Object.freeze(cells.map((row) => Object.freeze([...row])));
    this.wallIds = Object.freeze(wallIds.length ? [...wallIds] : [...new Set(cells.flat().filter(Boolean))]);
    this.floorId = floorId;
    this.ceilingId = ceilingId;
    Object.freeze(this);
  }

  inBounds(x, y) {
    return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  getCell(x, y) {
    return this.inBounds(x, y) ? this.cells[y][x] : undefined;
  }

  isWall(x, y) {
    return this.getCell(x, y) !== 0 && this.getCell(x, y) !== undefined;
  }

  isSolid(x, y) {
    return this.isWall(x, y);
  }
}

export function createMap(definition) {
  return new WorldMap(definition);
}

export default WorldMap;
