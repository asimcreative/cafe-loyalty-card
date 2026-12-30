// Counter screen: staff find a card by phone number, add a stamp for the visit and give free items.
import { get, customer, byPhone, digits, validPhone, eventsOf, recentStamp, addStamp, redeem, removeEvent, addCustomer } from './store.js';
import { cardFor, statusFor } from './data.js';
import { icon } from './icons.js';
import { $, esc, money, showPhone, plural, time, when, ago, initials, chip, toast, play, soundButton, wireSound, stampCard } from './ui.js';

let root = null;
let query = '';
let selectedId = null;
let joining = false;
let warning = false;

const isNameSearch = (q) => /[a-z]/i.test(q);
// Show typed numbers as 0300-0000001 so staff can read them back to the customer.
function formatQuery(q) {
  if (isNameSearch(q)) return q;
  const d = digits(q).slice(0, 11);
  return d.length > 4 ? `${d.slice(0, 4)}-${d.slice(4)}` : d;
}

function matches() {
  const s = get();
  const q = query.trim();
  if (!q) {
    const last = new Map();
    for (const e of s.events) if (e.type === 'stamp') last.set(e.customerId, Math.max(last.get(e.customerId) || 0, e.at));
    return [...last.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id]) => customer(id)).filter(Boolean);
  }
  if (isNameSearch(q)) {
    const low = q.toLowerCase();
    return s.customers.filter((c) => c.name.toLowerCase().includes(low)).slice(0, 8);
  }
  const d = digits(q);
  return s.customers.filter((c) => c.phone.includes(d)).sort((a, b) => a.phone.indexOf(d) - b.phone.indexOf(d) || a.name.localeCompare(b.name)).slice(0, 8);
}

function setQuery(q) {
  query = formatQuery(q);
  const input = $('#phone-input', root);
  if (input.value !== query) input.value = query;
  warning = false;
  const d = digits(query);
  const exact = !isNameSearch(query) && d.length === 11 ? byPhone(d) : null;
  selectedId = exact ? exact.id : null;
  joining = !isNameSearch(query) && d.length === 11 && !exact;
  draw();
}

function pick(id) {
  const c = customer(id);
  if (!c) return;
  selectedId = id;
  joining = false;
  warning = false;
  query = showPhone(c.phone);
  $('#phone-input', root).value = query;
  draw();
}

const frame = () => `<div class="page">
  <div class="page-head">
    <div><h1>Counter</h1><p class="muted" id="today-sum"></p></div>
    <div class="head-actions">${soundButton()}</div>
  </div>
  <div class="counter-grid">
    <section class="panel lookup" aria-labelledby="lookup-h">
      <div class="row"><h2 id="lookup-h">Find a card</h2><button type="button" class="btn-link" id="new-customer">${icon('plus')}<span>New customer</span></button></div>
      <label class="label" for="phone-input">Phone number or name</label>
      <div class="phone-field">${icon('search')}<input id="phone-input" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="0300-0000000"><button type="button" class="icon-btn" id="clear-input" aria-label="Clear the number">${icon('x')}</button></div>
      <div class="keypad" role="group" aria-label="Number pad">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-key="${n}">${n}</button>`).join('')}
        <button type="button" data-key="clear" class="key-soft">Clear</button><button type="button" data-key="0">0</button><button type="button" data-key="back" class="key-soft" aria-label="Delete last digit">${icon('back')}</button>
      </div>
      <h3 class="list-h" id="matches-h"></h3>
      <ul class="matches" id="matches"></ul>
    </section>
    <section class="panel detail" id="detail" aria-live="polite"></section>
    <section class="panel today" aria-labelledby="today-h">
      <div class="row"><h2 id="today-h">Today</h2><span class="count" id="today-count"></span></div>
      <ul class="feed" id="today-list"></ul>
    </section>
  </div>
