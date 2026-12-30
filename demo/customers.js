// Customers screen: every card with search, filters and sorting. Edit or remove a customer, download a CSV.
import { get, customer, eventsOf, addCustomer, updateCustomer, deleteCustomer } from './store.js';
import { cardFor, statusFor, visitsSince, isRegular, isLapsed, DAY } from './data.js';
import { icon } from './icons.js';
import { $, esc, money, showPhone, plural, when, ago, initials, chip, toast, stampCard } from './ui.js';

let root = null;
let search = '';
let filter = 'all';
let sort = 'recent';
let openId = null; // a customer id, 'new' for the add form, or null

const FILTERS = [
  ['all', 'All'],
  ['ready', 'Free item ready'],
  ['regular', 'Regulars'],
  ['close', 'One visit away'],
  ['new', 'New'],
  ['lapsed', 'Not seen lately'],
];

function rows() {
  const s = get();
  const now = Date.now();
  return s.customers.map((c) => {
    const card = cardFor(s, c.id);
    return { c, card, status: statusFor(s, c, card, now), v30: visitsSince(s, c.id, now - 30 * DAY), regular: isRegular(s, c, now), lapsed: isLapsed(s, card, now), fresh: now - c.joinedAt < s.settings.newDays * DAY };
  });
}
const test = {
  all: () => true,
  ready: (r) => r.card.ready > 0,
  regular: (r) => r.regular,
  close: (r) => !r.card.ready && r.card.toNext === 1,
  new: (r) => r.fresh,
  lapsed: (r) => r.lapsed,
};
const SORTS = {
  recent: (a, b) => b.card.lastVisit - a.card.lastVisit,
  v30: (a, b) => b.v30 - a.v30 || b.card.lastVisit - a.card.lastVisit,
  card: (a, b) => b.card.current - a.card.current || b.card.lastVisit - a.card.lastVisit,
  name: (a, b) => a.c.name.localeCompare(b.c.name),
};

const frame = () => `<div class="page">
  <div class="page-head">
    <div><h1>Customers</h1><p class="muted" id="cust-sum"></p></div>
    <div class="head-actions">
      <button type="button" class="btn btn-ghost" id="export-csv">${icon('download')}<span>Download CSV</span></button>
      <button type="button" class="btn btn-primary" id="add-customer">${icon('plus')}<span>Add customer</span></button>
    </div>
  </div>
  <div class="toolbar">
    <div class="search-field">${icon('search')}<label class="sr-only" for="cust-search">Search by name or phone</label><input id="cust-search" type="search" placeholder="Search by name or phone" autocomplete="off"></div>
    <div class="filters" role="group" aria-label="Filter customers" id="filters"></div>
    <div class="sort"><label for="cust-sort" class="label-inline">Sort</label><select id="cust-sort"><option value="recent">Last visit</option><option value="v30">Visits in 30 days</option><option value="card">Stamps on card</option><option value="name">Name</option></select></div>
  </div>
  <div class="cust-grid">
    <section class="panel table-panel" aria-label="Customer list"><div class="table-wrap" id="cust-table"></div></section>
    <aside class="panel cust-panel" id="cust-panel" aria-live="polite"></aside>
  </div>
</div>`;

function drawSummary(all) {
  const s = get();
  const ready = all.filter(test.ready).reduce((n, r) => n + r.card.ready, 0);
  $('#cust-sum', root).textContent = `${plural(all.length, 'card')} · ${plural(all.filter(test.regular).length, 'regular')} · ${plural(ready, 'free item')} waiting · ${s.settings.stampsNeeded} stamps for a free item`;
  $('#filters', root).innerHTML = FILTERS.map(([k, label]) => `<button type="button" class="fchip" data-filter="${k}" aria-pressed="${k === filter}">${label}<span>${all.filter(test[k]).length}</span></button>`).join('');
}

