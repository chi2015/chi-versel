import { BOARD, GROUPS } from '../board.js';
import { usd } from '../money.js';
import { HOTEL } from '../constants.js';
import { icons } from './icons.js';

// Position 0 is bottom right, then clockwise. Grid lines 1..11.
export function place(pos) {
  if (pos <= 10) return { col: 11 - pos, row: 11, side: 'bottom' };
  if (pos <= 20) return { col: 1, row: 21 - pos, side: 'left' };
  if (pos <= 30) return { col: pos - 19, row: 1, side: 'top' };
  return { col: 11, row: pos - 29, side: 'right' };
}

export const iconOf = (space) => icons[space.icon ?? space.type] ?? '';
export const buildings = (b) => (b === HOTEL ? icons.hotel : icons.house.repeat(b));

export function boardHtml() {
  return BOARD.map((space, pos) => {
    const { col, row, side } = place(pos);
    const corner = pos % 10 === 0;
    const color = space.type === 'street' ? `style="--c:${GROUPS[space.group].color}"` : '';
    return `<button class="cell ${corner ? 'corner' : side} t-${space.type}" style="grid-area:${row}/${col}" data-act="space" data-pos="${pos}" data-k="cell${pos}">
      ${color ? `<span class="band" ${color}></span>` : ''}
      <span class="cell-body"><span class="cell-name">${space.name}</span>${space.type === 'street' ? '' : iconOf(space)}
      <span class="cell-price">${space.price ? usd(space.price) : space.amount ? `Pay ${usd(space.amount)}` : ''}</span></span></button>`;
  }).join('');
}

export function updateBoard(root, s) {
  for (const cell of root.querySelectorAll('.cell')) {
    const pos = Number(cell.dataset.pos);
    const prop = s.props[pos];
    const space = BOARD[pos];
    cell.classList.toggle('mine', Boolean(prop));
    cell.classList.toggle('mortgaged', Boolean(prop?.m));
    cell.classList.toggle('expiring', Boolean(prop?.m && prop.m <= 3));
    const band = cell.querySelector('.band');
    if (band && band.dataset.b !== String(prop?.b ?? 0)) {
      band.dataset.b = prop?.b ?? 0;
      band.innerHTML = buildings(prop?.b ?? 0);
    }
    if (space.price) cell.querySelector('.cell-price').textContent = prop ? (prop.m ? `${prop.m} left` : 'Yours') : usd(space.price);
    cell.setAttribute('aria-label', `${space.name}${space.price ? `, ${prop ? (prop.m ? `yours, mortgaged, ${prop.m} moves left` : 'yours') : usd(space.price)}` : ''}${s.pos === pos ? ', you are here' : ''}`);
  }
}

export function putToken(board, token, pos) {
  const cell = board.querySelector(`[data-pos="${pos}"]`);
  token.style.left = `${((cell.offsetLeft + cell.offsetWidth / 2) / board.clientWidth) * 100}%`;
  token.style.top = `${((cell.offsetTop + cell.offsetHeight / 2) / board.clientHeight) * 100}%`;
}