</div>`;

function drawMatches() {
  const list = matches();
  const N = get().settings.stampsNeeded;
  $('#matches-h', root).textContent = query.trim() ? (list.length ? `${plural(list.length, 'match', 'matches')}` : 'No card found') : 'Recent visitors';
  $('#matches', root).innerHTML = list.length
    ? list.map((c) => {
      const card = cardFor(get(), c.id);
      return `<li><button type="button" class="match${c.id === selectedId ? ' is-on' : ''}" data-pick="${c.id}"><span class="avatar">${initials(c.name)}</span><span class="m-main"><b>${esc(c.name)}</b><small>${showPhone(c.phone)}</small></span><span class="m-side">${card.ready ? `<span class="mini-ready">${icon('gift')}Free</span>` : `${card.filled}/${N}`}</span></button></li>`;
    }).join('')
    : `<li class="match-empty">${joining ? 'This number has no card yet. Add it on the right.' : 'Check the number, or tap New customer.'}</li>`;
}

function drawDetail() {
  const box = $('#detail', root);
  const keep = { amount: $('#bill-amount', box)?.value, name: $('#join-name', box)?.value, phone: $('#join-phone', box)?.value, note: $('#join-note', box)?.value, focus: document.activeElement?.id };
  const s = get();
  const c = selectedId && customer(selectedId);
  if (c) box.innerHTML = cardView(s, c);
  else if (joining) box.innerHTML = joinView();
  else box.innerHTML = emptyView();
  if ($('#bill-amount', box) && keep.amount) $('#bill-amount', box).value = keep.amount;
  if ($('#join-name', box) && keep.name) $('#join-name', box).value = keep.name;
  if ($('#join-phone', box) && keep.phone && !digits(query)) $('#join-phone', box).value = keep.phone;
  if ($('#join-note', box) && keep.note) $('#join-note', box).value = keep.note;
  if (keep.focus && $(`#${keep.focus}`, box)) $(`#${keep.focus}`, box).focus();
}

function emptyView() {
  const typing = digits(query).length > 0 && !isNameSearch(query);
  return `<div class="empty">
    <span class="empty-art">${icon('stamp')}</span>
    <h2>${typing ? 'Keep typing the number' : 'Open a card'}</h2>
    <p class="muted">${typing ? `${11 - digits(query).length} more digits, or tap a name in the list.` : 'Type the customer\'s phone number on the pad or tap a name. New customers can join in a few seconds.'}</p>
    ${typing ? '' : '<button type="button" class="btn btn-ghost" data-try="03000000002">Try 0300-0000002</button>'}
  </div>`;
}

function joinView() {
  const d = digits(query);
  return `<form class="join" id="join-form" novalidate>
    <div class="d-head"><span class="avatar lg avatar-new">${icon('plus')}</span><div class="grow"><h2>New card</h2><p class="muted">${d.length === 11 ? `No card for ${showPhone(d)} yet.` : 'Add a customer to the loyalty card.'}</p></div></div>
    <div class="field"><label class="label" for="join-phone">Mobile number</label><input id="join-phone" type="tel" inputmode="numeric" autocomplete="off" value="${d.length === 11 ? showPhone(d) : ''}" placeholder="0300-0000000"></div>
    <div class="field"><label class="label" for="join-name">Customer name</label><input id="join-name" type="text" autocomplete="off" placeholder="For example Ayesha Khan"></div>
    <div class="field"><label class="label" for="join-note">Note for staff <span class="muted">(optional)</span></label><input id="join-note" type="text" autocomplete="off" placeholder="For example oat milk"></div>
    <label class="check"><input type="checkbox" id="join-stamp" checked><span>Add the first stamp for today's visit</span></label>
    <p class="form-error" id="join-error" role="alert"></p>
    <div class="btn-row"><button type="submit" class="btn btn-primary btn-xl" id="join-btn">${icon('check')}<span>Join and open card</span></button><button type="button" class="btn btn-ghost" id="join-cancel">Cancel</button></div>
  </form>`;
}

