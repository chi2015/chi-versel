import * as E from './engine.js';
import { BOARD, GROUPS } from './board.js';
import { CIRCLES, GAME_VERSION, DENOMS, LOAN, START_PROPERTIES } from './constants.js';
import { usd, sum, toNotes } from './money.js';
import { noteSprite, note, pile } from './ui/notes.js';
import { cardWithBalance } from './ui/card.js';
import { propertyReel } from './ui/intro.js';
import { dieFace, icons } from './ui/icons.js';
import { boardHtml, updateBoard, putToken, iconOf, buildings } from './ui/board.js';
import { flyNotes, wait, factor, setSpeed } from './ui/anim.js';
import * as D from './ui/dialogs.js';

const SAVE = 'monopoly-for-one';
const $ = (q, root = document) => root.querySelector(q);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---- Saving ----

const store = {
  read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* the game still works without saving */ } },
};
const valid = (g) => g && g.cash && Array.isArray(g.stack) && Array.isArray(g.todo) && Number.isInteger(g.loan) ? g : null;

let s = valid(store.read(SAVE)); // the game
const prefs = { speed: 'normal', name: '', ...store.read(`${SAVE}-prefs`) };
setSpeed(prefs.speed);

// What is on the screen but not part of the game
const ui = {
  playing: false, extra: null, tab: 'wallet', busy: false, rolling: 0,
  tray: {}, trayFor: '', method: 'cash', grab: 1,
  bet: { numbers: [], amount: 100 }, move: { from: 'cash', to: 'card', amount: '' }, shown: null,
  cardDesign: 'harbour', intro: false, landing: null,
};

// ---- Drawing ----

function setHtml(el, html) {
  if (el.dataset.html === html) return;
  const key = el.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  const scroll = $('.sheet', el)?.scrollTop;
  el.innerHTML = html;
  el.dataset.html = html;
  if (scroll) $('.sheet', el)?.scrollTo(0, scroll);
  if (key) $(`[data-k="${CSS.escape(key)}"]`, el)?.focus({ preventScroll: true });
}

function startScreen() {
  const going = s && s.phase !== 'over';
  return `<main class="start"><div class="fan" aria-hidden="true">${[1, 5, 20, 50, 100, 500].map((d) => note(d)).join('')}</div>
    <h1>Monopoly<br>For One</h1><p>Borrow ${usd(LOAN)} and get ${START_PROPERTIES} random properties. Buy, build and collect rent. Pay the bank back in ${CIRCLES} circles.</p>
    <form id="start-form"><label for="name">Your name, for the bank card</label><input id="name" maxlength="22" autocomplete="off" value="${esc(prefs.name)}" placeholder="Player One">
    <div class="actions">${going ? D.btn('continue', `Continue, circle ${s.circles} of ${CIRCLES}`, { cls: 'primary', k: 'continue', data: 'type="button"' }) : ''}
    <button class="btn ${going ? '' : 'primary'}" data-k="start">New game</button><button type="button" class="btn" data-act="rules">How to play</button></div></form>
    <p class="version">Version ${GAME_VERSION}</p></main>`;
}

const TABS = [['wallet', 'Wallet'], ['loan', 'Loan'], ['card', 'Card'], ['property', 'Property'], ['log', 'Events']];
const gameShell = () => `<div class="game" data-tab="${ui.tab}"><header id="hud"></header>
  <aside class="left"><section class="panel" data-panel="loan" id="loan"></section><section class="panel" data-panel="card" id="card"></section></aside>
  <main class="stage"><div class="board" id="board">${boardHtml()}<div id="center"></div><div id="token">${icons.boat}</div></div></main>
  <nav class="tabs" role="tablist" id="tabs"></nav>
  <aside class="right"><section class="panel" data-panel="property" id="property"></section><section class="panel" data-panel="log" id="log"></section></aside>
  <footer class="panel" data-panel="wallet" id="wallet"></footer></div>`;

// cash on the screen leaves out notes that are still flying into the wallet
const shownCash = () => E.cash(s) - (ui.landing ? sum(ui.landing) : 0);

