// Nine original play-money notes from the invented Bank of Saltmarrow, drawn once as SVG symbols.
import { DENOMS } from '../constants.js';

const NOTES = {
  1: { bg: '#dcd3e6', ink: '#5b4676', art: shell, pattern: 'dots' },
  2: { bg: '#f7cdb4', ink: '#a8431d', art: crab, pattern: 'sand' },
  5: { bg: '#bfe3ee', ink: '#14607c', art: fish, pattern: 'waves' },
  10: { bg: '#f6c3d3', ink: '#a02255', art: octopus, pattern: 'rings' },
  20: { bg: '#c9e6b8', ink: '#2f6b23', art: turtle, pattern: 'scales' },
  50: { bg: '#bcc9f0', ink: '#26398f', art: whale, pattern: 'waves' },
  100: { bg: '#fbdf8c', ink: '#7d5200', art: lighthouse, pattern: 'rays' },
  200: { bg: '#a8dfcb', ink: '#0d5a46', art: anchor, pattern: 'grid' },
  500: { bg: '#f58f78', ink: '#6d1212', art: ship, pattern: 'rope' },
};

const PATTERNS = {
  dots: (c) => `<pattern id="p-dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="${c}"/></pattern>`,
  sand: (c) => `<pattern id="p-sand" width="10" height="8" patternUnits="userSpaceOnUse"><path d="M1 2h3M6 6h3" stroke="${c}" stroke-width="1"/></pattern>`,
  waves: () => `<pattern id="p-waves" width="16" height="7" patternUnits="userSpaceOnUse"><path d="M0 5q4-5 8 0t8 0" fill="none" stroke="#1d4f7a" stroke-width=".9"/></pattern>`,
  rings: (c) => `<pattern id="p-rings" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="4.5" fill="none" stroke="${c}" stroke-width=".9"/></pattern>`,
  scales: (c) => `<pattern id="p-scales" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 0a6 6 0 0 0 12 0M-6 6a6 6 0 0 0 12 0M6 6a6 6 0 0 0 12 0" fill="none" stroke="${c}" stroke-width=".9"/></pattern>`,
  rays: (c) => `<pattern id="p-rays" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0v9" stroke="${c}" stroke-width="2.4"/></pattern>`,
  grid: (c) => `<pattern id="p-grid" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h10M0 0v10" stroke="${c}" stroke-width=".9"/></pattern>`,
  rope: (c) => `<pattern id="p-rope" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 10L10 0M-2 2L2-2M8 12L12 8" stroke="${c}" stroke-width="1.6"/></pattern>`,
};

