// All rules of the game. No DOM. The state is plain JSON, so it can be saved at any moment.
//
// state.stack holds what the player must answer; the last entry is on top:
//   buy | pay | income | casino | casinoResult | bank
// When the stack is empty, the next step of state.todo runs (start, land, end, endTurn).
import {
  LOAN, CIRCLES, YEARLY_INTEREST, DEPOSIT_RATE, MORTGAGE_SHARE, MORTGAGE_FEE, MORTGAGE_MOVES, BUILDING_SALE_SHARE,
  INCOME_CASH_BELOW, INCOME_CARD_ABOVE, BET_MIN, BET_MAX, BET_STEP, CASINO_FEE, CASINO_MULTIPLIER, STATION_RENT, UTILITY_RENT, HOTEL, START_NOTES, START_PROPERTIES, CARD_DESIGNS,
} from './constants.js';
import { BOARD, CASINO_POS, members } from './board.js';
import { sum, has, toNotes, add, remove, usd } from './money.js';

const need = (ok, message) => { if (!ok) throw new Error(message); };
const die = (rng) => 1 + Math.floor(rng() * 6);

export function createGame(name = 'Player', rng = Math.random, free = START_PROPERTIES) {
  const s = {
    name, phase: 'ready', turn: 1, pos: 0, circles: 0, dice: [1, 1],
    cash: { ...START_NOTES }, card: null, cardDesign: null, deposit: null, loan: LOAN,
    props: {}, // position -> { b: buildings, m: moves left on the mortgage (0 = none), fresh }
    built: false, stack: [], todo: [], incomeTo: 'cash', result: null,
    log: [{ circle: 0, text: `The bank lends you ${usd(LOAN)}.` }],
    stats: { loanPaid: 0, interestPaid: 0, rentEarned: 0, rentPaid: 0, taxPaid: 0, casino: 0, depositEarned: 0 },
  };
  // a few random properties to start with
  const pool = BOARD.flatMap((x, i) => (x.price ? [i] : []));
  const given = [];
  for (let k = 0; k < free && pool.length; k++) given.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  given.sort((a, b) => a - b).forEach((p) => { s.props[p] = { b: 0, m: 0 }; });
  s.cardNumber = cardNumber(rng);
  if (given.length) log(s, `The bank also gives you ${given.length} properties: ${given.map((p) => BOARD[p].name).join(', ')}.`);
  return s;
}

// 16 digits that pass the Luhn check, like a real card. Starts with 9, which no real card network uses.
export function cardNumber(rng = Math.random) {
  const d = [9, ...Array.from({ length: 14 }, () => Math.floor(rng() * 10))];
  const total = d.reduce((t, x, i) => t + (i % 2 ? x : x * 2 > 9 ? x * 2 - 9 : x * 2), 0);
  d.push((10 - (total % 10)) % 10);
  return d.join('').replace(/(\d{4})(?=\d)/g, '$1 ');
}

export const top = (s) => s.stack.at(-1);
export const cash = (s) => sum(s.cash);
export const spendable = (s) => cash(s) + (s.card ?? 0);
export const money = (s) => spendable(s) + (s.deposit ?? 0);

function log(s, text) {
  s.log.push({ circle: s.circles, text });
  if (s.log.length > 80) s.log.shift();
}

// ---- Loan ----

const rate = YEARLY_INTEREST / 12;
export const interestOn = (balance) => Math.round(balance * rate + 1e-9); // 12.5 must not become 12.4999

// The payment due at the end of a circle, when `done` circles were completed before it
export function instalment(balance, done) {
  if (balance <= 0) return { interest: 0, payment: 0, principal: 0, after: 0 };
  const n = CIRCLES - done;
  const interest = interestOn(balance);
  const full = balance + interest;
  // the tiny margin keeps floating-point noise from adding a dollar
  const payment = n <= 1 ? full : Math.min(full, Math.ceil((balance * rate) / (1 - (1 + rate) ** -n) - 1e-9));
  return { interest, payment, principal: payment - interest, after: full - payment };
}