function cardView(s, c) {
  const card = cardFor(s, c.id);
  const status = statusFor(s, c, card);
  const events = eventsOf(c.id);
  const recent = recentStamp(c.id);
  const latest = events[0];
  const warn = warning && recent ? `<div class="warn" role="alert">${icon('alert')}<div class="grow"><b>Already stamped ${ago(recent)}</b><p>The card rule is one stamp per visit. Add another only if this is a new visit.</p></div><div class="btn-row"><button type="button" class="btn btn-primary" id="add-anyway">Add anyway</button><button type="button" class="btn btn-ghost" id="cancel-warn">Cancel</button></div></div>` : '';
  return `<div class="d-head"><span class="avatar lg">${initials(c.name)}</span><div class="grow"><h2>${esc(c.name)}</h2><p class="muted">${showPhone(c.phone)} · joined ${when(c.joinedAt)}</p></div>${chip(status)}</div>
  ${c.note ? `<p class="note">${icon('edit')}<span>${esc(c.note)}</span></p>` : ''}
  ${stampCard({ settings: s.settings, customer: c, card })}
  ${card.ready ? `<div class="reward-bar">${icon('gift')}<div class="grow"><b>Free item ready</b><p>${esc(s.settings.reward)}</p></div><button type="button" class="btn btn-reward" id="redeem">${icon('check')}<span>Give free item</span></button></div>` : ''}
  ${warn}
  <div class="stamp-row">
    <div class="field"><label class="label" for="bill-amount">Bill <span class="muted">(optional)</span></label><div class="money-field"><span>${esc(s.settings.currency)}</span><input id="bill-amount" type="number" inputmode="numeric" min="0" step="10" placeholder="0"></div></div>
    <button type="button" class="btn btn-primary btn-xl" id="add-stamp">${icon('stamp')}<span>Add stamp</span></button>
  </div>
  <dl class="d-stats">
    <div><dt>Visits</dt><dd>${card.stamps}</dd></div>
    <div><dt>Free items</dt><dd>${card.redeemed}</dd></div>
    <div><dt>Last visit</dt><dd>${card.lastVisit ? ago(card.lastVisit) : 'none yet'}</dd></div>
    <div><dt>Spend noted</dt><dd>${money(card.spend, s.settings)}</dd></div>
  </dl>
  <div class="row"><h3>Recent activity</h3><a class="btn-link" href="#/card?phone=${showPhone(c.phone)}">${icon('open')}<span>Customer card</span></a></div>
  <ul class="history">${events.slice(0, 5).map((e) => `<li>${e.type === 'stamp' ? `<span class="h-ico">${icon('cup')}</span><span class="grow">Stamp${e.amount ? ` · ${money(e.amount, s.settings)}` : ''}</span>` : `<span class="h-ico h-gift">${icon('gift')}</span><span class="grow">Free item given</span>`}<span class="muted small">${when(e.at)}</span>${e === latest ? `<button type="button" class="btn-link small" data-remove="${e.id}" aria-label="Remove this ${e.type === 'stamp' ? 'stamp' : 'free item'}">${icon('undo')}<span>Remove</span></button>` : ''}</li>`).join('') || '<li class="muted">No visits yet.</li>'}</ul>`;
}

function drawToday() {
  const s = get();
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const today = s.events.filter((e) => e.at >= start.getTime()).sort((a, b) => b.at - a.at);
  const stamps = today.filter((e) => e.type === 'stamp');
  const gifts = today.length - stamps.length;
  const joined = s.customers.filter((c) => c.joinedAt >= start.getTime()).length;
  const spend = stamps.reduce((n, e) => n + (e.amount || 0), 0);
  $('#today-sum', root).textContent = `Today: ${plural(stamps.length, 'stamp')} · ${plural(gifts, 'free item')} given · ${plural(joined, 'new member')} · ${money(spend, s.settings)} noted`;
  $('#today-count', root).textContent = today.length ? String(today.length) : '';
  $('#today-list', root).innerHTML = today.length
    ? today.slice(0, 12).map((e) => {
      const c = customer(e.customerId);
      if (!c) return '';
      return `<li><button type="button" class="feed-item" data-pick="${c.id}"><span class="f-ico${e.type === 'redeem' ? ' h-gift' : ''}">${icon(e.type === 'redeem' ? 'gift' : 'cup')}</span><span class="grow"><b>${esc(c.name)}</b><small>${e.type === 'redeem' ? 'Free item given' : `Stamp${e.amount ? ` · ${money(e.amount, s.settings)}` : ''}`}</small></span><span class="muted small">${time(e.at)}</span></button></li>`;
    }).join('')
    : `<li class="feed-empty">${icon('clock')}<span>No stamps yet today. The first visit will show here.</span></li>`;
}

