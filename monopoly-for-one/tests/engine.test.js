import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.js';
import { BOARD, members } from '../src/board.js';
import { sum, toNotes, usd } from '../src/money.js';
import { START_NOTES, CIRCLES, LOAN } from '../src/constants.js';
import { playGame, rngFrom, diceRng, payCash } from './bot.js';

const game = (over = {}) => Object.assign(E.createGame('T', Math.random, 0), over); // no random properties
const own = (s, ...positions) => positions.forEach((p) => { s.props[p] = { b: 0, m: 0 }; });
const at = (s, pos) => { s.pos = pos; return s; };
const setCash = (s, amount) => { s.cash = toNotes(amount); return s; };

test('board: 40 spaces, prices follow the rule', () => {
  assert.equal(BOARD.length, 40);
  assert.deepEqual(BOARD.flatMap((x, i) => (x.type === 'bank' ? [i] : [])), [2, 7, 17, 22, 33, 36]);
  assert.deepEqual(BOARD.filter((x) => x.type === 'street').map((x) => x.price),
    [600, 800, 1000, 1000, 1200, 1400, 1400, 1600, 1800, 1800, 2000, 2200, 2200, 2400, 2600, 2600, 2800, 3000, 3000, 3200, 3500, 4000]);
  assert.equal(new Set(BOARD.filter((x) => x.price).map((x) => x.name)).size, 28);
});

test('the starting notes are exactly the loan', () => assert.equal(sum(START_NOTES), LOAN));

test('loan: first payment, and the last circle ends at exactly 0', () => {
  assert.deepEqual([LOAN, CIRCLES], [40000, 24]);
  assert.deepEqual(E.instalment(40000, 0), { interest: 500, payment: 1940, principal: 1440, after: 38560 });
  const rows = E.schedule(game());
  assert.equal(rows.length, 24);
  assert.equal(rows.at(-1).after, 0);
  assert.ok(rows.every((r) => Math.abs(r.payment - 1940) <= 5));
});

test('passing START: circle, deposit interest, then the payment; no money for START', () => {
  const s = at(game({ card: 0, deposit: 1050 }), 38);
  E.roll(s, diceRng(2, 4)); // to 4, income tax
  assert.equal(s.circles, 1);
  assert.equal(s.deposit, 1061); // 1% of 1050 = 10.5 -> 11
  assert.equal(E.top(s).kind, 'loan');
  assert.equal(E.top(s).amount, 1940);
  assert.equal(E.nextPayment(s).payment, 1940); // the one that is waiting, not the one after it
  assert.throws(() => E.cancelPay(s));
  const before = E.cash(s);
  payCash(s);
  assert.equal(E.cash(s), before - 1940);
  assert.equal(s.loan, 38560);
  assert.equal(E.top(s).kind, 'tax');
  payCash(s);
  assert.equal(s.phase, 'ready');
});

test('landing exactly on START counts once', () => {
  const s = at(game(), 36);
  E.roll(s, diceRng(1, 3));
  payCash(s);
  assert.deepEqual([s.pos, s.circles, s.phase], [0, 1, 'ready']);
});

test('go to casino: the circle counts, no payment, no deposit interest, the next payment rises', () => {
  const s = at(game({ card: 0, deposit: 1000 }), 25);
  const normal = E.instalment(38560, 1).payment;
  E.roll(s, diceRng(2, 3));
  assert.deepEqual([s.pos, s.circles, s.loan, s.deposit, E.top(s).type], [10, 1, 40500, 1000, 'casino']);
  assert.equal(E.cash(s), 40000);
  assert.ok(E.nextPayment(s).payment > normal);
  E.leaveCasino(s);
  assert.equal(s.phase, 'ready');
});

test('the last circle: normal and as a casino circle', () => {
  let s = at(game({ circles: CIRCLES - 1, loan: 1000 }), 38);
  E.roll(s, diceRng(2, 4));
  assert.equal(E.top(s).amount, 1013);
  payCash(s);
  assert.equal(s.phase, 'over'); // the tax space is not resolved
  assert.ok(s.result.won);
  assert.equal(s.loan, 0);

  s = at(game({ circles: CIRCLES - 1, loan: 1000 }), 25);
  E.roll(s, diceRng(2, 3));
  assert.equal(E.top(s).amount, 1013);
  payCash(s);
  assert.ok(s.result.won);
});

