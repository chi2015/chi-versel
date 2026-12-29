// Banknotes are plain objects: { 500: 2, 20: 1 }
import { DENOMS } from './constants.js';

export const usd = (n) => `$${n.toLocaleString('en-US')}`;
export const sum = (notes) => DENOMS.reduce((t, d) => t + d * (notes[d] || 0), 0);
export const count = (notes) => DENOMS.reduce((t, d) => t + (notes[d] || 0), 0);
export const has = (wallet, notes) => DENOMS.every((d) => Number.isInteger(notes[d] || 0) && (notes[d] || 0) >= 0 && (notes[d] || 0) <= (wallet[d] || 0));

// The fewest notes that make up the amount
export function toNotes(amount) {
  const notes = {};
  for (const d of DENOMS) {
    const n = Math.floor(amount / d);
    if (n) notes[d] = n;
    amount -= n * d;
  }
  return notes;
}

export function add(wallet, notes) {
  for (const d of DENOMS) wallet[d] = (wallet[d] || 0) + (notes[d] || 0);
}

export function remove(wallet, notes) {
  if (!has(wallet, notes)) throw new Error('Not enough notes');
  for (const d of DENOMS) wallet[d] -= notes[d] || 0;
}