// Pictures sit in a 60 x 60 box
function shell(c) {
  return `<path d="M30 52L5 31C2 25 6 19 11 20c0-7 7-10 11-6 2-7 14-7 16 0 4-4 11-1 11 6 5-1 9 5 6 11z" fill="${c}"/>
    <path d="M30 50L12 23M30 50L22 17M30 50V13M30 50l8-33M30 50l18-27" stroke="#fff" stroke-width="1.900" fill="none" opacity=".8" stroke-linecap="round"/>
    <path d="M20 47q10 5 20 0l3 8H17z" fill="${c}"/>`;
}
function crab(c) {
  return `<ellipse cx="30" cy="36" rx="17" ry="12" fill="${c}"/>
    <path d="M15 40L5 46M16 45L8 54M45 40l10 6M44 45l8 9M16 30Q8 26 9 18M44 30q8-4 7-12" stroke="${c}" stroke-width="3.500" fill="none" stroke-linecap="round"/>
    <path d="M9 19C2 16 3 6 11 5c-2 4-1 6 2 6 1 4 0 7-4 8zM51 19c7-3 6-13-2-14 2 4 1 6-2 6-1 4 0 7 4 8z" fill="${c}"/>
    <path d="M24 26v-6M36 26v-6" stroke="${c}" stroke-width="2.500"/><circle cx="24" cy="18" r="3.500" fill="#fff"/><circle cx="36" cy="18" r="3.500" fill="#fff"/><circle cx="24" cy="18" r="1.600" fill="${c}"/><circle cx="36" cy="18" r="1.600" fill="${c}"/>
    <path d="M24 39q6 5 12 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
}
function fish(c) {
  return `<path d="M4 30C14 12 34 12 44 28L57 17c-3 9-3 17 0 26L44 32C34 48 14 48 4 30z" fill="${c}"/>
    <path d="M22 17q6 13 0 26M30 19q5 11 0 22" stroke="#fff" stroke-width="2.400" fill="none" opacity=".8"/>
    <circle cx="14" cy="27" r="3" fill="#fff"/><circle cx="14" cy="27" r="1.300" fill="${c}"/>`;
}
function octopus(c) {
  return `<path d="M15 26a15 16 0 0 1 30 0c0 6-2 9-3 11H18c-1-2-3-5-3-11z" fill="${c}"/>
    <path d="M18 34C16 44 10 42 6 48M23 36c0 10-6 12-7 18M28 37c0 8-2 12-1 18M33 37c0 8 2 12 1 18M37 36c0 10 6 12 7 18M42 34c2 10 8 8 12 14" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="24" cy="25" r="4" fill="#fff"/><circle cx="36" cy="25" r="4" fill="#fff"/><circle cx="25" cy="26" r="1.800" fill="${c}"/><circle cx="37" cy="26" r="1.800" fill="${c}"/>`;
}
function turtle(c) {
  return `<ellipse cx="12" cy="16" rx="9" ry="4" transform="rotate(35 12 16)" fill="${c}"/><ellipse cx="12" cy="46" rx="8" ry="4" transform="rotate(-35 12 46)" fill="${c}"/>
    <ellipse cx="40" cy="13" rx="9" ry="4" transform="rotate(-40 40 13)" fill="${c}"/><ellipse cx="40" cy="48" rx="8" ry="4" transform="rotate(40 40 48)" fill="${c}"/>
    <circle cx="51" cy="31" r="6" fill="${c}"/><circle cx="53" cy="29" r="1.500" fill="#fff"/>
    <ellipse cx="27" cy="31" rx="19" ry="16" fill="${c}"/><path d="M27 20l8 5v11l-8 6-8-6V25zM27 20v-5M35 25l6-4M35 36l6 5M27 42v5M19 36l-6 5M19 25l-6-4" stroke="#fff" stroke-width="1.900" fill="none" opacity=".85"/>`;
}
function whale(c) {
  return `<path d="M4 34C4 20 18 16 30 19c10 2 14 9 21 6 1-5-1-8-5-10 5-1 8 1 9 4 2-3 4-4 6-3-1 5-3 8-6 11-2 14-12 22-28 22C13 49 4 44 4 34z" fill="${c}"/>
    <path d="M5 38c8 5 20 5 28 1M9 43c7 3 14 3 20 0" stroke="#fff" stroke-width="1.700" fill="none" opacity=".8"/><circle cx="14" cy="30" r="2" fill="#fff"/>
    <path d="M20 15V9M20 9q-6-6-9 0M20 9q6-6 9 0" stroke="${c}" stroke-width="2.200" fill="none" stroke-linecap="round"/>`;
}
function lighthouse(c) {
  return `<path d="M30 12L2 4v14zM30 12l28-8v14z" fill="#fff" opacity=".85"/><path d="M24 18h12l4 34H20z" fill="${c}"/>
    <path d="M22.800 28h14.400l.8 7H22zM21.300 42h17.400l.6 6H20.700z" fill="#fff" opacity=".9"/><rect x="25" y="8" width="10" height="10" fill="#fff" stroke="${c}" stroke-width="2"/><path d="M23 8l7-6 7 6z" fill="${c}"/>
    <path d="M8 56q6-6 14-4h18q8-2 12 4z" fill="${c}"/>`;
}
function anchor(c) {
  return `<circle cx="30" cy="9" r="5" fill="none" stroke="${c}" stroke-width="3.200"/><path d="M30 14v38M19 22h22" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
    <path d="M7 34q2 18 23 18t23-18" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M2 38l5-9 6 8zM58 38l-5-9-6 8z" fill="${c}"/>
    <path d="M30 22q6 4 0 8" stroke="#fff" stroke-width="1.500" fill="none" opacity=".7"/>`;
}
function ship(c) {
  return `<path d="M29 4v36" stroke="${c}" stroke-width="2.600"/><path d="M27 8C16 14 10 24 9 36h18z" fill="#fff"/><path d="M32 6c10 6 17 17 18 30H32z" fill="${c}"/>
    <path d="M4 40h52c-3 9-8 13-14 13H18C11 53 6 48 4 40z" fill="${c}"/><circle cx="20" cy="46" r="1.900" fill="#fff"/><circle cx="30" cy="46" r="1.900" fill="#fff"/><circle cx="40" cy="46" r="1.900" fill="#fff"/>
    <path d="M2 57q5-4 9 0t9 0 9 0 9 0 9 0 9 0" stroke="${c}" stroke-width="2" fill="none"/>`;
}

function symbol(d) {
  const { bg, ink, art, pattern } = NOTES[d];
  return `<symbol id="note-${d}" viewBox="0 0 160 76">
    <rect width="160" height="76" rx="5" fill="${bg}"/>
    <rect x="4" y="4" width="152" height="68" rx="3" fill="url(#p-${pattern})" opacity=".28"/>
    <rect x="4" y="4" width="152" height="68" rx="3" fill="none" stroke="${ink}" stroke-width="1.500"/>
    <circle cx="117" cy="38" r="28" fill="${bg}" stroke="${ink}" stroke-width="1.500"/>
    <g transform="translate(94 15) scale(.77)">${art(ink)}</g>
    <text x="12" y="49" font-family="Shrikhand, serif" font-size="${d > 99 ? 27 : d > 9 ? 33 : 38}" fill="${ink}">$${d}</text>
    <text x="12" y="16" font-family="Barlow Condensed, sans-serif" font-weight="700" font-size="7.500" letter-spacing=".5" fill="${ink}">BANK OF SALTMARROW</text>
    <text x="12" y="65" font-family="Barlow Condensed, sans-serif" font-weight="700" font-size="7.500" letter-spacing=".5" fill="${ink}">PLAY MONEY</text>
  </symbol>`;
}

// Put once into the page; every note on screen then only refers to it
export const noteSprite = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${
  Object.entries(NOTES).filter(([d]) => d !== '50').map(([, n]) => PATTERNS[n.pattern](n.ink)).join('')
}</defs>${DENOMS.map(symbol).join('')}</svg>`;

export const note = (d, attrs = '') => `<svg class="note" viewBox="0 0 160 76" ${attrs} aria-hidden="true"><use href="#note-${d}"/></svg>`;

// A pile: up to four notes are drawn, slightly shifted
export const pile = (d, n) => `<span class="pile">${Array.from({ length: Math.max(1, Math.min(4, Math.ceil(n / (n > 8 ? 12 : 2)))) }, () => note(d)).join('')}</span>`;
