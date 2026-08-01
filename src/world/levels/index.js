import arrival from './maps/arrival.js';
import reactor from './maps/reactor.js';
import escape from './maps/escape.js';

export const levels = [arrival, reactor, escape];
export const getLevel = (index) => levels[index] ?? null;
