// Regulars report for the owner: visits, repeat customers, free items given, top regulars and who stopped coming.
import { get } from './store.js';
import { cardFor, statusFor, isLapsed, DAY } from './data.js';
import { icon } from './icons.js';
import { $, esc, money, num, showPhone, plural, when, date, daysSince, initials, chip } from './ui.js';

let root = null;
let range = 30;

function period(days, now = Date.now()) {
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  const from = start.getTime() - (days - 1) * DAY;
  return { from, to: now, prevFrom: from - days * DAY };
}

function compute() {
  const s = get();
  const now = Date.now();
  const p = period(range, now);
  const inRange = s.events.filter((e) => e.at >= p.from && e.at <= p.to);
  const stamps = inRange.filter((e) => e.type === 'stamp');
  const prevStamps = s.events.filter((e) => e.type === 'stamp' && e.at >= p.prevFrom && e.at < p.from).length;
  const gifts = inRange.length - stamps.length;
  const per = new Map();
  for (const e of stamps) {
    const r = per.get(e.customerId) || { visits: 0, spend: 0 };
    r.visits++; r.spend += e.amount || 0;
    per.set(e.customerId, r);
  }
  const came = per.size;
  const back = [...per.values()].filter((r) => r.visits >= 2).length;
  const joined = s.customers.filter((c) => c.joinedAt >= p.from).length;
  const spend = stamps.reduce((n, e) => n + (e.amount || 0), 0);
  const billed = stamps.filter((e) => e.amount > 0).length;

  // Visits per day, or per week for 90 days.
  const step = range === 90 ? 7 : 1;
  const buckets = [];
  for (let t = p.from; t <= p.to; t += step * DAY) buckets.push({ from: t, to: t + step * DAY, n: 0 });
  for (const e of stamps) { const b = buckets[Math.floor((e.at - p.from) / (step * DAY))]; if (b) b.n++; }

  const hours = Array.from({ length: 24 }, (_, h) => ({ h, n: 0 }));
  for (const e of stamps) hours[new Date(e.at).getHours()].n++;
  const used = hours.filter((h) => h.n);
  const hourList = used.length ? hours.slice(Math.min(8, used[0].h), Math.max(22, used[used.length - 1].h) + 1) : hours.slice(8, 23);

  const groups = [['1 visit', 1, 1], ['2 to 3 visits', 2, 3], ['4 to 7 visits', 4, 7], ['8 or more', 8, Infinity]].map(([label, a, b]) => ({ label, n: [...per.values()].filter((r) => r.visits >= a && r.visits <= b).length }));

  const top = [...per.entries()].map(([id, r]) => ({ c: s.customers.find((x) => x.id === id), ...r })).filter((r) => r.c)
    .sort((a, b) => b.visits - a.visits || b.spend - a.spend).slice(0, 10)
    .map((r) => { const card = cardFor(s, r.c.id); return { ...r, card, status: statusFor(s, r.c, card, now) }; });

  const lapsed = s.customers.map((c) => ({ c, card: cardFor(s, c.id) })).filter((r) => isLapsed(s, r.card, now))
    .sort((a, b) => b.card.stamps - a.card.stamps).slice(0, 8);

  return { s, p, stamps: stamps.length, prevStamps, gifts, came, back, joined, spend, billed, buckets, step, hourList, groups, top, lapsed };
}

function bars(items, label, tip) {
  const max = Math.max(1, ...items.map((x) => x.n));
  const nice = max <= 4 ? max : Math.ceil(max / 4) * 4;
  const every = Math.ceil(items.length / 10);
  return `<div class="chart" role="img" aria-label="${esc(label)}">
    <div class="grid-lines" aria-hidden="true">${[1, 0.5, 0].map((f) => `<span style="bottom:${f * 100}%"><em>${num(nice * f)}</em></span>`).join('')}</div>
    <div class="bars" style="--n:${items.length}">${items.map((x, i) => `<div class="vbar" tabindex="0" data-tip="${esc(tip(x))}"><span class="fill" style="height:${(x.n / nice) * 100}%"></span><span class="tick">${(i % every === 0 && i < items.length - every) || i === items.length - 1 ? esc(x.tick) : ''}</span></div>`).join('')}</div>
  </div>`;
}

