// The debit card of the invented Bank of Saltmarrow
import { usd } from '../money.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const bankLogo = `<svg class="bank-logo" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#ffd23f"/><path d="M4 24q5-6 10 0t10 0 10 0l3 0a18 18 0 0 1-34 0z" fill="#0f3d4c"/><path d="M20 6l7 13H13z" fill="#0f3d4c"/></svg>`;

// number: saved with the game; games saved before it existed keep the old one
export const bankCard = (name, number = '0000 0000 0000 0036') => `<div class="card" role="img" aria-label="Debit card of the Bank of Saltmarrow, ${esc(name)}">
  <svg class="card-art" viewBox="0 0 320 200" preserveAspectRatio="none" aria-hidden="true">
    <rect width="320" height="200" fill="#0f3d4c"/><path d="M0 120q40-34 80 0t80 0 80 0 80 0v80H0z" fill="#17606f"/>
    <path d="M0 150q40-34 80 0t80 0 80 0 80 0v50H0z" fill="#ff6b4a"/><circle cx="262" cy="52" r="70" fill="#ffd23f" opacity=".14"/></svg>
  <div class="card-top">${bankLogo}<b>Bank of Saltmarrow</b><span>debit</span></div>
  <svg class="card-chip" viewBox="0 0 80 40" aria-hidden="true"><rect x="1" y="4" width="44" height="33" rx="6" fill="#f3cf6b" stroke="#8a6a14"/><path d="M1 15h14v11H1M45 15H31v11h14M15 4v33M31 4v33" stroke="#8a6a14" fill="none"/>
    <path d="M56 12q6 8 0 16M62 8q10 12 0 24M68 4q14 16 0 32" stroke="#fff" stroke-width="2.600" fill="none" stroke-linecap="round"/></svg>
  <div class="card-number">${esc(number)}</div>
  <div class="card-foot"><span>${esc(name)}</span><span>valid 12/29</span></div></div>`;

export const cardWithBalance = (s) => `${bankCard(s.name, s.cardNumber)}<p class="balance"><span>On the card</span><b>${usd(s.card)}</b></p>`;
