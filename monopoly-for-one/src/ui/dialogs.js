// HTML of everything the player can be asked. No state changes here.
import * as E from '../engine.js';
import { BOARD, GROUPS, members } from '../board.js';
import { DENOMS, CIRCLES, HOTEL, BET_MIN, BET_MAX, BET_STEP, CASINO_MULTIPLIER, STATION_RENT, UTILITY_RENT, INCOME_CASH_BELOW, INCOME_CARD_ABOVE, LOAN, MORTGAGE_MOVES, GAME_VERSION, START_PROPERTIES } from '../constants.js';
import { usd, sum, count, toNotes } from '../money.js';
import { pile, note } from './notes.js';
import { bankCard, cardWithBalance, DESIGNS } from './card.js';
import { dieFace } from './icons.js';
import { buildings, iconOf } from './board.js';

const btn = (act, label, { cls = '', data = '', disabled = false, k = act } = {}) =>
  `<button class="btn ${cls}" data-act="${act}" data-k="${k}" ${data} ${disabled ? 'disabled' : ''}>${label}</button>`;
const sheet = (title, body, cls = '') => `<section class="sheet ${cls}" role="dialog" aria-modal="true" aria-labelledby="dlg-title" tabindex="-1"><h2 id="dlg-title">${title}</h2>${body}</section>`;
const row = (a, b, cls = '') => `<tr class="${cls}"><td>${a}</td><td>${b}</td></tr>`;

function warning(s, cost) {
  const next = E.nextPayment(s).payment;
  const left = E.money(s) - cost;
  return next && left < next ? `<p class="warn">This leaves you ${usd(left)}. Your next loan payment is ${usd(next)}.</p>` : '';
}

// ---- Property card ----

export function deed(s, pos) {
  const space = BOARD[pos];
  const prop = s.props[pos];
  let rows = '';
  if (space.type === 'street') {
    const now = prop && !prop.m ? prop.b : -1;
    const full = E.fullGroup(s, space.group);
    rows = row('Rent', usd(space.rents[0]), now === 0 && !full ? 'now' : '') + row('Rent, whole colour group', usd(space.rents[0] * 2), now === 0 && full ? 'now' : '')
      + [1, 2, 3, 4, 5].map((b) => row(b === HOTEL ? 'Hotel' : `${b} house${b > 1 ? 's' : ''}`, usd(space.rents[b]), now === b ? 'now' : '')).join('')
      + row('One building costs', usd(space.build), 'line');
  } else if (space.type === 'station') {
    const have = prop && !prop.m ? E.ownedIn(s, 'station').length : 0;
    rows = STATION_RENT.map((r, i) => row(`${i + 1} station${i ? 's' : ''}`, usd(r), have === i + 1 ? 'now' : '')).join('');
  } else {
    const have = prop && !prop.m ? E.ownedIn(s, 'utility').length : 0;
    rows = UTILITY_RENT.map((r, i) => row(i ? 'Both utilities' : 'One utility', `dice × ${usd(r)}`, have === i + 1 ? 'now' : '')).join('');
  }
  return `<div class="deed"><div class="deed-head" style="--c:${GROUPS[space.group].color}" data-group="${space.group}"><span>${GROUPS[space.group].name}</span><b>${space.name}</b>${space.type === 'street' ? '' : iconOf(space)}</div>
    <table><tbody>${row('Price', usd(space.price))}${rows}${row('Mortgage value', usd(E.mortgageValue(pos)), 'line')}</tbody></table>
    ${prop?.m ? `<p class="warn">Mortgaged. Buy it back within ${prop.m} move${prop.m > 1 ? 's' : ''} for ${usd(E.buyBackPrice(pos))}, or it returns to the bank.</p>` : ''}</div>`;
}

// brief: only what is useful every turn; the property card has everything
export function propActions(s, pos, brief = false) {
  const space = BOARD[pos];
  const data = `data-pos="${pos}"`;
  const out = [];
  if (E.canBuild(s, pos)) out.push(btn('build', `Build ${s.props[pos].b === HOTEL - 1 ? 'hotel' : 'house'} ${usd(space.build)}`, { cls: 'small primary', data, k: `build${pos}`, disabled: s.card !== null && s.card < space.build }));
  if (!brief && E.canSellBuilding(s, pos)) out.push(btn('sell', `Sell ${s.props[pos].b === HOTEL ? 'hotel' : 'house'} +${usd(E.buildingSale(pos))}`, { cls: 'small', data, k: `sell${pos}` }));
  if (!brief && E.canMortgage(s, pos)) out.push(btn('mortgage', `Mortgage +${usd(E.mortgageValue(pos))}`, { cls: 'small', data, k: `mort${pos}` }));
  if (E.canBuyBack(s, pos)) out.push(btn('buyback', `Buy back ${usd(E.buyBackPrice(pos))}`, { cls: 'small primary', data, k: `back${pos}`, disabled: E.spendable(s) < E.buyBackPrice(pos) }));
  return out.join('');
}

