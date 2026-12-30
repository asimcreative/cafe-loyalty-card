// Router and top bar. Each screen is an object with mount(el, params), update(why) and unmount().
import { subscribe, resetDemo } from './store.js';
import { icon } from './icons.js';
import { $, toast } from './ui.js';
import counter from './counter.js';
import card from './card.js';
import customers from './customers.js';
import report from './report.js';
import settings from './settings.js';

const ROUTES = {
  counter: { view: counter, label: 'Counter', icon: 'counter', href: '#/counter', title: 'Counter' },
  card: { view: card, label: 'Customer card', icon: 'card', href: '#/card?phone=0300-0000001', title: 'Customer card' },
  customers: { view: customers, label: 'Customers', icon: 'users', href: '#/customers', title: 'Customers' },
  report: { view: report, label: 'Regulars report', icon: 'chart', href: '#/report', title: 'Regulars report' },
  settings: { view: settings, label: 'Settings', icon: 'gear', href: '#/settings', title: 'Card settings' },
};

let current = null;
let currentKey = '';

function parse() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, query] = raw.split('?');
  return { name: ROUTES[path] ? path : 'counter', params: new URLSearchParams(query || '') };
}

function topbar(active) {
  return `<header class="topbar">
  <a class="brand" href="#/counter"><span class="brand-mark">${icon('logo')}</span><span><span class="wide-only">Cafe </span>Loyalty Card</span></a>
  <nav class="nav" aria-label="Screens">${Object.entries(ROUTES).map(([k, r]) => `<a href="${r.href}"${k === active ? ' aria-current="page"' : ''}>${icon(r.icon)}<span>${r.label}</span></a>`).join('')}</nav>
  <div class="top-actions">
    <span class="sample-chip" title="Every name, phone number and visit here is made up">Sample data</span>
    <button type="button" class="btn-link" id="reset-demo">${icon('reset')}<span>Reset demo</span></button>
  </div>
</header>`;
}

function render() {
  const { name, params } = parse();
  const key = location.hash;
  if (key === currentKey) return;
  currentKey = key;
  const r = ROUTES[name];
  document.title = `${r.title} | Cafe Loyalty Card demo`;
  document.body.dataset.screen = name;
  $('#topbar').innerHTML = topbar(name);
  $('#reset-demo').addEventListener('click', () => {
    if (!confirm('Reset the demo? This brings back the sample customers, stamps and settings.')) return;
    resetDemo();
    toast('Sample data restored');
  });
  current?.unmount?.();
  const el = $('#view');
  // A fresh host element per screen, so event listeners never pile up between screens.
  const host = document.createElement('div');
  el.replaceChildren(host);
  el.className = `view view-${name}`;
  current = r.view;
  current.mount(host, params);
  window.scrollTo(0, 0);
}

subscribe((why) => current?.update?.(why));
window.addEventListener('hashchange', render);
// Screens that show times ("12 min ago") refresh them once a minute.
setInterval(() => current?.update?.('tick'), 60000);
render();