function drawPanels() {
  const next = E.nextPayment(s);
  const stat = (label, value, cls = '') => `<div class="stat ${cls}"><span>${label}</span><b>${value}</b></div>`;
  setHtml($('#hud'), `<div class="circle"><span>Circle</span><b>${s.circles}<small> / ${CIRCLES}</small></b><i style="--p:${s.circles / CIRCLES}"></i></div>
    ${stat('Cash', usd(shownCash()), 'cash')}${stat('Card', s.card === null ? 'none' : usd(s.card))}${stat('Deposit', s.deposit === null ? 'none' : usd(s.deposit))}
    ${stat('Loan', usd(s.loan), 'owe')}${stat('Next payment', usd(next.payment), 'owe')}
    <div class="menu"><button class="btn small" data-act="rules">Rules</button><button class="btn small" data-act="settings">Speed</button><button class="btn small" data-act="askNew">New game</button></div>`);

  setHtml($('#loan'), `<h2>Loan</h2>${s.loan ? `<p class="balance"><span>You owe</span><b>${usd(s.loan)}</b></p>
    <p class="balance"><span>Next payment</span><b>${usd(next.payment)}</b></p><div class="split" style="--i:${next.interest / next.payment}" aria-hidden="true"><i></i></div>
    <p class="split-text"><span>${usd(next.interest)} interest</span><span>${usd(next.principal)} loan</span></p><p class="muted">${CIRCLES - s.circles} circles left</p>${D.btn('schedule', 'Payment schedule', { cls: 'small' })}` : '<p>The loan is fully repaid.</p>'}`);
  setHtml($('#card'), `<h2>Bank card</h2>${s.card === null ? '<p>No card yet. Open an account on any bank space.</p>' : `${cardWithBalance(s)}${s.deposit === null ? '' : `<p class="balance"><span>Deposit</span><b>${usd(s.deposit)}</b></p>`}`}`);

  const groups = D.groupsOwned(s);
  setHtml($('#property'), `<h2>Your property</h2>${groups.length ? `${groups.map(({ g, have, all }) => `<div class="group"><h3><span class="dot" style="--c:${GROUPS[g].color}"></span>${GROUPS[g].name}<small>${have.length} of ${all}</small></h3>
    ${have.map((pos) => `<div class="prop ${s.props[pos].m ? 'is-mortgaged' : ''}"><button class="link" data-act="space" data-pos="${pos}" data-k="p${pos}">${BOARD[pos].name}</button><span class="prop-b">${buildings(s.props[pos].b)}</span>
      <span class="prop-r">${s.props[pos].m ? `mortgaged, ${s.props[pos].m} moves left` : BOARD[pos].type === 'utility' ? 'dice rent' : usd(E.ownRent(s, pos, 7))}</span><div class="prop-a">${D.propActions(s, pos, true)}</div></div>`).join('')}</div>`).join('')}<p class="muted">Choose a property to sell buildings or mortgage it.</p>`
    : '<p>Nothing yet. Land on an unowned space to buy it.</p>'}`);
  setHtml($('#log'), `<h2>Events</h2><ol>${[...s.log].reverse().map((l) => `<li><span>${l.circle}</span>${l.text}</li>`).join('')}</ol>`);
  setHtml($('#wallet'), `<h2>Wallet <b>${usd(shownCash())}</b></h2>${D.walletStacks(s, null, ui.landing)}`);
  setHtml($('#tabs'), TABS.map(([id, label]) => `<button role="tab" data-act="tab" data-t="${id}" data-k="tab${id}" aria-selected="${ui.tab === id}">${label}</button>`).join(''));
  $('.game').dataset.tab = ui.tab;
}

function drawCenter() {
  const here = BOARD[s.pos];
  const canRoll = s.phase === 'ready' && !s.stack.length && !ui.busy;
  const site = canRoll && Object.keys(s.props).map(Number).some((p) => E.canBuild(s, p));
  const due = canRoll && Object.entries(s.props).filter(([, p]) => p.m && p.m <= 3);
  const dice = ui.rolling || s.dice;
  setHtml($('#center'), `<div class="logo">Monopoly<br>For One</div>
    <div class="dice ${ui.rolling ? 'rolling' : ''}">${dieFace(dice[0])}${dieFace(dice[1])}</div>
    <button class="btn primary big" data-act="roll" data-k="roll" ${canRoll ? '' : 'disabled'}>Roll dice</button>
    <button class="here" data-act="space" data-pos="${s.pos}" data-k="here"><span class="here-c" style="--c:${here.group ? GROUPS[here.group].color : '#14282d'}">${here.type === 'street' ? '' : iconOf(here)}</span><span>You are on<b>${here.name}</b></span></button>
    <p class="hint">${due?.length ? `<strong>${due.map(([p, x]) => `${BOARD[p].name}: ${x.m} move${x.m > 1 ? 's' : ''} left to buy it back`).join('. ')}.</strong>` : site ? `You can build one house or hotel before you roll${s.card === null ? ', paid by card: open one in a bank' : ''}. Open Your property.` : ''}</p>`);
}

const top = () => E.top(s);