const ABOUT = {
  start: 'Every time you pass here, a circle is completed and the loan payment is due. There is no money for passing.',
  bank: 'Open an account and a deposit, move money, or repay the loan early.',
  casino: 'Play one round, or skip it.',
  gocasino: 'You move straight to the casino. The circle counts, but there is no loan payment. The interest is still added to the loan.',
  parking: 'Nothing happens here.',
  tax: 'You have to pay.',
};

export const spaceDialog = (s, pos) => {
  const space = BOARD[pos];
  if (!space.price) return sheet(space.name, `<p>${ABOUT[space.type]}${space.amount ? ` ${usd(space.amount)}.` : ''}</p><div class="actions">${btn('close', 'Close')}</div>`, 'narrow');
  return sheet(E.owns(s, pos) ? 'Your property' : 'For sale', `${deed(s, pos)}<div class="actions wrap">${E.owns(s, pos) ? propActions(s, pos) : ''}${btn('close', 'Close')}</div>`, 'narrow');
};

// ---- Answers the game waits for ----

export function buyDialog(s, p) {
  const can = E.spendable(s) >= p.price;
  return sheet(`You are on ${BOARD[p.pos].name}`, `${deed(s, p.pos)}${can ? warning(s, p.price) : `<p class="warn">You can’t afford it with your cash${s.card === null ? '' : ' and card'}.</p>`}
    <div class="actions">${btn('dontBuy', `Don’t buy, pay ${usd(p.rent)} rent`)}${btn('buy', `Buy for ${usd(p.price)}`, { cls: 'primary', disabled: !can })}</div>`, 'narrow');
}

const PAY_TITLE = {
  loan: () => 'Loan payment', rent: (d) => `Rent on ${BOARD[d.pos].name}`, tax: (d) => BOARD[d.pos].name, buy: (d) => `Buy ${BOARD[d.pos].name}`,
  build: (d) => `Build on ${BOARD[d.pos].name}`, buyback: (d) => `Buy back ${BOARD[d.pos].name}`, bet: (d) => `Casino bet on ${d.numbers.join(', ')}`,
  repay: () => 'Repay the loan early', toCard: () => 'Put cash on the card', toDeposit: () => 'Put cash on the deposit',
};

export function cardPart(s, p, ui) {
  if (p.cardOnly) return Math.min(p.amount, s.card ?? 0);
  if (p.cashOnly || s.card === null || ui.method === 'cash') return 0;
  if (ui.method === 'card') return Math.min(p.amount, s.card);
  return Math.min(s.card, Math.max(0, p.amount - sum(ui.tray)));
}

export function walletStacks(s, tray = null) {
  return `<div class="stacks">${DENOMS.map((d) => {
    const n = (s.cash[d] || 0) - (tray?.[d] || 0);
    const inner = `${n ? pile(d, n) : `<span class="pile empty">${note(d)}</span>`}<span class="stack-n">${n}</span>`;
    return tray ? `<button class="stack" data-note="${d}" data-from="wallet" data-k="w${d}" ${n ? '' : 'disabled'} aria-label="${n} notes of $${d}. Move to the tray">${inner}</button>`
      : `<div class="stack" data-d="${d}" aria-label="${n} notes of $${d}">${inner}</div>`;
  }).join('')}</div>`;
}

