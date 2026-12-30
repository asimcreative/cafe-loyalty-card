// Settings screen: the card rules (stamps needed, the free item, waiting time) and how the report groups people.
import { get, saveSettings } from './store.js';
import { defaultSettings } from './data.js';
import { icon } from './icons.js';
import { $, esc, money, plural, toast, stampCard } from './ui.js';

let root = null;

const FIELDS = [
  { id: 'cafeName', label: 'Cafe name', type: 'text', hint: 'Shown on every card.' },
  { id: 'stampsNeeded', label: 'Stamps for a free item', type: 'number', min: 3, max: 20, hint: '3 to 20. Cards already in use keep their stamps.' },
  { id: 'reward', label: 'Free item', type: 'text', hint: 'What the customer gets, for example "any regular coffee or chai".' },
  { id: 'rewardValue', label: 'Menu price of the free item', type: 'number', min: 0, max: 100000, money: true, hint: 'Your own price. Only used to show the value of free items in the report.' },
  { id: 'currency', label: 'Currency', type: 'text', hint: 'For example Rs or PKR.' },
  { id: 'gapHours', label: 'Hours before the same card can be stamped again', type: 'number', min: 0, max: 48, hint: 'Staff see a warning if they stamp a card again sooner. 0 turns it off.' },
  { id: 'regularVisits', label: 'Visits in 30 days to count as a regular', type: 'number', min: 1, max: 30, hint: 'Used for the Regular label and filter.' },
  { id: 'lapsedDays', label: 'Days away to count as "not seen lately"', type: 'number', min: 1, max: 365, hint: 'For customers with 3 or more visits.' },
  { id: 'newDays', label: 'Days a new member counts as new', type: 'number', min: 1, max: 90, hint: 'Used for the New label.' },
];

function read() {
  const out = {};
  for (const f of FIELDS) {
    const v = $(`#set-${f.id}`, root).value.trim();
    if (f.type === 'number') {
      const n = Number(v);
      if (v === '' || !Number.isFinite(n) || n < f.min || n > f.max || (f.id !== 'rewardValue' && !Number.isInteger(n))) return { error: `${f.label}: enter a whole number from ${f.min} to ${f.max}.`, field: f.id };
      out[f.id] = n;
    } else {
      if (!v) return { error: `${f.label}: this cannot be empty.`, field: f.id };
      out[f.id] = v.slice(0, 60);
    }
  }
  return { data: out };
}

function preview(settings) {
  const N = settings.stampsNeeded;
  const filled = Math.min(N - 2, Math.max(1, Math.round(N * 0.6)));
  const card = { N, filled, current: filled, ready: 0, toNext: N - filled, extra: 0 };
  return stampCard({ settings, customer: { name: 'Ayesha Khan' }, card, key: 'settings-preview' });
}

function draw() {
  const s = get().settings;
  root.innerHTML = `<div class="page">
  <div class="page-head"><div><h1>Card settings</h1><p class="muted">Set the rules once. The counter, the customer card and the report follow them.</p></div></div>
  <div class="settings-grid">
    <form class="panel settings-form" id="settings-form" novalidate>
      <h2>Card rules</h2>
      ${FIELDS.map((f) => `<div class="field${f.id === 'cafeName' || f.id === 'reward' ? ' wide' : ''}"><label class="label" for="set-${f.id}">${f.label}</label>${f.money ? `<div class="money-field"><span id="cur-label">${esc(s.currency)}</span>` : ''}<input id="set-${f.id}" type="${f.type}" ${f.type === 'number' ? `inputmode="numeric" min="${f.min}" max="${f.max}" step="1"` : 'autocomplete="off"'} value="${esc(s[f.id])}" aria-describedby="hint-${f.id}">${f.money ? '</div>' : ''}<p class="hint" id="hint-${f.id}">${f.hint}</p></div>`).join('')}
      <p class="form-error" id="settings-error" role="alert"></p>
      <div class="btn-row"><button type="submit" class="btn btn-primary" id="save-settings">${icon('check')}<span>Save settings</span></button><button type="button" class="btn btn-ghost" id="defaults">Use demo defaults</button></div>
    </form>
    <aside class="settings-side">
      <section class="panel">
        <h2>Preview</h2>
        <div id="preview">${preview(s)}</div>
        <p class="muted small" id="preview-line">${plural(s.stampsNeeded, 'stamp')} earn ${esc(s.reward)} (${money(s.rewardValue, s)}).</p>
      </section>
      <section class="panel note-panel">
        ${icon('alert')}
        <div><h2>Your own numbers</h2><p class="muted">Prices, the free item and the card rules are yours to choose. The demo values are only examples, so change them to match your menu.</p></div>
      </section>
    </aside>
  </div>
</div>`;
}

function livePreview() {
  const r = read();
  if (r.error) return;
  const s = { ...get().settings, ...r.data };
  $('#preview', root).innerHTML = preview(s);
  $('#preview-line', root).textContent = `${plural(s.stampsNeeded, 'stamp')} earn ${s.reward} (${money(s.rewardValue, s)}).`;
  $('#cur-label', root).textContent = s.currency;
}

export default {
  mount(el) {
    root = el;
    draw();
    el.addEventListener('input', livePreview);
    el.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const r = read();
      const err = $('#settings-error', el);
      if (r.error) { err.textContent = r.error; $(`#set-${r.field}`, el).focus(); return; }
      err.textContent = '';
      saveSettings(r.data);
      toast('Settings saved');
    });
    el.addEventListener('click', (ev) => {
      if (ev.target.closest('#defaults')) {
        for (const f of FIELDS) $(`#set-${f.id}`, el).value = defaultSettings[f.id];
        livePreview();
      }
    });
  },
  update(why) {
    // Do not wipe what someone is typing; redraw only for changes from elsewhere.
    if (!root) return;
    if (why === 'settings' && root.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
    if (why === 'tick' || why === 'stamp' || why === 'redeem' || why === 'join' || why === 'remove' || why === 'customer') return;
    draw();
  },
  unmount() { root = null; },
};
