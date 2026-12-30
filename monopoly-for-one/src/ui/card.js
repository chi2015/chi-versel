// The debit card of the invented Bank of Saltmarrow
import { usd } from '../money.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The looks the player can choose from when opening the account. low is the bottom wave, under the dark name line.
export const DESIGNS = {
  harbour: { name: 'Harbour', bg: '#0f3d4c', mid: '#17606f', low: '#ff6b4a', sun: '#ffd23f' },
  sunset: { name: 'Sunset', bg: '#5b2a6e', mid: '#a3416b', low: '#ffb347', sun: '#ffe28a' },
  forest: { name: 'Forest', bg: '#1d4a2f', mid: '#2f7a4a', low: '#c8e6a0', sun: '#f5cf1d' },
  midnight: { name: 'Midnight', bg: '#15172b', mid: '#2b2f55', low: '#8fd0ea', sun: '#ffffff' },
  gold: { name: 'Gold', bg: '#6b4e12', mid: '#9c7419', low: '#f3cf6b', sun: '#fff3c4' },
};
const NO_NUMBER = '0000 0000 0000 0000';

export const bankLogo = `<svg class="bank-logo" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#ffd23f"/><path d="M4 24q5-6 10 0t10 0 10 0l3 0a18 18 0 0 1-34 0z" fill="#0f3d4c"/><path d="M20 6l7 13H13z" fill="#0f3d4c"/></svg>`;

// number: shown only once the account is open; until then the card shows zeros
export const bankCard = (name, number = NO_NUMBER, design = 'harbour') => {
  const d = DESIGNS[design] ?? DESIGNS.harbour;
  return `<div class="card" role="img" aria-label="${d.name} debit card of the Bank of Saltmarrow, ${esc(name)}">
  <svg class="card-art" viewBox="0 0 320 200" preserveAspectRatio="none" aria-hidden="true">
    <rect width="320" height="200" fill="${d.bg}"/><path d="M0 120q40-34 80 0t80 0 80 0 80 0v80H0z" fill="${d.mid}"/>
    <path d="M0 150q40-34 80 0t80 0 80 0 80 0v50H0z" fill="${d.low}"/><circle cx="262" cy="52" r="70" fill="${d.sun}" opacity=".14"/></svg>
  <div class="card-top">${bankLogo}<b>Bank of Saltmarrow</b><span>debit</span></div>
  <svg class="card-chip" viewBox="0 0 80 40" aria-hidden="true"><rect x="1" y="4" width="44" height="33" rx="6" fill="#f3cf6b" stroke="#8a6a14"/><path d="M1 15h14v11H1M45 15H31v11h14M15 4v33M31 4v33" stroke="#8a6a14" fill="none"/>
    <path d="M56 12q6 8 0 16M62 8q10 12 0 24M68 4q14 16 0 32" stroke="#fff" stroke-width="2.600" fill="none" stroke-linecap="round"/></svg>
  <div class="card-number">${esc(number)}</div>
  <div class="card-foot"><span>${esc(name)}</span><span>valid 12/29</span></div></div>`;
};

// the player's own card; games saved before card numbers existed keep the old one
export const myCard = (s) => bankCard(s.name, s.cardNumber ?? '0000 0000 0000 0036', s.cardDesign ?? 'harbour');
export const cardWithBalance = (s) => `${myCard(s)}<p class="balance"><span>On the card</span><b>${usd(s.card)}</b></p>`;