// While a loan payment is waiting to be paid, that one is the next payment
export function nextPayment(s) {
  const due = s.stack.find((p) => p.kind === 'loan');
  if (due) return { interest: due.data.interest, payment: due.amount, principal: due.amount - due.data.interest, after: due.data.after };
  return instalment(s.loan, s.circles);
}

export function schedule(s) {
  const rows = [];
  let balance = s.loan;
  for (let done = s.circles; done < CIRCLES && balance > 0; done++) {
    const p = instalment(balance, done);
    rows.push({ circle: done + 1, ...p });
    balance = p.after;
  }
  return rows;
}

// ---- Property ----

export const owns = (s, pos) => Boolean(s.props[pos]);
export const ownedIn = (s, group) => members(group).filter((p) => owns(s, p));
export const fullGroup = (s, group) => ownedIn(s, group).length === members(group).length;
export const mortgageValue = (pos) => Math.floor(BOARD[pos].price * MORTGAGE_SHARE);
export const buyBackPrice = (pos) => Math.ceil(Math.round(mortgageValue(pos) * (1 + MORTGAGE_FEE) * 100) / 100);
export const buildingSale = (pos) => Math.floor(BOARD[pos].build * BUILDING_SALE_SHARE);

// What I pay on an unowned space that I don't buy
export function basicRent(pos, dice) {
  const space = BOARD[pos];
  if (space.type === 'station') return STATION_RENT[0];
  if (space.type === 'utility') return dice * UTILITY_RENT[0];
  return space.rents[0];
}

// What the bank pays me on my own space
export function ownRent(s, pos, dice) {
  const space = BOARD[pos];
  const prop = s.props[pos];
  if (prop.m) return 0;
  if (space.type === 'station') return STATION_RENT[ownedIn(s, 'station').length - 1];
  if (space.type === 'utility') return dice * UTILITY_RENT[ownedIn(s, 'utility').length - 1];
  return space.rents[prop.b] * (prop.b === 0 && fullGroup(s, space.group) ? 2 : 1);
}

const ready = (s) => s.phase === 'ready' && !s.stack.length;
const mustPay = (s) => top(s)?.type === 'pay' && top(s).must;
const levels = (s, pos) => ownedIn(s, BOARD[pos].group).map((p) => s.props[p].b);

export function canBuild(s, pos) {
  const space = BOARD[pos];
  if (!ready(s) || s.built || space.type !== 'street' || !fullGroup(s, space.group)) return false;
  if (members(space.group).some((p) => s.props[p].m)) return false;
  const b = s.props[pos].b;
  return b < HOTEL && b === Math.min(...levels(s, pos));
}

export function canSellBuilding(s, pos) {
  if (!owns(s, pos) || !s.props[pos].b) return false;
  if (!(ready(s) || mustPay(s) || ['buy', 'casino', 'bank'].includes(top(s)?.type))) return false;
  return s.props[pos].b === Math.max(...levels(s, pos));
}

export function canMortgage(s, pos) {
  return owns(s, pos) && !s.props[pos].m && (ready(s) || mustPay(s)) && !levels(s, pos).some(Boolean);
}

export const canBuyBack = (s, pos) => owns(s, pos) && s.props[pos].m > 0 && ready(s);

// Everything I could still get by selling all buildings and mortgaging all property
export function raisable(s) {
  return Object.entries(s.props).reduce((t, [pos, p]) => t + (p.m ? 0 : mortgageValue(pos)) + (p.b ? p.b * buildingSale(pos) : 0), 0);
}

export function build(s, pos) {
  need(canBuild(s, pos), 'You cannot build here now');
  need(s.card !== null, CARD_ONLY);
  askPay(s, 'build', BOARD[pos].build, { pos }, 'card');
}

