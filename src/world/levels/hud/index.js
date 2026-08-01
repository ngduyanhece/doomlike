import { objectiveText } from '../game.js';

export function renderHud(game, element) {
  element.textContent = `HP ${game.hp}   AMMO ${game.ammo}\n${game.level.name}\n${objectiveText(game)}`;
}

export function renderOverlay(game, element) {
  const message = game.status === 'won' ? 'MISSION COMPLETE\nPress R to run again' : game.status === 'lost' ? 'SIGNAL LOST\nPress R to retry' : '';
  element.textContent = message; element.classList.toggle('hidden', !message);
}
