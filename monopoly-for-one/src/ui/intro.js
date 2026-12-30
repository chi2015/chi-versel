// The start of a new game: a reel of all properties runs and stops once on each property the bank gives you.
// Only for show: the properties are already yours.
import { BOARD, GROUPS } from '../board.js';
import { usd } from '../money.js';
import { iconOf } from './board.js';
import { factor, wait } from './anim.js';

const PRICED = BOARD.flatMap((x, i) => (x.price ? [i] : []));
const LAPS = 12; // enough tiles for five stops of one to two laps each
const tile = (pos, i) => `<div class="reel-tile" data-i="${i}" style="--c:${GROUPS[BOARD[pos].group].color}"><span class="reel-band">${BOARD[pos].type === 'street' ? '' : iconOf(BOARD[pos])}</span>
  <b>${BOARD[pos].name}</b><span>${usd(BOARD[pos].price)}</span></div>`;
const chip = (pos) => `<span class="got-chip"><span class="dot" style="--c:${GROUPS[BOARD[pos].group].color}"></span>${BOARD[pos].name}</span>`;

export function propertyReel(root, given) {
  root.innerHTML = `<section class="sheet reel-sheet" role="dialog" aria-modal="true" aria-labelledby="reel-title" tabindex="-1">
    <h2 id="reel-title">The bank gives you ${given.length} properties</h2>
    <div class="reel" aria-hidden="true"><div class="reel-strip">${Array.from({ length: LAPS }, () => PRICED).flat().map(tile).join('')}</div><i class="reel-mark"></i></div>
    <p class="got" aria-live="polite"></p>
    <div class="actions"><button class="btn" data-reel="skip">Skip</button></div></section>`;
  const sheet = root.querySelector('.sheet');
  const reel = root.querySelector('.reel');
  const strip = root.querySelector('.reel-strip');
  const tiles = strip.children;
  const got = root.querySelector('.got');
  const actions = root.querySelector('.actions');
  sheet.focus({ preventScroll: true });

  let skipped = false;
  let running = null;
  const offset = (i) => reel.clientWidth / 2 - (tiles[i].offsetLeft + tiles[i].offsetWidth / 2);

  return new Promise((done) => {
    root.onclick = (e) => {
      const what = e.target.closest('[data-reel]')?.dataset.reel;
      if (what === 'skip') { skipped = true; running?.finish(); }
      if (what === 'close') { root.onclick = null; done(); }
    };
    (async () => {
      let at = 0;
      strip.style.transform = `translateX(${offset(0)}px)`;
      for (const [k, pos] of given.entries()) {
        // at least one full lap, then on to the next tile of that property
        const base = at + PRICED.length;
        const stop = base + ((PRICED.indexOf(pos) - (base % PRICED.length) + PRICED.length) % PRICED.length);
        if (!skipped) {
          running = strip.animate([{ transform: `translateX(${offset(at)}px)` }, { transform: `translateX(${offset(stop)}px)` }],
            { duration: (k ? 1300 : 1900) * factor(), easing: 'cubic-bezier(.15,.65,.25,1)', fill: 'forwards' });
          await running.finished.catch(() => {});
        }
        strip.getAnimations().forEach((a) => { a.commitStyles?.(); a.cancel(); });
        strip.style.transform = `translateX(${offset(stop)}px)`;
        tiles[at]?.classList.remove('hit');
        tiles[stop].classList.add('hit');
        at = stop;
        got.insertAdjacentHTML('beforeend', chip(pos));
        if (!skipped) await wait(500);
      }
      root.querySelector('#reel-title').textContent = `Your ${given.length} properties`;
      actions.innerHTML = '<button class="btn primary" data-reel="close">Start playing</button>';
      actions.firstChild.focus({ preventScroll: true });
    })();
  });
}
