// Customer card screen: what a customer sees on their phone. Mobile first, large text and buttons.
import { get, byPhone, digits, validPhone, eventsOf } from './store.js';
import { cardFor } from './data.js';
import { icon } from './icons.js';
import { $, esc, money, showPhone, plural, when, stampCard } from './ui.js';

let root = null;
let phone = '';
let wasReady = null;
let notFound = '';

function findView() {
  const s = get();
  return `<div class="phone-page">
  <div class="find">
    <span class="find-art">${icon('cup')}</span>
    <p class="eyebrow">${esc(s.settings.cafeName)}</p>
    <h1>Your loyalty card</h1>
    <p class="muted">Enter the mobile number you gave at the counter to see your stamps.</p>
    <form id="find-form" class="find-form" novalidate>
      <label class="label" for="find-phone">Mobile number</label>
      <input id="find-phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="0300-0000000" value="${esc(notFound)}">
      <p class="form-error" role="alert">${notFound ? (validPhone(notFound) ? 'No card for this number yet. Ask at the counter to join, it takes a few seconds.' : 'Enter the 11 digit mobile number, for example 0300-0000000.') : ''}</p>
      <button type="submit" class="btn btn-primary btn-xl btn-block" id="find-card">${icon('arrow')}<span>Open my card</span></button>
    </form>
    <p class="muted small find-tip">Try 0300-0000001 in this demo.</p>
  </div>
</div>`;
}

function cardView(c) {
  const s = get();
  const card = cardFor(s, c.id);
  const events = eventsOf(c.id).slice(0, 8);
  const first = c.name.split(' ')[0];
  const justReady = wasReady === false && card.ready > 0;
  wasReady = card.ready > 0;
  const message = card.ready
    ? `<div class="ready-banner${justReady ? ' pop-in' : ''}" role="status">${icon('gift')}<div><b>Your free item is ready</b><p>${esc(s.settings.reward[0].toUpperCase() + s.settings.reward.slice(1))}. Show this screen at the counter.</p></div></div>`
    : `<div class="progress-msg" role="status"><span class="pm-ico">${icon('gift')}</span><div class="grow"><small>Next free item</small><b>${esc(s.settings.reward[0].toUpperCase() + s.settings.reward.slice(1))}</b><div class="progress" aria-hidden="true"><span style="width:${(card.filled / card.N) * 100}%"></span></div></div><span class="pm-left"><b>${card.toNext}</b>to go</span></div>`;
  return `<div class="phone-page">
  <p class="eyebrow">${esc(s.settings.cafeName)}</p>
  <h1 class="hello">Hi ${esc(first)}</h1>
  ${stampCard({ settings: s.settings, customer: c, card, size: 'big', key: 'cust-' + c.id })}
  ${message}
  <section class="show-box" aria-label="Show this at the counter">
    <span class="show-ico">${icon('phone')}</span>
    <div><small>Say this number at the counter</small><b>${showPhone(c.phone)}</b></div>
  </section>
  <dl class="mini-stats">
    <div><dt>Visits</dt><dd>${card.stamps}</dd></div>
    <div><dt>Free items</dt><dd>${card.redeemed}</dd></div>
    <div><dt>Member since</dt><dd>${when(c.joinedAt)}</dd></div>
  </dl>
  <section class="visits">
    <h2>Your visits</h2>
    <ul>${events.map((e) => `<li><span class="h-ico${e.type === 'redeem' ? ' h-gift' : ''}">${icon(e.type === 'redeem' ? 'gift' : 'cupFill')}</span><span class="grow">${e.type === 'redeem' ? 'Free item' : `Stamp${e.amount ? ` <span class="muted">· ${money(e.amount, s.settings)}</span>` : ''}`}</span><span class="muted">${when(e.at)}</span></li>`).join('') || '<li class="muted">No visits yet.</li>'}</ul>
  </section>
  <section class="rules">
    <h2>How it works</h2>
    <ol>
      <li>Get one stamp each time you visit. Give your number at the counter.</li>
      <li>Collect ${card.N} stamps and get ${esc(s.settings.reward)} free.</li>
      <li>Your card starts again after the free item. Extra stamps carry over.</li>
    </ol>
  </section>
  <a class="btn-link other" href="#/card">${icon('reset')}<span>Not you? Open another card</span></a>
</div>`;
}

function draw() {
  const c = phone && byPhone(phone);
  if (!c) { wasReady = null; root.innerHTML = findView(); return; }
  root.innerHTML = cardView(c);
}

export default {
  mount(el, params) {
    root = el;
    wasReady = null;
    notFound = '';
    phone = digits(params.get('phone'));
    if (phone && !byPhone(phone)) { notFound = showPhone(phone); phone = ''; }
    el.addEventListener('submit', (ev) => {
      if (ev.target.id !== 'find-form') return;
      ev.preventDefault();
      const value = $('#find-phone', el).value;
      const d = digits(value);
      if (validPhone(d) && byPhone(d)) { location.hash = `#/card?phone=${showPhone(d)}`; return; }
      notFound = value;
      draw();
      $('#find-phone', el).focus();
    });
    draw();
  },
  update() { if (root) draw(); },
  unmount() { root = null; },
};