function dialogHtml() {
  const e = ui.extra;
  if (e?.type === 'rules') return D.rulesDialog();
  if (e?.type === 'settings') return D.settingsDialog(prefs.speed);
  if (e?.type === 'new') return D.newDialog();
  if (!ui.playing) return '';
  if (e?.type === 'schedule') return D.scheduleDialog(s);
  if (e?.type === 'space') return D.spaceDialog(s, e.pos);
  if (ui.busy) return ui.dieRolling ? D.resultDialog(top(), ui.dieRolling) : '';
  if (s.phase === 'over') return D.overDialog(s);
  const p = top();
  if (!p) return '';
  switch (p.type) {
    case 'buy': return D.buyDialog(s, p);
    case 'pay': return D.payDialog(s, p, ui);
    case 'income': return D.incomeDialog(s, p);
    case 'casino': return D.casinoDialog(s, p, ui);
    case 'casinoResult': return D.resultDialog(p, 0);
    case 'bank': return D.bankDialog(s, ui, p);
    default: return '';
  }
}

function draw() {
  if (!ui.playing) setHtml($('#app'), startScreen());
  else {
    if (!$('.game')) { $('#app').innerHTML = gameShell(); $('#app').dataset.html = ''; putToken($('#board'), $('#token'), s.pos); }
    // A new payment starts with an empty tray
    const p = top();
    const key = p?.type === 'pay' ? `${s.turn}|${p.kind}|${p.amount}|${s.stack.length}` : p?.type === 'income' && s.stack.length > 1 ? ui.trayFor : '';
    if (key !== ui.trayFor) { ui.trayFor = key; ui.tray = {}; ui.method = s.card !== null && !p?.cashOnly ? prefs.method ?? 'cash' : 'cash'; }
    drawPanels();
    drawCenter();
    updateBoard($('#board'), s);
  }
  if (ui.intro && ui.playing) { ui.intro = false; queueMicrotask(showGifts); }
  const html = dialogHtml();
  const kind = html ? `${ui.extra?.type ?? ''}${ui.playing ? `${s.turn}${top()?.type ?? s.phase}${top()?.kind ?? ''}${s.stack.length}` : ''}` : null;
  $('#dialog').classList.toggle('open', Boolean(html));
  for (const el of [$('#app')]) el.inert = Boolean(html);
  setHtml($('#dialog'), html);
  if (kind !== ui.shown) {
    ui.shown = kind;
    if (html) { $('.sheet').scrollTop = 0; $('.sheet').focus({ preventScroll: true }); } else $('[data-act="roll"]')?.focus({ preventScroll: true });
  }
}

let toastTimer;
function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 3200);
}

const save = () => { if (s) store.write(SAVE, s); store.write(`${SAVE}-prefs`, prefs); };
const rect = (q) => { const el = $(q); const r = el?.getBoundingClientRect(); return r?.width ? r : null; };
const walletRect = () => rect('.wallet-in') ?? rect('#wallet .stacks') ?? rect('.stat.cash');
const bankRect = () => rect('.circle') ?? { left: innerWidth / 2, top: 0, width: 1, height: 1 };

// The properties a new game starts with, shown as a reel that stops on each of them
async function showGifts() {
  const given = Object.keys(s.props).map(Number);
  if (!factor() || !given.length) return;
  ui.busy = true;
  draw();
  const dlg = $('#dialog');
  dlg.classList.add('open');
  $('#app').inert = true;
  try { await propertyReel(dlg, given.sort(() => Math.random() - 0.5)); } finally {
    dlg.dataset.html = '';
    ui.busy = false;
    draw();
  }
}

// ---- Actions ----

async function rollDice() {
  const from = s.pos;
  ui.busy = true;
  E.roll(s);
  save();
  if (factor()) for (let i = 0; i < 9; i++) {
    ui.rolling = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
    drawCenter();
    await wait(70);
  }
  ui.rolling = 0;
  drawCenter();
  const steps = s.dice[0] + s.dice[1];
  const board = $('#board');
  const token = $('#token');
  if (factor()) {
    await wait(250);
    for (let i = 1; i <= steps; i++) { putToken(board, token, (from + i) % BOARD.length); await wait(170); }
    if ((from + steps) % BOARD.length !== s.pos) await wait(350);
  }
  putToken(board, token, s.pos); // may have been sent to the casino
  await wait(300);
  ui.busy = false;
}

