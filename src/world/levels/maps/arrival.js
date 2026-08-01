export default {
  id: 'arrival', name: 'Arrival Bay', objective: 'Reach the orange lift.',
  player: { x: 1, y: 3 }, exit: { x: 10, y: 3, locked: false },
  rows: [
    '############', '#..........#', '#.####.###.#', '#..........#', '#.###.####.#', '#..........#', '############'
  ],
  enemies: [{ x: 6, y: 3, damage: 1 }], pickups: [{ x: 3, y: 1, type: 'ammo', amount: 4 }]
};