export function payDialog(s, p, ui) {
  const tray = p.cardOnly || (ui.method === 'card' && s.card !== null && !p.cashOnly) ? {} : ui.tray;
  const inTray = sum(tray);
  const byCard = cardPart(s, p, ui);
  const missing = p.amount - inTray - byCard;
  const choose = s.card !== null && !p.cashOnly && !p.cardOnly;
  const cashUsed = !p.cardOnly && !(choose && ui.method === 'card');
  const short = p.must && E.spendable(s) < p.amount;
  const seg = (id, label) => `<button class="seg" data-act="method" data-m="${id}" data-k="m${id}" aria-pressed="${ui.method === id}">${label}</button>`;
  const only = p.cardOnly ? '<p class="muted">Houses and hotels are paid by card only.</p>' : p.kind === 'bet' ? '<p class="muted">The casino takes cash only.</p>' : '';
  const notes = only + (p.kind === 'loan' && p.data.interest ? `<p class="muted">${usd(p.data.interest)} interest and ${usd(p.amount - p.data.interest)} of the loan. You will still owe ${usd(p.data.after)}.</p>` : '');
  const status = missing > 0 ? `<b class="missing">${usd(missing)} missing</b>` : missing < 0 ? `<b class="ok">${usd(-missing)} change</b>` : '<b class="ok">Exact</b>';

  const raise = short ? `<div class="raise"><h3>Raise money</h3><p>You have ${usd(E.spendable(s))} in cash and on the card. You need ${usd(p.amount)}.</p><div class="actions wrap left">
    ${E.depositHelp(s) ? btn('goToBank', `Go to the nearest bank, take from the deposit (${usd(s.deposit)})`, { cls: 'small primary' }) : ''}</div>
    ${Object.keys(s.props).map(Number).filter((x) => E.canSellBuilding(s, x) || E.canMortgage(s, x)).map((x) => `<div class="raise-row"><span class="dot" style="--c:${GROUPS[BOARD[x].group].color}"></span><span>${BOARD[x].name}</span>${propActions(s, x)}</div>`).join('')}</div>` : '';

  const cashArea = cashUsed ? `<div class="tray ${inTray ? 'has' : ''}" data-drop="tray">
      ${inTray ? DENOMS.filter((d) => tray[d]).map((d) => `<button class="stack" data-note="${d}" data-from="tray" data-k="t${d}" aria-label="${tray[d]} notes of $${d} in the tray. Take back">${pile(d, tray[d])}<span class="stack-n">${tray[d]}</span></button>`).join('') : '<p>Drag banknotes here, or tap them</p>'}</div>
    <div class="tray-status"><span>In the tray <b>${usd(inTray)}</b>${byCard ? ` + card <b>${usd(byCard)}</b>` : ''}</span>${status}</div>
    <div class="grab"><span>Move</span>${[1, 5, 'all'].map((n) => `<button class="seg" data-act="grab" data-n="${n}" data-k="g${n}" aria-pressed="${ui.grab === n}">${n === 'all' ? 'all' : `${n} note${n > 1 ? 's' : ''}`}</button>`).join('')}<span>at a time</span></div>
    <div class="wallet-in" data-drop="wallet">${walletStacks(s, tray)}</div>`
    : `<div class="by-card">${cardWithBalance(s)}${missing > 0 ? `<p class="warn">${usd(missing)} missing on the card.</p>` : ''}</div>`;

  return sheet(PAY_TITLE[p.kind](p.data), `<p class="amount">${usd(p.amount)}</p>${notes}${raise}
    ${choose ? `<div class="segs" role="group" aria-label="Pay with">${seg('cash', 'Cash')}${seg('card', 'Card')}${seg('both', 'Cash + card')}</div>` : ''}
    ${cashArea}
    <div class="actions">${p.must ? '' : btn('cancelPay', 'Cancel')}${btn('pay', `Pay ${usd(p.amount)}`, { cls: 'primary', disabled: missing > 0 })}</div>`, 'pay');
}

export function incomeDialog(s, p) {
  const to = { cash: 'Take the cash', card: 'Put on my card' };
  const places = E.incomePlaces(s, p.amount, p.cashOnly);
  const last = places.includes(s.incomeTo) ? s.incomeTo : places[0];
  const rule = p.cashOnly ? 'The casino pays in cash only.' : s.card === null ? '' : places.length > 1 ? '' : places[0] === 'cash' ? `Under ${usd(INCOME_CASH_BELOW)} is paid in cash only.` : `Over ${usd(INCOME_CARD_ABOVE)} goes on the card only.`;
  const notes = toNotes(p.amount);
  return sheet('You receive money', `<p class="amount plus">+${usd(p.amount)}</p><p class="muted">${p.reason}${rule ? ` ${rule}` : ''}</p>
    <div class="tray has given" id="given">${DENOMS.filter((d) => notes[d]).map((d) => `<span class="stack">${pile(d, notes[d])}<span class="stack-n">${notes[d]}</span></span>`).join('')}</div>
    <div class="actions">${places.map((x) => btn('take', to[x], { cls: x === last ? 'primary' : '', data: `data-to="${x}"`, k: `take${x}` })).join('')}</div>`, 'narrow');
}