function draw() {
  const r = compute();
  const { s } = r;
  const change = r.prevStamps ? Math.round(((r.stamps - r.prevStamps) / r.prevStamps) * 100) : null;
  const pct = r.came ? Math.round((r.back / r.came) * 100) : 0;
  const maxGroup = Math.max(1, ...r.groups.map((g) => g.n));
  const days = r.buckets.map((b) => ({ n: b.n, tick: r.step === 7 ? date(b.from) : range === 7 ? new Date(b.from).toLocaleDateString('en-GB', { weekday: 'short' }) : date(b.from), from: b.from, to: b.to }));
  root.innerHTML = `<div class="page report">
  <div class="page-head">
    <div><h1>Regulars report</h1><p class="muted">${esc(s.settings.cafeName)} · ${date(r.p.from, { year: 'numeric' })} to ${date(r.p.to, { year: 'numeric' })}</p></div>
    <div class="head-actions">
      <div class="seg" role="group" aria-label="Date range">${[7, 30, 90].map((d) => `<button type="button" data-range="${d}" aria-pressed="${d === range}">${d} days</button>`).join('')}</div>
      <button type="button" class="btn btn-ghost" id="print-report">${icon('print')}<span>Print</span></button>
    </div>
  </div>
  <div class="kpis">
    <div class="kpi"><span class="kpi-ico">${icon('cup')}</span><small>Visits stamped</small><b>${num(r.stamps)}</b><p class="muted">${change === null ? 'no visits in the period before' : `${change >= 0 ? '+' : ''}${change}% vs the ${range} days before`}</p></div>
    <div class="kpi"><span class="kpi-ico">${icon('users')}</span><small>Customers who came</small><b>${num(r.came)}</b><p class="muted">${plural(r.joined, 'new member')} joined</p></div>
    <div class="kpi"><span class="kpi-ico">${icon('reset')}</span><small>Came back (2+ visits)</small><b>${num(r.back)}</b><p class="muted">${pct}% of customers who came</p></div>
    <div class="kpi"><span class="kpi-ico">${icon('gift')}</span><small>Free items given</small><b>${num(r.gifts)}</b><p class="muted">${money(r.gifts * s.settings.rewardValue, s.settings)} at menu price</p></div>
    <div class="kpi"><span class="kpi-ico">${icon('star')}</span><small>Spend noted</small><b>${money(r.spend, s.settings)}</b><p class="muted">from ${plural(r.billed, 'bill')} typed at stamping</p></div>
  </div>
  <div class="report-grid">
    <section class="panel chart-panel"><div class="row"><h2>Visits per ${r.step === 7 ? 'week' : 'day'}</h2><span class="muted small">${plural(r.stamps, 'stamp')}</span></div>
      ${bars(days, `Visits per ${r.step === 7 ? 'week' : 'day'}`, (x) => `${r.step === 7 ? `Week of ${date(x.from)}` : new Date(x.from).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}: ${plural(x.n, 'visit')}`)}</section>
    <section class="panel chart-panel"><div class="row"><h2>Busy hours</h2><span class="muted small">visits by time of day</span></div>
      ${bars(r.hourList.map((h) => ({ n: h.n, tick: h.h === 12 ? '12p' : h.h > 12 ? `${h.h - 12}p` : `${h.h}a`, h: h.h })), 'Visits by hour of the day', (x) => `${x.h % 12 || 12}:00 ${x.h < 12 ? 'am' : 'pm'}: ${plural(x.n, 'visit')}`)}</section>
    <section class="panel"><div class="row"><h2>Visits per customer</h2><span class="muted small">${plural(r.came, 'customer')}</span></div>
      <ul class="hbars">${r.groups.map((g) => `<li><span class="hb-label">${g.label}</span><span class="hb-track"><span style="width:${(g.n / maxGroup) * 100}%"></span></span><b>${g.n}</b></li>`).join('')}</ul>
      <p class="muted small">Counts customers by their visits in the last ${range} days.</p></section>
  </div>
  <div class="report-grid two">
    <section class="panel"><div class="row"><h2>Top regulars</h2><span class="muted small">most visits in ${range} days</span></div>
      ${r.top.length ? `<div class="table-wrap"><table class="table compact"><thead><tr><th scope="col">#</th><th scope="col">Customer</th><th scope="col" class="num">Visits</th><th scope="col" class="num">Spend noted</th><th scope="col">Last visit</th><th scope="col">Card</th></tr></thead>
      <tbody>${r.top.map((t, i) => `<tr><td class="rank">${i + 1}</td><td><a class="who" href="#/customers"><span class="avatar sm">${initials(t.c.name)}</span><span><b>${esc(t.c.name)}</b><small>${showPhone(t.c.phone)}</small></span></a></td><td class="num"><b>${t.visits}</b></td><td class="num">${money(t.spend, s.settings)}</td><td>${when(t.card.lastVisit)}</td><td>${t.card.ready ? chip('ready') : `${t.card.filled}/${t.card.N}`}</td></tr>`).join('')}</tbody></table></div>` : `<div class="empty small-empty"><h2>No visits in this period</h2><p class="muted">Stamps added at the counter will show here.</p></div>`}</section>
    <section class="panel"><div class="row"><h2>Not seen lately</h2><span class="muted small">3+ visits, none in ${s.settings.lapsedDays} days</span></div>
      ${r.lapsed.length ? `<ul class="lapsed">${r.lapsed.map((l) => `<li><span class="avatar sm">${initials(l.c.name)}</span><span class="grow"><b>${esc(l.c.name)}</b><small>${showPhone(l.c.phone)} · ${plural(l.card.stamps, 'visit')} in all</small></span><span class="days"><b>${daysSince(l.card.lastVisit)}</b> days</span></li>`).join('')}</ul><p class="muted small">A friendly message or a small offer may bring them back.</p>` : `<div class="empty small-empty"><h2>Everyone is coming back</h2><p class="muted">No returning customer has been away for ${s.settings.lapsedDays} days.</p></div>`}</section>
  </div>
</div>`;
}

export default {
  mount(el) {
    root = el;
    el.addEventListener('click', (ev) => {
      const t = ev.target.closest('button');
      if (!t) return;
      if (t.dataset.range) { range = Number(t.dataset.range); draw(); $(`[data-range="${range}"]`, el).focus(); }
      if (t.id === 'print-report') window.print();
    });
    draw();
  },
  update() { if (root) draw(); },
  unmount() { root = null; },
};
