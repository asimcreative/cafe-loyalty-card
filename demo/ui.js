// Shared helpers: formatting, toasts, sound and the stamp card drawing used on several screens.
import { icon } from './icons.js';
import { STATUS, DAY } from './data.js';

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const money = (n, settings) => `${settings.currency} ${Math.round(n).toLocaleString('en-US')}`;
export const num = (n) => Math.round(n).toLocaleString('en-US');
export const showPhone = (p) => (p && p.length === 11 ? `${p.slice(0, 4)}-${p.slice(4)}` : p || '');
export const plural = (n, one, many = one + 's') => `${num(n)} ${n === 1 ? one : many}`;

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
export const time = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(' ', ' ').toLowerCase();
export const date = (t, opts = {}) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...opts });
export function when(t, now = Date.now()) {
  if (!t) return 'Never';
  if (sameDay(t, now)) return `Today, ${time(t)}`;
  if (sameDay(t, now - DAY)) return `Yesterday, ${time(t)}`;
  return date(t, new Date(t).getFullYear() === new Date(now).getFullYear() ? {} : { year: 'numeric' });
}
export function ago(t, now = Date.now()) {
  if (!t) return 'never';
  const m = Math.max(0, Math.round((now - t) / 60000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? '1 day ago' : `${d} days ago`;
}
export const daysSince = (t, now = Date.now()) => Math.floor((now - t) / DAY);
export const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export const chip = (status) => `<span class="chip ${STATUS[status].cls}">${status === 'ready' ? icon('gift') : ''}${STATUS[status].label}</span>`;

// ---------- toasts ----------
export function toast(message, action) {
  const box = $('#toasts');
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `${icon('check')}<span>${esc(message)}</span>`;
  if (action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'toast-action';
    b.textContent = action.label;
    b.addEventListener('click', () => { action.run(); t.remove(); });
    t.append(b);
  }
  box.append(t);
  setTimeout(() => t.classList.add('out'), action ? 5200 : 2600);
  setTimeout(() => t.remove(), action ? 5600 : 3000);
}

// ---------- sound (Web Audio, only after a tap, with a mute switch) ----------
const SOUND_KEY = 'cafe-loyalty-card:sound';
let audio = null;
export const soundOn = () => localStorage.getItem(SOUND_KEY) === 'on';
export function setSound(on) {
  localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');
  if (on) play('stamp');
}
export function play(kind) {
  if (!soundOn()) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const now = audio.currentTime;
    const notes = kind === 'reward' ? [[660, 0], [880, 0.12], [1175, 0.24]] : [[180, 0], [520, 0.02]];
    for (const [f, d] of notes) {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = kind === 'reward' ? 'sine' : 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now + d);
      g.gain.exponentialRampToValueAtTime(kind === 'reward' ? 0.18 : 0.25, now + d + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + d + (kind === 'reward' ? 0.35 : 0.12));
      o.connect(g).connect(audio.destination);
      o.start(now + d);
      o.stop(now + d + 0.4);
    }
  } catch { /* sound is a nice extra; ignore if the browser blocks it */ }
}
export const soundButton = () => `<button type="button" class="btn btn-ghost" id="sound-toggle" aria-pressed="${soundOn()}">${icon(soundOn() ? 'soundOn' : 'soundOff')}<span>${soundOn() ? 'Sound on' : 'Sound off'}</span></button>`;
export function wireSound(root) {
  const b = $('#sound-toggle', root);
  b?.addEventListener('click', () => {
    setSound(!soundOn());
    b.outerHTML = soundButton();
    wireSound(root);
    $('#sound-toggle', root).focus();
  });
}

// ---------- the stamp card ----------
// Remembers how many stamps each card showed last time, so a new stamp can pop in.
const shown = new Map();
function columns(N) {
  if (N <= 6) return N;
  if (N === 8 || N === 12 || N === 16) return 4 + (N === 12 ? 2 : 0);
  if (N % 5 === 0) return 5;
  return Math.ceil(N / 2) > 6 ? 6 : Math.ceil(N / 2);
}
export function stampCard({ settings, customer, card, size = '', key }) {
  const k = key || customer?.id || 'preview';
  const before = shown.get(k);
  shown.set(k, card.filled);
  const cols = columns(card.N);
  let slots = '';
  for (let i = 1; i <= card.N; i++) {
    const on = i <= card.filled;
    const fresh = on && before !== undefined && i > before;
    const last = i === card.N;
    slots += `<li class="slot${on ? ' on' : ''}${fresh ? ' pop' : ''}${last ? ' last' : ''}" style="--d:${fresh ? (i - before - 1) * 0.12 : 0}s">${on ? icon('cupFill') : last ? icon('gift') : `<span>${i}</span>`}</li>`;
  }
  const line = card.ready
    ? `<b>Free item ready${card.ready > 1 ? ` x${card.ready}` : ''}</b>${card.extra ? ` · ${plural(card.extra, 'stamp')} on the next card` : ''}`
    : `<b>${card.filled} of ${card.N}</b> stamps · ${plural(card.toNext, 'more visit')} to a free item`;
  return `<div class="stampcard ${size}${card.ready ? ' is-ready' : ''}" role="group" aria-label="Stamp card: ${card.filled} of ${card.N} stamps${card.ready ? ', free item ready' : ''}">
  <div class="sc-top"><span class="sc-brand">${icon('logo')}<span>${esc(settings.cafeName)}</span></span><span class="sc-kind">Loyalty card</span></div>
  <div class="sc-name">${esc(customer ? customer.name : 'Customer name')}</div>
  <ol class="sc-grid" style="--cols:${cols}">${slots}</ol>
  <div class="sc-line">${line}</div>
</div>`;
}