async function payNow() {
  const p = top();
  const card = D.cardPart(s, p, ui);
  const notes = p.cardOnly || (ui.method === 'card' && s.card !== null && !p.cashOnly) ? {} : { ...ui.tray };
  const trayRect = rect('.tray');
  const change = E.pay(s, { notes, card });
  if (!p.cashOnly && s.card !== null) prefs.method = ui.method;
  save();
  if (sum(notes)) flyNotes(notes, trayRect, bankRect());
  if (sum(change)) { flyNotes(change, bankRect(), trayRect); toast(`Your change: ${usd(sum(change))}`); }
  if (p.kind === 'bet' && factor()) {
    ui.busy = true;
    for (let i = 0; i < 12; i++) { ui.dieRolling = 1 + Math.floor(Math.random() * 6); draw(); await wait(90); }
    ui.dieRolling = 0;
    ui.busy = false;
  }
}

function takeMoney(to) {
  const notes = toNotes(top().amount);
  const from = rect('#given');
  E.takeIncome(s, to);
  save();
  if (to !== 'cash') return;
  // Each note flies to its own stack, which counts it only once it has landed.
  // The notes keep the size they have in the wallet, and fly a little slower.
  ui.landing = { ...notes };
  const size = () => $('#wallet .stack .note')?.getBoundingClientRect().width || 88;
  const target = (d) => rect(`#wallet .stack[data-d="${d}"]`) ?? walletRect() ?? bankRect();
  queueMicrotask(async () => {
    await flyNotes(notes, from, target, { width: size(), keep: true, ms: 900, onLand: (d) => { if (ui.landing) delete ui.landing[d]; draw(); } });
    ui.landing = null;
    draw();
  });
}

function moveNotes(d, from) {
  const inTray = ui.tray[d] || 0;
  const max = from === 'wallet' ? (s.cash[d] || 0) - inTray : inTray;
  const n = ui.grab === 'all' ? max : Math.min(ui.grab, max);
  if (n > 0) ui.tray[d] = inTray + (from === 'wallet' ? n : -n);
}

function newGame(name) {
  prefs.name = name;
  s = E.createGame(name || 'Player One');
  Object.assign(ui, { intro: true, cardDesign: 'harbour', playing: true, extra: null, tab: 'wallet', tray: {}, trayFor: '', bet: { numbers: [], amount: 100 }, move: { from: 'cash', to: 'card', amount: '' } });
  $('#app').innerHTML = '';
}

const actions = {
  continue: () => { ui.playing = true; },
  roll: rollDice,
  rules: () => { ui.extra = { type: 'rules' }; },
  settings: () => { ui.extra = { type: 'settings' }; },
  schedule: () => { ui.extra = { type: 'schedule' }; },
  askNew: () => { ui.extra = { type: 'new' }; },
  close: () => { ui.extra = null; },
  newGame: () => newGame(s.name),
  speed: (d) => { prefs.speed = d.v; setSpeed(d.v); },
  tab: (d) => { ui.tab = d.t; },
  space: (d) => { ui.extra = { type: 'space', pos: Number(d.pos) }; },
  build: (d) => { ui.extra = null; E.build(s, Number(d.pos)); },
  sell: (d) => { ui.extra = null; E.sellBuilding(s, Number(d.pos)); },
  mortgage: (d) => { ui.extra = null; E.mortgage(s, Number(d.pos)); },
  buyback: (d) => { ui.extra = null; E.buyBack(s, Number(d.pos)); },
  buy: () => E.buy(s),
  dontBuy: () => E.dontBuy(s),
  cancelPay: () => E.cancelPay(s),
  goToBank: async () => {
    const need = E.depositHelp(s);
    const from = s.pos;
    E.goToBank(s);
    ui.move = { from: 'deposit', to: 'card', amount: String(need) };
    if (s.pos === from) return;
    save();
    ui.busy = true;
    draw();
    const step = s.pos > from ? 1 : -1;
    if (factor()) for (let p = from + step; p !== s.pos; p += step) { putToken($('#board'), $('#token'), p); await wait(170); }
    putToken($('#board'), $('#token'), s.pos);
    await wait(300);
    ui.busy = false;
  },
  method: (d) => { ui.method = d.m; },
  grab: (d) => { ui.grab = d.n === 'all' ? 'all' : Number(d.n); },
  pay: payNow,
  take: (d) => takeMoney(d.to),
  face: (d) => { const n = Number(d.n); const x = ui.bet.numbers; ui.bet.numbers = x.includes(n) ? x.filter((y) => y !== n) : [...x, n]; },
  bet: () => { ui.bet.amount = Number($('#bet').value); E.placeBet(s, ui.bet.numbers, ui.bet.amount); },
  leaveCasino: () => E.leaveCasino(s),
  closeResult: () => E.closeResult(s),
  design: (d) => { ui.cardDesign = d.v; },
  openCard: (d) => E.openCard(s, d.v),
  openDeposit: () => E.openDeposit(s),
  'move-from': (d) => { ui.move.from = d.x; ui.move.amount = ''; },
  'move-to': (d) => { ui.move.to = d.x; ui.move.amount = ''; },
  'move-max': () => { ui.move.amount = $('.transfer').dataset.max; },
  move: () => { const { from, to } = $('.transfer').dataset; const amount = Number(ui.move.amount); E.transfer(s, from, to, amount); ui.move.amount = ''; },
  leaveBank: () => { E.leaveBank(s); ui.move.amount = ''; },
};