export function sellBuilding(s, pos) {
  need(canSellBuilding(s, pos), 'You cannot sell a building here now');
  const what = s.props[pos].b === HOTEL ? 'hotel' : 'house';
  s.props[pos].b--;
  askIncome(s, buildingSale(pos), `Sold a ${what} on ${BOARD[pos].name}`);
}

export function mortgage(s, pos) {
  need(canMortgage(s, pos), 'You cannot mortgage this now');
  // Mortgaged in the middle of a move: that move does not count
  Object.assign(s.props[pos], { m: MORTGAGE_MOVES, fresh: s.phase !== 'ready' });
  askIncome(s, mortgageValue(pos), `Mortgaged ${BOARD[pos].name}`);
}

export function buyBack(s, pos) {
  need(canBuyBack(s, pos), 'You cannot buy this back now');
  askPay(s, 'buyback', buyBackPrice(pos), { pos });
}

// ---- Paying and receiving ----

export const CARD_ONLY = 'You can pay for houses and hotels only by card. Open one when you are in a bank.';

// Something the player chose to pay for: it can be cancelled. only: 'cash' or 'card' limits how it is paid.
function askPay(s, kind, amount, data = {}, only = null) {
  need(amount > 0, 'Choose an amount');
  if (only === 'card') need((s.card ?? 0) >= amount, 'There is not enough money on the card');
  else need((only === 'cash' ? cash(s) : spendable(s)) >= amount, only === 'cash' ? 'You don’t have enough cash for this' : 'You don’t have enough money for this');
  s.stack.push({ type: 'pay', must: false, kind, amount, data, cashOnly: only === 'cash', cardOnly: only === 'card' });
}

// Something the player has to pay. Returns false if the game is lost.
function charge(s, kind, amount, label, data = {}) {
  if (money(s) + raisable(s) < amount) {
    finish(s, false, `You could not pay ${usd(amount)}: ${label}.`);
    return false;
  }
  s.stack.push({ type: 'pay', must: true, kind, amount, label, data, cashOnly: false });
  return true;
}

function askIncome(s, amount, reason, cashOnly = false) {
  if (amount <= 0) return;
  s.stack.push({ type: 'income', amount, reason, cashOnly });
}

// Where an income may go. Small ones in cash only, big ones on the card only; the deposit only in a bank.
// cashOnly: casino winnings
export function incomePlaces(s, amount, cashOnly = false) {
  if (cashOnly || s.card === null || amount < INCOME_CASH_BELOW) return ['cash'];
  if (amount > INCOME_CARD_ABOVE) return ['card'];
  return ['cash', 'card'];
}

export function takeIncome(s, to) {
  const p = top(s);
  need(p?.type === 'income', 'There is nothing to receive');
  need(incomePlaces(s, p.amount, p.cashOnly).includes(to), p.cashOnly ? 'The casino pays in cash only' : to === 'cash' ? `Over ${usd(INCOME_CARD_ABOVE)} goes on the card only` : to === 'card' && s.card !== null ? `Under ${usd(INCOME_CASH_BELOW)} is paid in cash only` : 'Choose where the money goes');
  if (to === 'cash') add(s.cash, toNotes(p.amount));
  else s[to] += p.amount;
  s.incomeTo = to;
  s.stack.pop();
  log(s, `${p.reason}: +${usd(p.amount)}.`);
  advance(s);
}

// notes come from the wallet, `card` dollars from the card. Returns the change as notes.
export function pay(s, { notes = {}, card = 0 }, rng = Math.random) {
  const p = top(s);
  need(p?.type === 'pay', 'There is nothing to pay');
  need(has(s.cash, notes), 'You don’t have these notes');
  need(Number.isInteger(card) && card >= 0 && card <= p.amount && card <= (s.card ?? 0), 'There is not enough money on the card');
  need(!card || !p.cashOnly, 'This must be paid in cash');
  need(!sum(notes) || !p.cardOnly, 'Houses and hotels are paid by card only');
  const change = sum(notes) + card - p.amount;
  need(change >= 0, 'This is not enough');
  const back = toNotes(change);
  remove(s.cash, notes);
  add(s.cash, back);
  if (card) s.card -= card;
  s.stack.pop();
  settle(s, p, rng);
  advance(s);
  return back;
}