function drawTable(all) {
  const s = get();
  const q = search.trim().toLowerCase();
  const d = q.replace(/\D/g, '');
  const list = all.filter(test[filter]).filter((r) => !q || r.c.name.toLowerCase().includes(q) || (d && r.c.phone.includes(d))).sort(SORTS[sort]);
  if (!list.length) {
    $('#cust-table', root).innerHTML = `<div class="empty small-empty"><span class="empty-art">${icon('search')}</span><h2>No customers match</h2><p class="muted">Try another name or number, or pick a different filter.</p></div>`;
    return;
  }
  $('#cust-table', root).innerHTML = `<table class="table">
  <thead><tr><th scope="col">Customer</th><th scope="col">Card</th><th scope="col" class="num" title="Visits in the last 30 days">30 days</th><th scope="col" class="num">All visits</th><th scope="col">Last visit</th><th scope="col" class="num">Spend noted</th><th scope="col">Status</th></tr></thead>
  <tbody>${list.map((r) => `<tr data-row="${r.c.id}"${r.c.id === openId ? ' class="is-on"' : ''}>
    <td><button type="button" class="who" data-open="${r.c.id}"><span class="avatar sm">${initials(r.c.name)}</span><span><b>${esc(r.c.name)}</b><small>${showPhone(r.c.phone)}</small></span></button></td>
    <td><span class="mini-card" title="${r.card.filled} of ${r.card.N} stamps"><span class="mini-bar"><span style="width:${(r.card.filled / r.card.N) * 100}%"></span></span>${r.card.filled}/${r.card.N}</span></td>
    <td class="num">${r.v30}</td><td class="num">${r.card.stamps}</td>
    <td>${when(r.card.lastVisit)}</td><td class="num">${money(r.card.spend, s.settings)}</td>
    <td>${chip(r.status)}</td></tr>`).join('')}</tbody></table>
  <p class="table-foot muted small">Showing ${plural(list.length, 'customer')}${list.length !== all.length ? ` of ${all.length}` : ''}.</p>`;
}

function formHtml(c) {
  return `<form id="cust-form" class="cust-form" novalidate>
    <div class="field"><label class="label" for="edit-name">Name</label><input id="edit-name" type="text" value="${esc(c?.name || '')}" autocomplete="off"></div>
    <div class="field"><label class="label" for="edit-phone">Mobile number</label><input id="edit-phone" type="tel" inputmode="numeric" value="${c ? showPhone(c.phone) : ''}" placeholder="0300-0000000" autocomplete="off"></div>
    <div class="field"><label class="label" for="edit-note">Note for staff</label><input id="edit-note" type="text" value="${esc(c?.note || '')}" placeholder="Optional" autocomplete="off"></div>
    <p class="form-error" id="cust-error" role="alert"></p>
    <div class="btn-row"><button type="submit" class="btn btn-primary" id="save-customer">${icon('check')}<span>${c ? 'Save changes' : 'Add customer'}</span></button>${c ? '' : '<button type="button" class="btn btn-ghost" id="close-panel">Cancel</button>'}</div>
  </form>`;
}

function drawPanel() {
  const box = $('#cust-panel', root);
  const s = get();
  if (openId === 'new') {
    box.innerHTML = `<div class="panel-head"><h2>Add customer</h2><button type="button" class="icon-btn" id="close-panel" aria-label="Close">${icon('x')}</button></div><p class="muted small">Staff can also add customers at the counter while they stamp.</p>${formHtml(null)}`;
    return;
  }
  const c = openId && customer(openId);
  if (!c) {
    openId = null;
    const all = rows();
    const top = [...all].sort(SORTS.v30).slice(0, 3);
    box.innerHTML = `<div class="panel-hint"><span class="empty-art">${icon('users')}</span><h2>Pick a customer</h2><p class="muted">See their card, edit their name or number, or remove them.</p></div>
    <h3 class="list-h">Most visits in the last 30 days</h3><ul class="top-mini">${top.map((r) => `<li><button type="button" class="match" data-open="${r.c.id}"><span class="avatar">${initials(r.c.name)}</span><span class="m-main"><b>${esc(r.c.name)}</b><small>${plural(r.v30, 'visit')}</small></span><span class="m-side">${r.card.filled}/${r.card.N}</span></button></li>`).join('')}</ul>`;
    return;
  }
  const card = cardFor(s, c.id);
  const events = eventsOf(c.id);
  box.innerHTML = `<div class="panel-head"><div class="d-head"><span class="avatar lg">${initials(c.name)}</span><div><h2>${esc(c.name)}</h2><p class="muted small">Joined ${when(c.joinedAt)} · last visit ${ago(card.lastVisit)}</p></div></div><button type="button" class="icon-btn" id="close-panel" aria-label="Close">${icon('x')}</button></div>
  ${stampCard({ settings: s.settings, customer: c, card, size: 'small', key: 'list-' + c.id })}
  <div class="btn-row links"><a class="btn btn-ghost" href="#/counter?phone=${showPhone(c.phone)}">${icon('counter')}<span>At counter</span></a><a class="btn btn-ghost" href="#/card?phone=${showPhone(c.phone)}">${icon('card')}<span>Customer card</span></a></div>
  <dl class="d-stats three"><div><dt>All visits</dt><dd>${card.stamps}</dd></div><div><dt>Free items used</dt><dd>${card.redeemed}</dd></div><div><dt>Spend noted</dt><dd>${money(card.spend, s.settings)}</dd></div></dl>
  <h3>Details</h3>
  ${formHtml(c)}
  <h3>History</h3>
  <ul class="history">${events.slice(0, 6).map((e) => `<li><span class="h-ico${e.type === 'redeem' ? ' h-gift' : ''}">${icon(e.type === 'redeem' ? 'gift' : 'cup')}</span><span class="grow">${e.type === 'redeem' ? 'Free item given' : `Stamp${e.amount ? ` · ${money(e.amount, s.settings)}` : ''}`}</span><span class="muted small">${when(e.at)}</span></li>`).join('') || '<li class="muted">No visits yet.</li>'}</ul>
  ${events.length > 6 ? `<p class="muted small">and ${plural(events.length - 6, 'older entry', 'older entries')}</p>` : ''}
  <button type="button" class="btn btn-danger-text" id="delete-customer">${icon('trash')}<span>Remove customer</span></button>`;
}

