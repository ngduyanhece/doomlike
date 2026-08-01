export default {
  id: 'reactor', name: 'Reactor Access', objective: 'Find the reactor key, then use the lift.',
  player: { x: 1, y: 1 }, exit: { x: 10, y: 5, locked: true },
  rows: [
    '############', '#....#.....#', '###..#.###.#', '#..........#', '#.######.#.#', '#..........#', '############'
  ],
  enemies: [{ x: 4, y: 1, damage: 1 }, { x: 8, y: 5, damage: 1 }],
  pickups: [{ x: 8, y: 1, type: 'key' }, { x: 2, y: 5, type: 'ammo', amount: 3 }]
};