export function cancelPay(s) {
  need(top(s)?.type === 'pay' && !top(s).must, 'This has to be paid');
  s.stack.pop();
}

// Cash and card are not enough for a payment I must make: how much of it the deposit can cover
export const depositHelp = (s) => (mustPay(s) && s.deposit ? Math.min(s.deposit, Math.max(0, top(s).amount - spendable(s))) : 0);

// The deposit is only reachable in a bank. Nearest bank by spaces, without passing Start; a tie goes forward.
export function nearestBank(pos) {
  const banks = BOARD.flatMap((x, i) => (x.type === 'bank' ? [i] : []));
  return banks.reduce((best, b) => (Math.abs(b - pos) < Math.abs(best - pos) || (Math.abs(b - pos) === Math.abs(best - pos) && b > best) ? b : best));
}

// The token walks to the nearest bank, where money can only be taken from the deposit. Then the payment goes on.
// If the move had not landed yet (a loan payment on passing Start), it now ends in that bank.
export function goToBank(s) {
  need(depositHelp(s) > 0, 'The deposit is not needed');
  const to = nearestBank(s.pos);
  log(s, 'Went to the nearest bank to take money from the deposit.');
  s.pos = to;
  s.todo = s.todo.filter((t) => t !== 'land');
  s.stack.push({ type: 'bank', rescue: true });
}

function settle(s, { kind, amount, data }, rng) {
  const name = BOARD[data.pos]?.name;
  switch (kind) {
    case 'loan':
      s.loan = data.after;
      s.stats.loanPaid += amount;
      s.stats.interestPaid += data.interest;
      log(s, `Loan payment ${usd(amount)}. You still owe ${usd(s.loan)}.`);
      paidOff(s);
      break;
    case 'rent':
      s.stats.rentPaid += amount;
      log(s, `Paid ${usd(amount)} rent on ${name}.`);
      break;
    case 'tax':
      s.stats.taxPaid += amount;
      log(s, `Paid ${name.toLowerCase()}: ${usd(amount)}.`);
      break;
    case 'buy':
      s.props[data.pos] = { b: 0, m: 0 };
      s.stack.pop(); // the buy question
      log(s, `Bought ${name} for ${usd(amount)}.`);
      break;
    case 'build':
      s.props[data.pos].b++;
      s.built = true;
      log(s, `Built a ${s.props[data.pos].b === HOTEL ? 'hotel' : 'house'} on ${name}.`);
      break;
    case 'buyback':
      s.props[data.pos].m = 0;
      log(s, `Bought back ${name} for ${usd(amount)}.`);
      break;
    case 'repay':
      repaid(s, amount);
      break;
    case 'toCard':
      s.card += amount;
      log(s, `Put ${usd(amount)} on the card.`);
      break;
    case 'toDeposit':
      s.deposit += amount;
      log(s, `Put ${usd(amount)} on the deposit.`);
      break;
    case 'bet': {
      const rolled = die(rng);
      const win = data.numbers.includes(rolled);
      const pays = win ? casinoPays(amount, data.numbers.length) : { payout: 0, fee: 0, receive: 0 };
      s.stats.casino += pays.receive - amount;
      s.stack.pop(); // the casino table
      s.stack.push({ type: 'casinoResult', rolled, win, bet: amount, numbers: data.numbers, ...pays });
      log(s, `Casino: bet ${usd(amount)} on ${data.numbers.join(', ')}, rolled ${rolled}. ${win ? 'You win' : 'You lose'}.`);
      break;
    }
  }
}

function repaid(s, amount) {
  s.loan -= amount;
  s.stats.loanPaid += amount;
  log(s, s.loan ? `Repaid ${usd(amount)} early. You still owe ${usd(s.loan)}.` : 'The loan is fully repaid!');
  paidOff(s);
}