function draw() {
  const all = rows();
  drawSummary(all);
  drawTable(all);
  const active = document.activeElement;
  const editing = active && root.querySelector('#cust-form')?.contains(active);
  if (!editing) drawPanel();
}

function csv() {
  const s = get();
  const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const head = ['Name', 'Phone', 'Joined', 'All visits', 'Visits in 30 days', 'Stamps on card', 'Free items ready', 'Free items used', 'Last visit', `Spend noted (${s.settings.currency})`, 'Note'];
  const lines = rows().sort(SORTS.name).map((r) => [r.c.name, showPhone(r.c.phone), new Date(r.c.joinedAt).toISOString().slice(0, 10), r.card.stamps, r.v30, r.card.filled, r.card.ready, r.card.redeemed, r.card.lastVisit ? new Date(r.card.lastVisit).toISOString().slice(0, 10) : '', r.card.spend, r.c.note]);
  const blob = new Blob([[head, ...lines].map((l) => l.map(cell).join(',')).join('\r\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'loyalty-customers.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Customer list downloaded');
}

export default {
  mount(el) {
    root = el;
    el.innerHTML = frame();
    search = ''; filter = 'all'; sort = 'recent'; openId = null;
    $('#cust-search', el).addEventListener('input', (e) => { search = e.target.value; drawTable(rows()); });
    $('#cust-sort', el).addEventListener('change', (e) => { sort = e.target.value; drawTable(rows()); });
    el.addEventListener('click', (ev) => {
      const t = ev.target.closest('button, a, tr[data-row]');
      if (!t) return;
      if (t.dataset.filter) { filter = t.dataset.filter; draw(); return; }
      const id = t.dataset.open || t.dataset.row;
      if (id) { openId = id; draw(); if (window.innerWidth < 1100) $('#cust-panel', el).scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
      if (t.id === 'add-customer') { openId = 'new'; draw(); $('#edit-name', el).focus(); }
      if (t.id === 'close-panel') { openId = null; draw(); }
      if (t.id === 'export-csv') csv();
      if (t.id === 'delete-customer') {
        const c = customer(openId);
        if (c && confirm(`Remove ${c.name} and all of their stamps? This cannot be undone.`)) { deleteCustomer(c.id); openId = null; toast(`${c.name} removed`); }
      }
    });
    el.addEventListener('submit', (ev) => {
      if (ev.target.id !== 'cust-form') return;
      ev.preventDefault();
      const data = { name: $('#edit-name', el).value, phone: $('#edit-phone', el).value, note: $('#edit-note', el).value };
      const res = openId === 'new' ? addCustomer(data) : updateCustomer(openId, data);
      if (res.error) { $('#cust-error', el).textContent = res.error; return; }
      const wasNew = openId === 'new';
      openId = res.customer.id;
      document.activeElement?.blur();
      draw();
      toast(wasNew ? `${res.customer.name} added` : 'Changes saved');
    });
    draw();
  },
  update() { if (root) draw(); },
  unmount() { root = null; },
};
