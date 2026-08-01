export default {
  id: 'escape', name: 'Escape Shaft', objective: 'Recover the launch key and escape.',
  player: { x: 1, y: 5 }, exit: { x: 10, y: 1, locked: true },
  rows: [
    '############', '#.....#....#', '#.###.#.##.#', '#.#...#....#', '#.#.######.#', '#..........#', '############'
  ],
  enemies: [{ x: 3, y: 5, damage: 1 }, { x: 8, y: 5, damage: 1 }, { x: 8, y: 3, damage: 2 }],
  pickups: [{ x: 8, y: 1, type: 'key' }, { x: 5, y: 5, type: 'ammo', amount: 2 }]
};