test('ending with exactly $0 is not a win', () => {
  const s = setCash(at(game({ circles: CIRCLES - 1, loan: 1000 }), 38), 1013);
  E.roll(s, diceRng(2, 4));
  payCash(s);
  assert.equal(s.phase, 'over');
  assert.equal(s.result.won, false);
});

test('early repayment lowers later payments, and stops them at 0', () => {
  const s = at(game({ card: 60000 }), 0);
  s.stack.push({ type: 'bank' });
  const before = E.nextPayment(s).payment;
  E.transfer(s, 'card', 'loan', 20000);
  assert.equal(s.loan, 20000);
  assert.ok(E.nextPayment(s).payment < before);
  assert.throws(() => E.transfer(s, 'card', 'loan', 20001));
  E.transfer(s, 'cash', 'loan', 20000);
  payCash(s);
  assert.equal(s.loan, 0);
  assert.equal(E.nextPayment(s).payment, 0);
  assert.deepEqual([s.phase, s.result.won, s.stack.length], ['over', true, 0]); // repaid everything: an instant win
});

test('repaying early from the card wins at once', () => {
  const s = at(game({ card: 60000, circles: 3 }), 0);
  s.stack.push({ type: 'bank' });
  E.transfer(s, 'card', 'loan', 40000);
  assert.deepEqual([s.phase, s.result.won, s.card], ['over', true, 20000]);
  assert.match(s.result.reason, /after 3 of 24 circles/);
});

test('buying, refusing and not affording', () => {
  let s = at(game(), 0);
  E.roll(s, diceRng(1, 2));
  E.buy(s);
  E.cancelPay(s);
  assert.equal(E.top(s).type, 'buy');
  E.buy(s);
  payCash(s);
  assert.ok(E.owns(s, 3));
  assert.equal(E.cash(s), 39200);

  s = at(game(), 0);
  E.roll(s, diceRng(1, 2));
  E.dontBuy(s);
  payCash(s);
  assert.equal(E.owns(s, 3), false);
  assert.equal(E.cash(s), 39960);

  s = setCash(at(game(), 0), 799);
  E.roll(s, diceRng(1, 2));
  assert.throws(() => E.buy(s));
  E.dontBuy(s);
  assert.equal(E.top(s).amount, 40);
});

test('basic rent on unowned stations and utilities', () => {
  assert.equal(E.basicRent(5, 7), 250);
  assert.equal(E.basicRent(12, 7), 280);
});

test('rent the bank pays me', () => {
  const s = game();
  own(s, 1);
  assert.equal(E.ownRent(s, 1, 7), 20);
  own(s, 3);
  assert.equal(E.ownRent(s, 1, 7), 40); // full group: doubled
  s.props[1].b = 1;
  assert.equal(E.ownRent(s, 1, 7), 100);
  s.props[1].b = 5;
  assert.equal(E.ownRent(s, 1, 7), 2500);
  for (const [i, rent] of [250, 500, 1000, 2000].entries()) {
    own(s, members('station')[i]);
    assert.equal(E.ownRent(s, 5, 7), rent);
  }
  own(s, 12);
  assert.equal(E.ownRent(s, 12, 7), 280);
  own(s, 28);
  assert.equal(E.ownRent(s, 12, 7), 700);
});

test('landing on my own property pays me', () => {
  const s = at(game({ card: 0 }), 0);
  own(s, 3);
  E.roll(s, diceRng(1, 2));
  assert.equal(E.top(s).amount, 40);
  assert.throws(() => E.takeIncome(s, 'card')); // under $2,000: cash only
  E.takeIncome(s, 'cash');
  assert.deepEqual([s.card, E.cash(s), s.incomeTo, s.phase], [0, 40040, 'cash', 'ready']);
});

test('building: full group, evenly, one per turn, up to a hotel, by card only', () => {
  const s = game();
  own(s, 1);
  assert.equal(E.canBuild(s, 1), false);
  own(s, 3);
  assert.throws(() => E.build(s, 1), /only by card/); // no card yet
  s.card = 400;
  assert.throws(() => E.build(s, 1), /not enough money on the card/);
  s.card = 600;
  E.build(s, 1);
  assert.equal(E.top(s).amount, 500);
  assert.throws(() => payCash(s)); // no cash for buildings
  assert.throws(() => E.pay(s, { notes: { 100: 1 }, card: 400 }));
  E.pay(s, { card: 500 });
  assert.equal(s.card, 100);
  assert.equal(s.props[1].b, 1);
  assert.equal(E.canBuild(s, 3), false); // one per turn
  s.built = false;
  assert.equal(E.canBuild(s, 1), false); // evenly
  assert.equal(E.canBuild(s, 3), true);
  Object.assign(s.props[1], { b: 5 });
  Object.assign(s.props[3], { b: 4 });
  assert.equal(E.canBuild(s, 3), true);
  s.props[3].b = 5;
  assert.equal(E.canBuild(s, 3), false);
  own(s, 5, 12);
  assert.equal(E.canBuild(s, 5), false);
});