async function act(name, data) {
  if (ui.busy || !actions[name]) return;
  try { await actions[name](data); } catch (err) { ui.busy = false; toast(err.message); }
  save();
  draw();
}

document.addEventListener('click', (e) => {
  const noteBtn = e.target.closest('[data-note]');
  // Pointer users are handled below; a click without a pointer comes from the keyboard or a screen reader
  if (noteBtn) { if (e.detail === 0) { moveNotes(noteBtn.dataset.note, noteBtn.dataset.from); draw(); } return; }
  const el = e.target.closest('[data-act]');
  if (el && !el.disabled) act(el.dataset.act, el.dataset);
});

document.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#name').value.trim();
  if (s && s.phase !== 'over') { prefs.name = name; ui.extra = { type: 'new' }; s.name = name || s.name; } else newGame(name);
  save();
  draw();
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'bet') {
    ui.bet.amount = Number(e.target.value);
    $('#bet-value').textContent = usd(ui.bet.amount);
    $('[data-act="bet"]').textContent = `Bet ${usd(ui.bet.amount)}`;
    $('#bet-result').innerHTML = D.betText(ui.bet.amount, ui.bet.numbers.length);
  }
  if (e.target.id === 'move-amount') {
    ui.move.amount = e.target.value = e.target.value.replace(/\D/g, '').slice(0, 9);
    $('#move-note').textContent = D.moveNote(s, $('.transfer').dataset.to, Number(ui.move.amount));
  }
});
document.addEventListener('change', (e) => { if (e.target.id === 'bet') draw(); });

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ui.extra) { ui.extra = null; draw(); }
  if (e.key === 'Enter' && e.target.id === 'move-amount') act('move', {});
  // Keep the Tab key inside an open dialog
  if (e.key === 'Tab' && $('.sheet')) {
    const all = [...$('.sheet').querySelectorAll('button:not(:disabled), input:not(:disabled)')];
    if (!all.length) return;
    const [first, last] = [all[0], all.at(-1)];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === $('.sheet'))) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

// ---- Dragging banknotes (mouse, touch and pen) ----

let drag = null;
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-note]');
  if (!el || el.disabled || e.button) return;
  drag = { id: e.pointerId, d: el.dataset.note, from: el.dataset.from, x: e.clientX, y: e.clientY, ghost: null };
  e.preventDefault();
});
document.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    const max = drag.from === 'wallet' ? (s.cash[drag.d] || 0) - (ui.tray[drag.d] || 0) : ui.tray[drag.d];
    const n = ui.grab === 'all' ? max : Math.min(ui.grab, max);
    drag.ghost = document.createElement('div');
    drag.ghost.className = 'ghost';
    drag.ghost.innerHTML = `${pile(drag.d, n)}${n > 1 ? `<span class="stack-n">${n}</span>` : ''}`;
    document.body.append(drag.ghost);
  }
  drag.ghost.style.transform = `translate(${e.clientX - 55}px, ${e.clientY - 34}px) rotate(-4deg)`;
  const over = dropAt(e);
  document.querySelectorAll('[data-drop]').forEach((z) => z.classList.toggle('over', z === over && z.dataset.drop !== drag.from));
});
const dropAt = (e) => document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest('[data-drop]')).find(Boolean) ?? null;
function endDrag(e, cancelled) {
  if (!drag || e.pointerId !== drag.id) return;
  const { ghost, d, from } = drag;
  drag = null;
  ghost?.remove();
  document.querySelectorAll('.over').forEach((z) => z.classList.remove('over'));
  if (cancelled) return;
  if (!ghost || (dropAt(e) && dropAt(e).dataset.drop !== from)) moveNotes(d, from);
  draw();
}
document.addEventListener('pointerup', (e) => endDrag(e, false));
document.addEventListener('pointercancel', (e) => endDrag(e, true));

$('#sprite').innerHTML = noteSprite();
draw();