function draw() {
  if (selectedId && !customer(selectedId)) selectedId = null;
  drawMatches();
  drawDetail();
  drawToday();
}

function doStamp(c) {
  const amount = $('#bill-amount', root)?.value;
  const before = cardFor(get(), c.id);
  const e = addStamp(c.id, amount);
  if (!e) return;
  warning = false;
  const bill = $('#bill-amount', root);
  if (bill) bill.value = '';
  draw();
  const after = cardFor(get(), c.id);
  if (after.ready > before.ready) {
    play('reward');
    toast(`Card full: ${c.name} has a free item`, { label: 'Undo', run: () => removeEvent(e.id) });
  } else {
    play('stamp');
    toast(`Stamp added for ${c.name}`, { label: 'Undo', run: () => removeEvent(e.id) });
  }
}

function onClick(ev) {
  const t = ev.target.closest('button, a');
  if (!t || !root.contains(t)) return;
  const input = $('#phone-input', root);
  if (t.dataset.key) {
    const k = t.dataset.key;
    const d = isNameSearch(query) ? '' : digits(query);
    if (k === 'clear') setQuery('');
    else if (k === 'back') setQuery(d.slice(0, -1));
    else if (d.length < 11) setQuery(d + k);
    return;
  }
  if (t.dataset.pick) return pick(t.dataset.pick);
  if (t.dataset.try) { setQuery(t.dataset.try); return; }
  if (t.dataset.remove) {
    const e = get().events.find((x) => x.id === t.dataset.remove);
    if (e && confirm(`Remove this ${e.type === 'stamp' ? 'stamp' : 'free item'}? Use this to fix a mistake.`)) { removeEvent(e.id); toast(e.type === 'stamp' ? 'Stamp removed' : 'Free item removed'); }
    return;
  }
  const c = selectedId && customer(selectedId);
  switch (t.id) {
    case 'clear-input': setQuery(''); input.focus(); break;
    case 'new-customer': selectedId = null; joining = true; draw(); $('#join-phone', root)?.focus(); break;
    case 'join-cancel': joining = false; setQuery(''); break;
    case 'add-stamp':
      if (!c) break;
      if (recentStamp(c.id)) { warning = true; drawDetail(); $('#add-anyway', root)?.focus(); } else doStamp(c);
      break;
    case 'add-anyway': if (c) doStamp(c); break;
    case 'cancel-warn': warning = false; drawDetail(); break;
    case 'redeem': {
      if (!c) break;
      const e = redeem(c.id);
      if (e) { play('reward'); draw(); toast(`Free item given to ${c.name}`, { label: 'Undo', run: () => removeEvent(e.id) }); }
      break;
    }
    default:
  }
}

function onSubmit(ev) {
  if (ev.target.id !== 'join-form') return;
  ev.preventDefault();
  const res = addCustomer({ name: $('#join-name', root).value, phone: $('#join-phone', root).value, note: $('#join-note', root).value });
  if (res.error) { $('#join-error', root).textContent = res.error; return; }
  const first = $('#join-stamp', root).checked;
  joining = false;
  selectedId = res.customer.id;
  query = showPhone(res.customer.phone);
  $('#phone-input', root).value = query;
  if (first) addStamp(res.customer.id, 0);
  draw();
  play('stamp');
  toast(first ? `${res.customer.name} joined with the first stamp` : `${res.customer.name} joined`);
}

export default {
  mount(el, params) {
    root = el;
    el.innerHTML = frame();
    query = ''; selectedId = null; joining = false; warning = false;
    const input = $('#phone-input', el);
    input.addEventListener('input', () => setQuery(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const list = matches();
      if (list.length === 1 || (list.length && query.trim())) pick(list[0].id);
    });
    el.addEventListener('click', onClick);
    el.addEventListener('submit', onSubmit);
    wireSound(el);
    const phone = params.get('phone');
    if (phone && validPhone(phone)) setQuery(phone); else draw();
  },
  update() { if (root) draw(); },
  unmount() { root = null; },
};