test('a cancelled building does not use up the turn', () => {
  const s = game({ card: 1000 });
  own(s, 1, 3);
  E.build(s, 1);
  E.cancelPay(s);
  assert.equal(E.canBuild(s, 3), true);
});

test('selling buildings: half price, evenly, a hotel goes back to 4 houses', () => {
  const s = game();
  own(s, 1, 3);
  s.props[1].b = 5;
  s.props[3].b = 4;
  assert.equal(E.canSellBuilding(s, 3), false);
  E.sellBuilding(s, 1);
  assert.equal(E.top(s).amount, 250);
  E.takeIncome(s, 'cash');
  assert.equal(s.props[1].b, 4);
  assert.equal(E.cash(s), 40250);
});

test('mortgage: value, no rent either way, still counts, blocks building', () => {
  const s = at(game(), 0);
  own(s, 16, 18, 19);
  E.mortgage(s, 16);
  assert.equal(E.top(s).amount, 900);
  E.takeIncome(s, 'cash');
  assert.equal(E.buyBackPrice(16), 990);
  assert.equal(E.ownRent(s, 16, 7), 0);
  assert.equal(E.ownRent(s, 18, 7), 280);
  assert.equal(E.canBuild(s, 18), false);
  const before = E.cash(s);
  at(s, 10);
  E.roll(s, diceRng(3, 3));
  assert.deepEqual([s.pos, s.phase, E.cash(s)], [16, 'ready', before]);
  E.buyBack(s, 16);
  payCash(s);
  assert.equal(E.cash(s), before - 990);
  assert.equal(E.ownRent(s, 16, 7), 280);
});

test('buildings must be sold before mortgaging', () => {
  const s = game();
  own(s, 1, 3);
  s.props[1].b = 1;
  assert.equal(E.canMortgage(s, 3), false);
  E.sellBuilding(s, 1);
  E.takeIncome(s, 'cash');
  assert.equal(E.canMortgage(s, 3), true);
});

test('a mortgage runs out after exactly 15 moves', () => {
  const s = game({ loan: 0 });
  own(s, 39);
  E.mortgage(s, 39);
  E.takeIncome(s, 'cash');
  for (let i = 1; i <= 15; i++) {
    assert.equal(E.canBuyBack(s, 39), true, `before move ${i}`);
    at(s, 17);
    E.roll(s, diceRng(1, 2)); // always free parking
  }
  assert.equal(E.owns(s, 39), false);
});

test('raising money: I lose only when selling and mortgaging everything is not enough', () => {
  const start = (cash) => {
    const s = setCash(at(game(), 0), cash);
    own(s, 37); // mortgage value 1,750
    E.roll(s, diceRng(2, 2)); // income tax 2,000
    return s;
  };
  assert.equal(start(249).phase, 'over');
  const s = start(250);
  assert.equal(E.top(s).kind, 'tax');
  assert.throws(() => E.pay(s, { notes: { 50: 5 } }));
  E.mortgage(s, 37);
  E.takeIncome(s, 'cash');
  payCash(s);
  assert.equal(s.phase, 'ready');
  assert.equal(s.props[37].m, 15); // that move did not count
  assert.equal(E.cash(s), 0);
});

test('the deposit can rescue a payment', () => {
  const s = setCash(at(game({ card: 100, deposit: 5000 }), 0), 500);
  E.roll(s, diceRng(2, 2));
  assert.equal(E.depositHelp(s), 1400);
  E.goToBank(s);
  assert.deepEqual([s.pos, E.top(s).type], [2, 'bank']); // income tax on 4: the bank on 2 is nearest
  assert.throws(() => E.transfer(s, 'card', 'cash', 100)); // only the deposit here
  assert.throws(() => E.transfer(s, 'deposit', 'loan', 100));
  E.transfer(s, 'deposit', 'card', 1400);
  E.leaveBank(s);
  E.pay(s, { notes: { 500: 1 }, card: 1500 });
  assert.deepEqual([s.card, s.deposit, E.cash(s), s.pos, s.phase], [0, 3600, 0, 2, 'ready']);
});

