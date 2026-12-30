// Saved state and live sync. Screens read from here and change data only through the actions below.
// Data is kept in localStorage. Other screens open in the same browser hear about every change
// through BroadcastChannel (and the storage event as a fallback) and read the saved data again.
import { sampleState, cardFor, HOUR } from './data.js';

const KEY = 'cafe-loyalty-card:v1';
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('cafe-loyalty-card') : null;
const listeners = new Set();
let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.version === 1) return s;
  } catch { /* bad or missing data: start again from the sample */ }
  const fresh = sampleState();
  localStorage.setItem(KEY, JSON.stringify(fresh));
  return fresh;
}

export const get = () => state;
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const notify = (why) => listeners.forEach((fn) => fn(why));

function commit(why) {
  localStorage.setItem(KEY, JSON.stringify(state));
  channel?.postMessage({ why });
  notify(why);
}
function sync(why) { state = load(); notify(why || 'sync'); }
channel?.addEventListener('message', (e) => sync(e.data?.why));
window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) sync('sync'); });

// Read the latest saved data before each change, so two open screens never undo each other.
const pull = () => { state = load(); };
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function resetDemo() { state = sampleState(); commit('reset'); }

// ---------- lookups ----------
export const digits = (s) => String(s || '').replace(/\D/g, '');
export const customer = (id) => state.customers.find((c) => c.id === id);
export const byPhone = (phone) => state.customers.find((c) => c.phone === digits(phone));
export const eventsOf = (id) => state.events.filter((e) => e.customerId === id).sort((a, b) => b.at - a.at);
export const validPhone = (phone) => /^03\d{9}$/.test(digits(phone));

// Hours since this card was last stamped, or null if it is still inside the waiting time.
export function recentStamp(id, now = Date.now()) {
  const card = cardFor(state, id);
  if (!card.lastVisit) return null;
  return now - card.lastVisit < state.settings.gapHours * HOUR ? card.lastVisit : null;
}

// ---------- counter actions ----------
export function addCustomer({ name, phone, note = '' }) {
  pull();
  const p = digits(phone);
  if (!name.trim()) return { error: 'Enter the customer name.' };
  if (!validPhone(p)) return { error: 'Enter an 11 digit mobile number that starts with 03.' };
  if (byPhone(p)) return { error: 'This number already has a card.' };
  const c = { id: uid('c'), name: name.trim(), phone: p, note: note.trim(), joinedAt: Date.now() };
  state.customers.push(c);
  commit('join');
  return { customer: c };
}

export function addStamp(customerId, amount = 0) {
  pull();
  if (!customer(customerId)) return null;
  const e = { id: uid('e'), type: 'stamp', customerId, at: Date.now(), amount: Math.max(0, Math.round(Number(amount) || 0)) };
  state.events.push(e);
  commit('stamp');
  return e;
}

export function redeem(customerId) {
  pull();
  const card = cardFor(state, customerId);
  if (!card.ready) return null;
  const e = { id: uid('e'), type: 'redeem', customerId, at: Date.now(), cost: card.N };
  state.events.push(e);
  commit('redeem');
  return e;
}

export function removeEvent(id) {
  pull();
  const before = state.events.length;
  state.events = state.events.filter((e) => e.id !== id);
  if (state.events.length !== before) commit('remove');
}

// ---------- owner actions ----------
export function updateCustomer(id, { name, phone, note }) {
  pull();
  const c = customer(id);
  if (!c) return { error: 'This customer was removed.' };
  const p = digits(phone);
  if (!name.trim()) return { error: 'Enter the customer name.' };
  if (!validPhone(p)) return { error: 'Enter an 11 digit mobile number that starts with 03.' };
  const other = byPhone(p);
  if (other && other.id !== id) return { error: `This number is already on ${other.name}'s card.` };
  Object.assign(c, { name: name.trim(), phone: p, note: (note || '').trim() });
  commit('customer');
  return { customer: c };
}

export function deleteCustomer(id) {
  pull();
  state.customers = state.customers.filter((c) => c.id !== id);
  state.events = state.events.filter((e) => e.customerId !== id);
  commit('customer');
}

export function saveSettings(data) {
  pull();
  Object.assign(state.settings, data);
  commit('settings');
}