// Owing the bank nothing ends the game at once: a win, as long as some money is left
function paidOff(s) {
  if (s.loan > 0 || s.phase === 'over') return;
  const left = money(s);
  finish(s, left > 0, left > 0 ? `You repaid everything you owed the bank after ${s.circles} of ${CIRCLES} circles.` : 'The loan is repaid, but you have no money left.');
}

// ---- Turn ----

export function roll(s, rng = Math.random) {
  need(ready(s), 'You cannot roll now');
  s.dice = [die(rng), die(rng)];
  const total = s.dice[0] + s.dice[1];
  const crossed = s.pos + total >= BOARD.length;
  s.pos = (s.pos + total) % BOARD.length;
  s.phase = 'moving';
  s.todo = [...(crossed ? ['start'] : []), 'land', 'endTurn'];
  advance(s);
}

function advance(s) {
  while (s.phase === 'moving' && !s.stack.length) step(s, s.todo.shift());
}

function step(s, name) {
  if (name === 'start') {
    const p = instalment(s.loan, s.circles);
    s.circles++;
    log(s, `Circle ${s.circles} of ${CIRCLES} completed.`);
    if (s.deposit) {
      const earned = Math.round(s.deposit * DEPOSIT_RATE);
      s.deposit += earned;
      s.stats.depositEarned += earned;
      if (earned) log(s, `The deposit earned ${usd(earned)}.`);
    }
    if (s.circles >= CIRCLES) s.todo = ['end'];
    if (p.payment) charge(s, 'loan', p.payment, 'the loan payment', p);
  } else if (name === 'land') land(s);
  else if (name === 'end') finish(s, money(s) > 0, money(s) > 0 ? 'The loan is repaid and you still have money.' : 'The loan is repaid, but you have no money left.');
  else if (name === 'endTurn') endTurn(s);
}

function land(s) {
  const space = BOARD[s.pos];
  const dice = s.dice[0] + s.dice[1];
  if (space.price) {
    if (!owns(s, s.pos)) s.stack.push({ type: 'buy', pos: s.pos, price: space.price, rent: basicRent(s.pos, dice) });
    else if (s.props[s.pos].m) log(s, `${space.name} is mortgaged: no rent.`);
    else {
      const rent = ownRent(s, s.pos, dice);
      s.stats.rentEarned += rent;
      askIncome(s, rent, `Rent from ${space.name}`);
    }
  } else if (space.type === 'tax') charge(s, 'tax', space.amount, space.name.toLowerCase(), { pos: s.pos });
  else if (space.type === 'bank') s.stack.push({ type: 'bank' });
  else if (space.type === 'casino') s.stack.push({ type: 'casino' });
  else if (space.type === 'gocasino') goToCasino(s);
}

function goToCasino(s) {
  const interest = interestOn(s.loan);
  s.circles++;
  s.loan += interest;
  s.stats.interestPaid += interest;
  log(s, `Go to casino! Circle ${s.circles} counts, without a loan payment.${interest ? ` Interest added: ${usd(interest)}.` : ''}`);
  if (s.circles >= CIRCLES) {
    s.todo = ['end'];
    if (s.loan) charge(s, 'loan', s.loan, 'the rest of the loan', { after: 0, interest: 0 });
    return;
  }
  s.pos = CASINO_POS;
  s.stack.push({ type: 'casino', sent: true });
}

function endTurn(s) {
  for (const [pos, p] of Object.entries(s.props)) {
    if (!p.m) continue;
    if (p.fresh) { p.fresh = false; continue; }
    if (--p.m === 0) {
      delete s.props[pos];
      log(s, `${BOARD[pos].name} went back to the bank: 15 moves are over.`);
    }
  }
  s.turn++;
  s.built = false;
  s.phase = 'ready';
}