test('the deposit rescues a loan payment on Start: the move ends in the bank', () => {
  const s = setCash(at(game({ card: 0, deposit: 5000 }), 36), 1000);
  E.roll(s, diceRng(2, 3)); // passes Start, would land on Kettle Lane (1)
  assert.deepEqual([E.top(s).kind, E.top(s).amount], ['loan', 1940]);
  E.goToBank(s);
  E.transfer(s, 'deposit', 'card', 940);
  E.leaveBank(s);
  E.pay(s, { notes: { ...s.cash }, card: 940 });
  assert.deepEqual([s.pos, s.phase, s.stack.length, s.deposit, E.cash(s)], [2, 'ready', 0, 4110, 0]); // 5000 + 1% - 940; no buy question for Kettle Lane
});

test('nearest bank never passes Start; a tie goes forward', () => {
  assert.deepEqual([0, 4, 5, 12, 20, 28, 35, 39].map(E.nearestBank), [2, 2, 7, 17, 22, 33, 36, 36]);
});

test('income never goes onto the deposit', () => {
  const s = at(game({ card: 0, deposit: 0 }), 0);
  own(s, 3);
  E.roll(s, diceRng(1, 2));
  assert.throws(() => E.takeIncome(s, 'deposit'));
  E.takeIncome(s, 'cash');
  assert.equal(s.deposit, 0);
});

test('incomes: under $2,000 cash only, over $5,000 card only, in between either', () => {
  const s = game({ card: 0 });
  assert.deepEqual([1999, 2000, 5000, 5001].map((x) => E.incomePlaces(s, x)), [['cash'], ['cash', 'card'], ['cash', 'card'], ['card']]);
  assert.deepEqual(E.incomePlaces(game(), 9000), ['cash']); // no card yet
  const t = at(game({ card: 0 }), 30);
  own(t, 37, 39);
  t.props[39].b = 5; // hotel on Lighthouse Quay: $20,000 rent
  E.roll(t, diceRng(4, 5));
  assert.throws(() => E.takeIncome(t, 'cash'));
  E.takeIncome(t, 'card');
  assert.equal(t.card, 20000);
});

test('houses on one colour never differ by more than one', () => {
  const s = game({ card: 1e7 });
  own(s, ...members('pink'));
  const [a, b, c] = members('pink');
  const build = (p) => { s.built = false; E.build(s, p); E.pay(s, { card: E.top(s).amount }); };
  build(a);
  assert.equal(E.canBuild(s, a), false); // a has 1, b and c have 0
  build(b); build(c); build(a);
  assert.equal(E.canSellBuilding(s, b), false); // only from the one with the most
  assert.equal(E.canSellBuilding(s, a), true);
  for (let i = 0; i < 2000; i++) {
    const p = members('pink')[i % 3 ? (i * 7) % 3 : 0];
    s.built = false;
    try { if (i % 5 < 3) build(p); else { E.sellBuilding(s, p); E.takeIncome(s, 'cash'); } } catch { s.stack = []; }
    const l = members('pink').map((x) => s.props[x].b);
    assert.ok(Math.max(...l) - Math.min(...l) <= 1);
  }
});

test('casino: all six rows, winning and losing', () => {
  const want = { 1: [500, 50, 450], 2: [300, 30, 270], 3: [200, 20, 180], 4: [150, 15, 135], 5: [125, 13, 112], 6: [100, 10, 90] };
  for (const [n, row] of Object.entries(want)) assert.deepEqual(Object.values(E.casinoPays(100, Number(n))), row);
  assert.equal(E.casinoPays(110, 1).fee, 55);
  for (const [rolled, cash] of [[2, 40170], [5, 39900]]) {
    const s = at(game(), 7);
    E.roll(s, diceRng(1, 2));
    assert.throws(() => E.placeBet(s, [], 100));
    assert.throws(() => E.placeBet(s, [1], 90));
    assert.throws(() => E.placeBet(s, [1], 1010));
    s.card = 5000;
    E.placeBet(s, [2, 1], 100);
    assert.throws(() => E.pay(s, { card: 100 })); // cash only
    payCash(s, diceRng(rolled));
    assert.equal(E.top(s).type, 'casinoResult');
    E.closeResult(s);
    if (cash > 40000) { assert.deepEqual(E.incomePlaces(s, E.top(s).amount, E.top(s).cashOnly), ['cash']); assert.throws(() => E.takeIncome(s, 'card')); E.takeIncome(s, 'cash'); }
    assert.deepEqual([E.cash(s), s.phase], [cash, 'ready']); // one round only
  }
});

