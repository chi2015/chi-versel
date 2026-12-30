// Plays with the real engine. Used by the tests and the balance check, never by the game itself.
import * as E from '../src/engine.js';
import { BOARD } from '../src/board.js';
import { DENOMS } from '../src/constants.js';

export function rngFrom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Dice values in a fixed order
export const diceRng = (...values) => () => (values.shift() - 0.5) / 6;

// Notes from the wallet that cover the amount
export function pick(s, amount) {
  const notes = {};
  for (const d of DENOMS) {
    const n = Math.min(s.cash[d] || 0, Math.floor(amount / d));
    if (n) { notes[d] = n; amount -= n * d; }
  }
  if (amount > 0) {
    const d = [...DENOMS].reverse().find((x) => (s.cash[x] || 0) > (notes[x] || 0) && x >= amount);
    if (d) notes[d] = (notes[d] || 0) + 1;
    else for (const x of [...DENOMS].reverse()) while (amount > 0 && (s.cash[x] || 0) > (notes[x] || 0)) { notes[x] = (notes[x] || 0) + 1; amount -= x; }
  }
  return notes;
}

export const payCash = (s, rng) => E.pay(s, { notes: pick(s, E.top(s).amount) }, rng);

const value = (s, pos) => (BOARD[pos].type === 'street' ? BOARD[pos].rents[0] + (E.fullGroup(s, BOARD[pos].group) ? 1e5 : 0) : 200 + E.basicRent(pos, 7) / 10);

function raiseMoney(s) {
  const all = Object.keys(s.props).map(Number);
  const single = all.filter((p) => E.canMortgage(s, p)).sort((a, b) => value(s, a) - value(s, b));
  if (single.length && value(s, single[0]) < 1e5) return E.mortgage(s, single[0]);
  const gain = (p) => BOARD[p].rents[s.props[p].b] - BOARD[p].rents[s.props[p].b - 1];
  const houses = all.filter((p) => E.canSellBuilding(s, p)).sort((a, b) => gain(a) - gain(b));
  if (single.length) return E.mortgage(s, single[0]);
  return E.sellBuilding(s, houses[0]);
}

export function playGame(rng, { groups = null, reserve = 3000 } = {}, onStep = () => {}) {
  const s = E.createGame('Bot', rng);
  while (s.phase !== 'over') {
    const p = E.top(s);
    if (!p) {
      const mine = Object.keys(s.props).map(Number);
      const back = mine.find((x) => E.canBuyBack(s, x) && E.cash(s) - E.buyBackPrice(x) >= reserve);
      const site = mine.filter((x) => E.canBuild(s, x) && (s.card ?? 0) >= BOARD[x].build)
        .sort((a, b) => { const g = (x) => (BOARD[x].rents[s.props[x].b + 1] - BOARD[x].rents[s.props[x].b]) / BOARD[x].build; return g(b) - g(a); })[0];
      if (back !== undefined) E.buyBack(s, back);
      else if (site !== undefined) E.build(s, site);
      else E.roll(s, rng);
    } else if (p.type === 'pay') {
      if (p.cardOnly) E.pay(s, { card: p.amount }, rng);
      else if (E.cash(s) >= p.amount) payCash(s, rng);
      else if (!p.cashOnly && E.spendable(s) >= p.amount) E.pay(s, { notes: { ...s.cash }, card: p.amount - E.cash(s) }, rng);
      else raiseMoney(s);
    } else if (p.type === 'income') {
      const places = E.incomePlaces(s, p.amount, p.cashOnly);
      const builder = Object.keys(s.props).some((x) => BOARD[x].type === 'street' && E.fullGroup(s, BOARD[x].group));
      E.takeIncome(s, builder && places.includes('card') && E.cash(s) >= reserve ? 'card' : places[0]);
    }
    else if (p.type === 'buy') {
      const wanted = !groups || groups.includes(BOARD[p.pos].group);
      if (wanted && E.cash(s) - p.price >= reserve) E.buy(s);
      else E.dontBuy(s);
    } else if (p.type === 'casino') E.leaveCasino(s);
    else if (p.type === 'bank') {
      // houses are paid by card: open one, and keep the money above the reserve on it while there is a group to build on
      if (s.card === null && !p.rescue) E.openCard(s);
      else if (!p.rescue && Object.keys(s.props).some((x) => E.fullGroup(s, BOARD[x].group) && BOARD[x].type === 'street') && E.cash(s) - reserve >= 100) {
        E.transfer(s, 'cash', 'card', E.cash(s) - reserve);
        payCash(s, rng);
      } else E.leaveBank(s);
    }
    onStep(s);
  }
  return s;
}