export function casinoDialog(s, p, ui) {
  const n = ui.bet.numbers.length;
  const can = E.cash(s) >= BET_MIN; // the casino takes and pays cash only
  const max = Math.min(BET_MAX, Math.floor(E.cash(s) / BET_STEP) * BET_STEP);
  const bet = Math.min(ui.bet.amount, Math.max(BET_MIN, max));
  const r = n ? E.casinoPays(bet, n) : null;
  return sheet('Casino', `<p>${p.sent ? 'You were sent here: the circle counts, without a loan payment. ' : ''}Choose one or more numbers. One die is rolled.</p>
    <div class="faces" role="group" aria-label="Your numbers">${[1, 2, 3, 4, 5, 6].map((x) => `<button class="face" data-act="face" data-n="${x}" data-k="f${x}" aria-pressed="${ui.bet.numbers.includes(x)}">${dieFace(x)}</button>`).join('')}</div>
    <label class="slider">Your bet <b id="bet-value">${usd(bet)}</b><input type="range" id="bet" data-k="bet" min="${BET_MIN}" max="${Math.max(BET_MIN, max)}" step="${BET_STEP}" value="${bet}" ${can ? '' : 'disabled'}></label>
    <div class="odds">${Object.entries(CASINO_MULTIPLIER).map(([k, m]) => `<span class="${Number(k) === n ? 'now' : ''}"><b>${m}×</b>${k} number${k > 1 ? 's' : ''}</span>`).join('')}</div>
    <p id="bet-result" class="${r ? '' : 'muted'}">${betText(bet, n)}</p>${can ? warning(s, bet) : `<p class="warn">You need at least ${usd(BET_MIN)} in cash. The casino takes cash only.</p>`}
    <div class="actions">${btn('leaveCasino', 'Skip')}${btn('bet', `Bet ${usd(bet)}`, { cls: 'primary', disabled: !n || !can })}</div>`);
}
export function betText(bet, n) {
  if (!n) return 'Choose your numbers to see what you can win.';
  const r = E.casinoPays(bet, n);
  return `If you win: ${usd(r.payout)} minus the ${usd(r.fee)} casino fee. You receive <b>${usd(r.receive)}</b>.`;
}

export const resultDialog = (p, rolling) => sheet(rolling ? 'Rolling…' : !p.win ? 'No luck this time' : p.receive > p.bet ? 'You win!' : 'Your number came up', `<div class="big-die ${rolling ? 'rolling' : ''}">${dieFace(rolling || p.rolled)}</div>
  <p class="center">You bet ${usd(p.bet)} on ${p.numbers.join(', ')}.</p>
  ${rolling ? '' : `<p class="center">${p.win ? `Payout ${usd(p.payout)}, casino fee ${usd(p.fee)}. You receive <b>${usd(p.receive)}</b>.` : `The die shows ${p.rolled}. You lose the bet.`}</p>`}
  <div class="actions">${btn('closeResult', p.win ? 'Get the money' : 'Continue', { cls: 'primary', disabled: Boolean(rolling) })}</div>`, 'narrow');

