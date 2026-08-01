'use strict';

/** A small, immutable-size grid map. Truthy cells are solid. */
class GridMap {
  constructor(width, height, cells = []) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
      throw new TypeError('GridMap width and height must be positive integers');
    }
    this.width = width;
    this.height = height;
    this.cells = Array.from({ length: height }, (_, y) =>
      Array.from({ length: width }, (_, x) => Boolean(cells[y] && cells[y][x]))
    );
  }

  static fromRows(rows, solid = '#') {
    if (!Array.isArray(rows) || rows.length === 0 || !rows.every((row) => typeof row === 'string')) {
      throw new TypeError('GridMap.fromRows expects non-empty string rows');
    }
    const width = rows[0].length;
    if (width === 0 || rows.some((row) => row.length !== width)) {
      throw new TypeError('GridMap rows must have the same non-zero width');
    }
    return new GridMap(width, rows.length, rows.map((row) => [...row].map((cell) => cell === solid)));
  }

  inBounds(x, y) {
    return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  // Out-of-bounds is deliberately solid so movers and sight rays cannot leave the map.
  isSolid(x, y) {
    return !this.inBounds(x, y) || this.cells[y][x];
  }

  setSolid(x, y, value = true) {
    if (!this.inBounds(x, y)) throw new RangeError('Cell is outside the map');
    this.cells[y][x] = Boolean(value);
  }
}

module.exports = { GridMap };
