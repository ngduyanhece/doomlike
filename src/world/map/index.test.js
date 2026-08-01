'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { WorldMap, loadMap, validateMap } = require('./index');

const fixture = (name) => path.join(__dirname, '../../../maps', name);

test('loads tiny JSON fixtures with empty space and solid wall IDs', () => {
  const room = loadMap(fixture('tiny-room.json'));
  const corridor = loadMap(fixture('tiny-corridor.json'));

  assert.ok(room instanceof WorldMap);
  assert.equal(room.getCell(1, 1), 0);
  assert.equal(room.isWall(0, 0), true);
  assert.equal(room.isSolid(1, 1), false);
  assert.equal(corridor.getCell(0, 1), 2);
  assert.equal(corridor.floorId, 3);
  assert.equal(corridor.ceilingId, 4);
});

test('rejects dimensions that do not match the cell grid', () => {
  assert.throws(() => validateMap({ width: 2, height: 2, wallIds: [1], floorId: 1, ceilingId: 1, cells: [[1, 1]] }), /exactly 2 rows/);
  assert.throws(() => validateMap({ width: 2, height: 1, wallIds: [1], floorId: 1, ceilingId: 1, cells: [[1]] }), /exactly 2 cells/);
});

test('rejects cells that do not name a declared wall', () => {
  assert.throws(() => validateMap({ width: 1, height: 1, wallIds: [1], floorId: 1, ceilingId: 1, cells: [[9]] }), /unknown wall ID 9/);
});