const PLACE = { cash: 'Cash', card: 'Card', deposit: 'Deposit', loan: 'Loan' };
export function bankDialog(s, ui, p = {}) {
  if (p.rescue) {
    const pay = s.stack.findLast((x) => x.type === 'pay');
    return sheet('Bank of Saltmarrow', `<p>You need ${usd(pay.amount)} and have ${usd(E.spendable(s))} in cash and on the card. Take money from your deposit, then go back to pay.</p>
      <div class="bank-top"><div class="card-wrap">${cardWithBalance(s)}</div><div class="bank-side">
      <p class="balance"><span>Cash</span><b>${usd(E.cash(s))}</b></p><p class="balance"><span>Deposit</span><b>${usd(s.deposit)}</b></p></div></div>${transferForm(s, ui, false, true)}
      <div class="actions">${btn('leaveBank', 'Back to the payment', { cls: E.spendable(s) >= pay.amount ? 'primary' : '' })}</div>`);
  }
  if (s.card === null) {
    return sheet('Bank of Saltmarrow', `<p>Open an account and get a debit card. Then you can pay by card, receive money on it, and open a deposit that earns 1% every circle.</p>
      <div class="bank-top"><div class="card-wrap">${bankCard(s.name, undefined, ui.cardDesign)}</div><div class="bank-side"><h3>Choose your card</h3>
      <div class="designs" role="group" aria-label="Card design">${Object.entries(DESIGNS).map(([id, d]) => `<button class="design" data-act="design" data-v="${id}" data-k="design${id}" aria-pressed="${ui.cardDesign === id}" style="--bg:${d.bg};--mid:${d.mid};--low:${d.low}"><i aria-hidden="true"></i>${d.name}</button>`).join('')}</div>
      <p class="muted">Your card number is given when the account opens.</p></div></div>${repayOnly(s, ui)}
      <div class="actions">${btn('leaveBank', 'Leave')}${btn('openCard', 'Open an account, free', { cls: 'primary', data: `data-v="${ui.cardDesign}"` })}</div>`);
  }
  return sheet('Bank of Saltmarrow', `<div class="bank-top"><div class="card-wrap">${cardWithBalance(s)}</div><div class="bank-side">
      <p class="balance"><span>Cash</span><b>${usd(E.cash(s))}</b></p>
      ${s.deposit === null ? `<p>A deposit earns 1% every circle you pay for.</p>${btn('openDeposit', 'Open a deposit', { cls: 'small' })}` : `<p class="balance"><span>Deposit, 1% per circle</span><b>${usd(s.deposit)}</b></p>`}
      <p class="balance"><span>Loan</span><b>${usd(s.loan)}</b></p></div></div>${transferForm(s, ui)}
    <div class="actions">${btn('leaveBank', 'Leave the bank')}</div>`);
}
const repayOnly = (s, ui) => (s.loan ? transferForm(s, ui, true) : '');

// rescue: only out of the deposit, while a payment waits
export function transferForm(s, ui, loanOnly = false, rescue = false) {
  const froms = rescue ? ['deposit'] : loanOnly ? ['cash'] : ['cash', 'card', ...(s.deposit === null ? [] : ['deposit'])];
  const from = froms.includes(ui.move.from) ? ui.move.from : froms[0];
  const tos = (rescue ? ['card', 'cash'] : loanOnly ? ['loan'] : ['cash', 'card', ...(s.deposit === null ? [] : ['deposit']), ...(s.loan ? ['loan'] : [])]).filter((x) => x !== from);
  const to = tos.includes(ui.move.to) ? ui.move.to : tos[0];
  const have = from === 'cash' ? E.cash(s) : s[from];
  const max = to === 'loan' ? Math.min(have, s.loan) : have;
  const seg = (side, x, on) => `<button class="seg" data-act="move-${side}" data-x="${x}" data-k="${side}${x}" aria-pressed="${on}">${PLACE[x]}</button>`;
  return `<div class="transfer" data-from="${from}" data-to="${to}" data-max="${max}"><h3>${loanOnly ? 'Repay the loan early' : 'Move money'}</h3>
    ${loanOnly ? '' : `<div class="transfer-row"><span>From</span><div class="segs">${froms.map((x) => seg('from', x, x === from)).join('')}</div></div>
    <div class="transfer-row"><span>To</span><div class="segs">${tos.map((x) => seg('to', x, x === to)).join('')}</div></div>`}
    <div class="transfer-row"><label for="move-amount">Amount</label><div class="money-in">$<input id="move-amount" data-k="move-amount" inputmode="numeric" autocomplete="off" value="${ui.move.amount}" placeholder="0">
      ${btn('move-max', `Max ${usd(max)}`, { cls: 'small' })}${btn('move', to === 'loan' ? 'Repay' : 'Move', { cls: 'small primary' })}</div></div>
    <p class="muted" id="move-note">${moveNote(s, to, Number(ui.move.amount))}</p></div>`;
}
export function moveNote(s, to, amount) {
  if (to !== 'loan') return '';
  if (!(amount > 0) || amount > s.loan) return `Your next payment is ${usd(E.nextPayment(s).payment)}. Repaying early makes every later payment smaller.`;
  const p = E.instalment(s.loan - amount, s.circles);
  return `You would still owe ${usd(s.loan - amount)}. Next payment: ${usd(p.payment)} instead of ${usd(E.nextPayment(s).payment)}.`;
}

