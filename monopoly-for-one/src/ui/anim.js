import { DENOMS } from '../constants.js';
import { note } from './notes.js';

const SPEED = { normal: 1, fast: 0.4, off: 0 };
let speed = 'normal';
export const setSpeed = (value) => { speed = value in SPEED ? value : 'normal'; };
export const factor = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : SPEED[speed]);
export const wait = (ms) => new Promise((done) => setTimeout(done, ms * factor()));

// Notes fly from one place on the screen to another. Only for show: the money has already moved.
// to: a rectangle, or a function giving the rectangle for each note value
// width: size of a note in px (default 88); keep: no shrinking on arrival; ms: flight time at normal speed
// onLand(d): called once the last note of value d has arrived. Resolves when all have landed.
export function flyNotes(notes, from, to, { width = 88, keep = false, ms: time = 480, onLand = () => {} } = {}) {
  const target = typeof to === 'function' ? to : () => to;
  if (!factor() || !from) return Promise.resolve();
  const flying = DENOMS.flatMap((d) => Array(Math.min(4, notes[d] || 0)).fill(d)).slice(0, 12).filter((d) => target(d));
  const left = {};
  flying.forEach((d) => { left[d] = (left[d] || 0) + 1; });
  return Promise.all(flying.map((d, i) => {
    const el = document.createElement('div');
    el.className = 'flying';
    el.innerHTML = note(d);
    el.style.width = `${width}px`;
    document.body.append(el);
    const at = (r, spread) => `translate(${r.left + r.width / 2 - width / 2 + spread}px, ${r.top + r.height / 2 - (width * 76) / 320}px)`;
    const ms = time * factor();
    return el.animate([
      { transform: `${at(from, (i - flying.length / 2) * 14)} rotate(${(i % 5) * 4 - 8}deg)`, opacity: 1 },
      { transform: `${at(target(d), 0)} rotate(0deg)${keep ? '' : ' scale(.7)'}`, opacity: 0.9 },
    ], { duration: ms, delay: i * (keep ? 90 : 45) * factor(), easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }).finished
      .catch(() => {}).finally(() => { el.remove(); if (--left[d] === 0) onLand(d); });
  }));
}