function finish(s, won, reason) {
  s.phase = 'over';
  s.stack = [];
  s.todo = [];
  s.result = { won, reason };
  log(s, `${won ? 'You win!' : 'You lose.'} ${reason}`);
}

// ---- Unowned property ----

export function buy(s) {
  need(top(s)?.type === 'buy', 'There is nothing to buy');
  askPay(s, 'buy', top(s).price, { pos: top(s).pos });
}

export function dontBuy(s) {
  const p = top(s);
  need(p?.type === 'buy', 'There is nothing to buy');
  s.stack.pop();
  charge(s, 'rent', p.rent, `rent on ${BOARD[p.pos].name}`, { pos: p.pos });
}

// ---- Casino ----

export function casinoPays(bet, count) {
  const payout = Math.floor(bet * CASINO_MULTIPLIER[count]);
  const fee = Math.ceil(Math.round(payout * CASINO_FEE * 100) / 100);
  return { payout, fee, receive: payout - fee };
}

export function placeBet(s, numbers, bet) {
  need(top(s)?.type === 'casino', 'You are not at the casino');
  const chosen = [...new Set(numbers)].filter((n) => n >= 1 && n <= 6).sort();
  need(chosen.length > 0, 'Choose at least one number');
  need(bet >= BET_MIN && bet <= BET_MAX && bet % BET_STEP === 0, `Bet from ${usd(BET_MIN)} to ${usd(BET_MAX)}`);
  askPay(s, 'bet', bet, { numbers: chosen }, 'cash'); // the casino takes cash only
}

export function leaveCasino(s) {
  need(top(s)?.type === 'casino', 'You are not at the casino');
  s.stack.pop();
  advance(s);
}

export function closeResult(s) {
  const p = top(s);
  need(p?.type === 'casinoResult', 'There is no result');
  s.stack.pop();
  if (p.win) askIncome(s, p.receive, 'Casino win', true);
  advance(s);
}

// ---- Bank ----

const atBank = (s) => need(top(s)?.type === 'bank', 'You are not at the bank');
const whole = (n) => need(Number.isInteger(n) && n > 0, 'Enter a whole amount');

export function openCard(s, design = CARD_DESIGNS[0]) {
  atBank(s);
  need(s.card === null, 'You already have a card');
  need(CARD_DESIGNS.includes(design), 'Choose a card design');
  s.card = 0;
  s.cardDesign = design;
  log(s, 'Opened a bank account and got a debit card.');
}

export function openDeposit(s) {
  atBank(s);
  need(s.card !== null, 'You need a card first');
  need(s.deposit === null, 'You already have a deposit');
  s.deposit = 0;
  log(s, 'Opened a deposit.');
}

// Moves money between cash, card, deposit and the loan. Cash is always paid by hand.
export function transfer(s, from, to, amount) {
  atBank(s);
  whole(amount);
  need(from !== to && from !== 'loan', 'Choose two different places');
  if (top(s).rescue) need(from === 'deposit' && (to === 'cash' || to === 'card'), 'Here you can only take money from the deposit');
  for (const side of [from, to]) need(side === 'cash' || side === 'loan' || s[side] !== null, `You don’t have a ${side} yet`);
  if (to === 'loan') need(amount <= s.loan, `You only owe ${usd(s.loan)}`);
  if (from === 'cash') {
    askPay(s, { card: 'toCard', deposit: 'toDeposit', loan: 'repay' }[to], amount, {}, 'cash');
    return;
  }
  need(s[from] >= amount, `There is not enough money on the ${from}`);
  s[from] -= amount;
  if (to === 'loan') repaid(s, amount);
  else {
    if (to === 'cash') add(s.cash, toNotes(amount));
    else s[to] += amount;
    log(s, `Moved ${usd(amount)} from the ${from} to ${to === 'cash' ? 'cash' : `the ${to}`}.`);
  }
}

export function leaveBank(s) {
  atBank(s);
  s.stack.pop();
  advance(s);
}