export function overDialog(s) {
  const r = (a, b) => row(a, b);
  return sheet(s.result.won ? 'You win!' : 'Game over', `<p>${s.result.reason}</p><table class="facts"><tbody>
    ${r('Money', usd(E.money(s)))}${r('Properties', Object.keys(s.props).length)}${r('Circles', `${s.circles} of ${CIRCLES}`)}${r('Paid to the bank for the loan', usd(s.stats.loanPaid))}
    ${r('Interest', usd(s.stats.interestPaid))}${r('Rent received', usd(s.stats.rentEarned))}${r('Rent paid', usd(s.stats.rentPaid))}${r('Casino result', `${s.stats.casino < 0 ? '−' : '+'}${usd(Math.abs(s.stats.casino))}`)}${r('Moves', s.turn)}</tbody></table>
    <div class="actions">${btn('newGame', 'New game', { cls: 'primary' })}</div>`, s.result.won ? 'narrow won' : 'narrow');
}

// ---- Dialogs the player opens ----

export const scheduleDialog = (s) => sheet('Payment schedule', s.loan ? `<p>What you will pay if you never repay early and never get sent to the casino.</p><div class="scroll"><table class="facts four"><thead><tr><th>Circle</th><th>Payment</th><th>Interest</th><th>Still owed</th></tr></thead><tbody>
  ${E.schedule(s).map((r) => `<tr><td>${r.circle}</td><td>${usd(r.payment)}</td><td>${usd(r.interest)}</td><td>${usd(r.after)}</td></tr>`).join('')}</tbody></table></div><div class="actions">${btn('close', 'Close')}</div>`
  : `<p>The loan is fully repaid.</p><div class="actions">${btn('close', 'Close')}</div>`);

export const settingsDialog = (speed) => sheet('Animation speed', `<div class="segs">${[['normal', 'Normal'], ['fast', 'Fast'], ['off', 'Off']].map(([id, label]) => `<button class="seg" data-act="speed" data-v="${id}" data-k="sp${id}" aria-pressed="${speed === id}">${label}</button>`).join('')}</div>
  <div class="actions">${btn('close', 'Close')}</div>`, 'narrow');

export const newDialog = () => sheet('Start a new game?', `<p>Your current game will be lost.</p><div class="actions">${btn('close', 'Keep playing')}${btn('newGame', 'New game', { cls: 'primary' })}</div>`, 'narrow');

export const rulesDialog = () => sheet('How to play', `<div class="rules">
  <p>You start with a ${usd(LOAN)} loan and ${START_PROPERTIES} random properties. Travel around the board ${CIRCLES} times and repay it on the way. If you still have money after circle ${CIRCLES}, you win. Repay the whole loan earlier, and you win at once.</p>
  <h3>Loan</h3><p>Every time you pass Start, one circle is completed and a payment is due. The interest is 15% per year, and one circle is one month. On a bank space you can repay any part early, and later payments get smaller.</p>
  <h3>Property</h3><p>On an unowned space you can buy it, or pay the basic rent. On your own space the bank pays you the rent. A whole colour group doubles the rent and lets you build: one house or hotel per turn, paid by card only. Streets of one colour can differ by at most one house: build on the one with the fewest and sell from the one with the most.</p>
  <h3>Paying</h3><p>Drag banknotes from your wallet to the tray, or tap them. The bank gives you change. With a card, you can pay by card or mix both. Money you receive under ${usd(INCOME_CASH_BELOW)} comes in cash, over ${usd(INCOME_CARD_ABOVE)} on the card once you have one; in between you choose.</p>
  <h3>Casino</h3><p>Bet ${usd(BET_MIN)} to ${usd(BET_MAX)} on one or more dice numbers. The casino takes and pays cash only, and keeps 10% of every payout. “Go to casino” counts as a circle without a loan payment, but the interest is added to the loan.</p>
  <h3>Bank</h3><p>Open an account to get a card, then a deposit. It earns 1% every circle you pay for. Money goes onto the deposit only in a bank, never straight from an income.</p>
  <h3>Not enough money?</h3><p>Sell buildings for half of what they cost, or mortgage property for half its price. A mortgaged property earns nothing. Buy it back within ${MORTGAGE_MOVES} moves for 10% more, or the bank takes it. With a deposit, you can also go to the nearest bank and take money from it: your boat moves there. You lose only if all of that is not enough.</p>
  </div><p class="muted">Version ${GAME_VERSION}</p><div class="actions">${btn('close', 'Close', { cls: 'primary' })}</div>`);

export const groupsOwned = (s) => Object.keys(GROUPS).filter((g) => E.ownedIn(s, g).length).map((g) => ({ g, have: E.ownedIn(s, g), all: members(g).length }));
export { btn, buildings, count };
