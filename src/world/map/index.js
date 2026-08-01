'use strict';

const fs = require('node:fs');
const path = require('node:path');

/**
 * Validates a serialisable grid-map definition and returns a defensive copy.
 * A cell value of 0 is empty; every other value must be declared in wallIds.
 */
function validateMap(definition) {
  if (!isPlainObject(definition)) throw new TypeError('Map must be an object.');

  const { width, height, cells, wallIds, floorId, ceilingId } = definition;
  if (!isPositiveInteger(width) || !isPositiveInteger(height)) {
    throw new RangeError('Map width and height must be positive integers.');
  }
  if (!Array.isArray(wallIds) || wallIds.length === 0 || !wallIds.every(isPositiveInteger)) {
    throw new TypeError('Map wallIds must be a non-empty array of positive integer IDs.');
  }
  if (new Set(wallIds).size !== wallIds.length) throw new RangeError('Map wallIds must not contain duplicates.');
  if (!isPositiveInteger(floorId) || !isPositiveInteger(ceilingId)) {
    throw new TypeError('Map floorId and ceilingId must be positive integer IDs.');
  }
  if (!Array.isArray(cells) || cells.length !== height) {
    throw new RangeError(`Map cells must contain exactly ${height} rows.`);
  }

  const knownWalls = new Set(wallIds);
  const copiedCells = cells.map((row, y) => {
    if (!Array.isArray(row) || row.length !== width) {
      throw new RangeError(`Map row ${y} must contain exactly ${width} cells.`);
    }
    return row.map((cell, x) => {
      if (!Number.isInteger(cell) || cell < 0) {
        throw new TypeError(`Map cell at (${x}, ${y}) must be a non-negative integer.`);
      }
      if (cell !== 0 && !knownWalls.has(cell)) {
        throw new RangeError(`Map cell at (${x}, ${y}) uses unknown wall ID ${cell}.`);
      }
      return cell;
    });
  });

  return { width, height, cells: copiedCells, wallIds: [...wallIds], floorId, ceilingId };
}

class WorldMap {
  constructor(definition) {
    Object.assign(this, validateMap(definition));
    this.cells = this.cells.map((row) => Object.freeze(row));
    this.wallIds = Object.freeze(this.wallIds);
    Object.freeze(this.cells);
    Object.freeze(this);
  }

  inBounds(x, y) { return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < this.width && y < this.height; }
  getCell(x, y) { return this.inBounds(x, y) ? this.cells[y][x] : undefined; }
  isWall(x, y) { return this.wallIds.includes(this.getCell(x, y)); }
  isSolid(x, y) { return this.isWall(x, y); }
}

function createMap(definition) { return new WorldMap(definition); }

/** Loads a map definition object, JSON text, or a path to a JSON fixture. */
function loadMap(source) {
  if (isPlainObject(source)) return createMap(source);
  if (typeof source !== 'string') throw new TypeError('Map source must be an object, JSON string, or JSON file path.');

  let text = source;
  if (fs.existsSync(source)) text = fs.readFileSync(source, 'utf8');
  try {
    return createMap(JSON.parse(text));
  } catch (error) {
    if (error instanceof SyntaxError) throw new SyntaxError(`Unable to parse map JSON${fs.existsSync(source) ? ` at ${path.resolve(source)}` : ''}: ${error.message}`);
    throw error;
  }
}

function isPositiveInteger(value) { return Number.isInteger(value) && value > 0; }
function isPlainObject(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }

module.exports = WorldMap;
module.exports.WorldMap = WorldMap;
module.exports.Map = WorldMap;
module.exports.createMap = createMap;
module.exports.loadMap = loadMap;
module.exports.validateMap = validateMap;