test('paying: change, card, both, and what is refused', () => {
  const s = at(game({ card: 1000 }), 0);
  E.roll(s, diceRng(2, 2)); // 2,000
  assert.throws(() => E.pay(s, { notes: { 500: 3 } }));
  assert.throws(() => E.pay(s, { notes: { 500: 99 } }));
  assert.throws(() => E.pay(s, { notes: { 500: 3 }, card: 1001 }));
  assert.throws(() => E.pay(s, { notes: { 500: -1 }, card: 1000 }));
  const change = E.pay(s, { notes: { 500: 3 }, card: 730 });
  assert.deepEqual(change, { 200: 1, 20: 1, 10: 1 }); // $230 change
  assert.deepEqual([s.card, E.cash(s)], [270, 38730]);
});

test('bank: card, deposit and transfers keep every dollar', () => {
  const s = at(game(), 0);
  E.roll(s, diceRng(1, 1));
  assert.throws(() => E.openDeposit(s));
  E.openCard(s);
  E.openDeposit(s);
  E.transfer(s, 'cash', 'card', 3000);
  assert.throws(() => E.pay(s, { card: 0 }));
  payCash(s);
  E.transfer(s, 'card', 'deposit', 1234);
  E.transfer(s, 'deposit', 'cash', 34);
  assert.deepEqual([s.card, s.deposit, E.cash(s), E.money(s)], [1766, 1200, 37034, 40000]);
  assert.throws(() => E.transfer(s, 'card', 'cash', 1767));
  assert.throws(() => E.transfer(s, 'card', 'cash', 1.5));
  E.leaveBank(s);
  assert.equal(s.phase, 'ready');
});

test('whole random games: money stays whole and positive, saves reload, everything ends', () => {
  for (let i = 0; i < 150; i++) {
    const s = playGame(rngFrom(i), {}, (x) => {
      assert.ok(Object.values(x.cash).every((n) => Number.isInteger(n) && n >= 0));
      assert.ok(Number.isInteger(x.loan) && x.loan >= 0);
    });
    assert.equal(s.phase, 'over');
    assert.ok(s.circles <= CIRCLES);
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
    if (s.result.won) assert.equal(s.loan, 0);
  }
  assert.equal(usd(1234567), '$1,234,567');
});

test('a new game starts with 5 different random properties, without buildings or mortgages', () => {
  for (let seed = 1; seed < 200; seed++) {
    const s = E.createGame('T', rngFrom(seed));
    const mine = Object.keys(s.props).map(Number);
    assert.equal(mine.length, 5);
    assert.ok(mine.every((p) => BOARD[p].price && s.props[p].b === 0 && s.props[p].m === 0));
    assert.deepEqual([s.loan, E.cash(s), s.circles], [40000, 40000, 0]);
  }
  assert.deepEqual(E.createGame('T', rngFrom(7)).props, E.createGame('T', rngFrom(7)).props);
  assert.match(E.createGame('T').log[1].text, /^The bank also gives you 5 properties: /);
});

test('every game gets its own valid card number', () => {
  const luhn = (n) => [...n.replace(/ /g, '')].reverse().reduce((t, c, i) => { const x = Number(c) * (i % 2 ? 2 : 1); return t + (x > 9 ? x - 9 : x); }, 0) % 10 === 0;
  const seen = new Set();
  for (let seed = 1; seed < 500; seed++) {
    const n = E.createGame('T', rngFrom(seed)).cardNumber;
    assert.match(n, /^9\d{3} \d{4} \d{4} \d{4}$/);
    assert.ok(luhn(n), n);
    seen.add(n);
  }
  assert.ok(seen.size > 490);
});

test('the card design is chosen when the account opens', () => {
  const s = at(game(), 0);
  E.roll(s, diceRng(1, 1)); // the bank on 2
  assert.equal(s.cardDesign, null);
  assert.throws(() => E.openCard(s, 'rainbow'));
  E.openCard(s, 'sunset');
  assert.deepEqual([s.card, s.cardDesign], [0, 'sunset']);
});
