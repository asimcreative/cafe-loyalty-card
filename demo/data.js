// Sample data and the rules that turn saved events into card numbers.
// Everything shown on screen is worked out from two lists: customers and events.
// An event is a stamp (one visit) or a redeem (a free item given, which uses up stamps).
// Change the settings below to fit your cafe. All names and phone numbers are made up.

export const DAY = 86400000;
export const HOUR = 3600000;

export const defaultSettings = {
  cafeName: 'Corner Cup Cafe',
  stampsNeeded: 8, // stamps to earn one free item
  reward: 'any regular coffee or chai',
  rewardValue: 450, // menu price of the free item, used for the report
  currency: 'Rs',
  gapHours: 3, // warn staff if the same card was stamped within this many hours
  regularVisits: 4, // a regular has at least this many visits in the last 30 days
  lapsedDays: 21, // a returning customer not seen for this many days is "not seen lately"
  newDays: 14, // joined within this many days counts as new
};

const NAMES = [
  'Ayesha Khan', 'Bilal Ahmed', 'Sana Malik', 'Usman Tariq', 'Hira Siddiqui', 'Hamza Iqbal', 'Fatima Raza', 'Ali Hassan',
  'Zainab Qureshi', 'Omar Farooq', 'Mahnoor Butt', 'Saad Sheikh', 'Amna Javed', 'Fahad Mirza', 'Iqra Shah', 'Danish Akhtar',
  'Noor Fatima', 'Kamran Aslam', 'Maryam Nadeem', 'Talha Rashid', 'Rabia Anwar', 'Haris Latif', 'Sadia Hussain', 'Waqas Chaudhry',
  'Mehwish Ali', 'Junaid Abbas', 'Areeba Yousaf', 'Shoaib Haider', 'Komal Riaz', 'Arslan Zafar', 'Laiba Imran', 'Asad Mehmood',
  'Kinza Noor', 'Imran Baig', 'Hina Pervaiz', 'Zeeshan Malik', 'Esha Waheed', 'Faisal Karim', 'Anum Rehman', 'Taimur Khalid',
];
const NOTES = { 1: 'Oat milk in her latte', 5: 'Comes with the office group on Fridays', 9: 'Extra hot chai, less sugar', 14: 'Allergic to nuts', 22: 'Likes the window table' };

// Phone numbers follow an obviously fake pattern: 0300-0000001, 0300-0000002 and so on.
export const fakePhone = (n) => '0300' + String(n).padStart(7, '0');

// Small seeded random number generator, so the sample data looks the same on every reset.
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Cafe busy hours: more visits in the morning and in the evening.
const HOURS = [8, 8, 9, 9, 9, 10, 10, 11, 12, 13, 13, 14, 15, 16, 16, 17, 17, 18, 18, 19, 19, 19, 20, 20, 21, 21, 22];

export function sampleState(now = Date.now()) {
  const r = seeded(20261230);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const between = (a, b) => a + Math.floor(r() * (b - a + 1));
  const midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
  const at = (daysAgo) => {
    let t = midnight.getTime() - daysAgo * DAY + pick(HOURS) * HOUR + between(0, 59) * 60000;
    if (t > now - 30 * 60000) t -= DAY;
    return t;
  };
  const settings = { ...defaultSettings };
  const N = settings.stampsNeeded;
  const customers = [];
  const events = [];
  let seq = 1;

  // Visit patterns. visits: how many, last: days since the last visit, gap: days between visits.
  const PLAN = {
    heavy: { visits: [14, 28], last: [1, 3], gap: [1, 4] },
    weekly: { visits: [6, 13], last: [1, 8], gap: [4, 9] },
    occasional: { visits: [2, 5], last: [4, 26], gap: [9, 22] },
    lapsed: { visits: [5, 11], last: [24, 55], gap: [3, 8] },
    fresh: { visits: [1, 3], last: [1, 6], gap: [1, 3] },
  };
  const KINDS = ['heavy', 'weekly', 'weekly', 'occasional', 'occasional', 'lapsed', 'fresh', 'weekly', 'heavy', 'occasional'];
  // The first three cards are set up for the demo: 6, 7 and 8 stamps on the card.
  const FIXED = { 1: { visits: 14, last: 2, gap: [2, 5] }, 2: { visits: 15, last: 3, gap: [2, 5] }, 3: { visits: 16, last: 1, gap: [2, 4] } };
  // These customers already came in today, so the counter has a few entries.
  const TODAY = { 4: 14, 7: 38, 11: 65, 13: 105, 18: 170, 25: 215 };

  NAMES.forEach((name, i) => {
    const n = i + 1;
    const plan = FIXED[n] || PLAN[KINDS[i % KINDS.length]];
    const count = typeof plan.visits === 'number' ? plan.visits : between(...plan.visits);
    const lastDays = typeof plan.last === 'number' ? plan.last : between(...plan.last);
    const times = [];
    let t = TODAY[n] ? now - TODAY[n] * 60000 : at(lastDays);
    let daysAgo = TODAY[n] ? 0 : lastDays;
    for (let v = 0; v < count; v++) {
      times.unshift(t);
      daysAgo += between(...plan.gap);
      if (daysAgo > 120) break;
      t = at(daysAgo);
    }
    const id = 'c' + n;
    customers.push({ id, name, phone: fakePhone(n), note: NOTES[n] || '', joinedAt: times[0] - 60000 });
    let onCard = 0;
    for (const time of times) {
      // When a card is full, most people take the free item on their next visit.
      if (onCard >= N && (FIXED[n] || r() < 0.85)) {
        events.push({ id: 'e' + seq++, type: 'redeem', customerId: id, at: time, cost: N });
        onCard -= N;
      }
      const amount = r() < 0.75 ? between(28, 190) * 10 : 0;
      events.push({ id: 'e' + seq++, type: 'stamp', customerId: id, at: time + 20000, amount });
      onCard++;
    }
  });
  events.sort((a, b) => a.at - b.at);
  return { version: 1, settings, customers, events };
}

// ---------- rules ----------

// The card for one customer, worked out from the events.
export function cardFor(state, customerId) {
  const N = state.settings.stampsNeeded;
  let stamps = 0, used = 0, redeemed = 0, spend = 0, lastVisit = 0, lastStampId = null;
  for (const e of state.events) {
    if (e.customerId !== customerId) continue;
    if (e.type === 'stamp') {
      stamps++;
      spend += e.amount || 0;
      if (e.at >= lastVisit) { lastVisit = e.at; lastStampId = e.id; }
    } else if (e.type === 'redeem') { used += e.cost; redeemed++; }
  }
  const current = Math.max(0, stamps - used);
  const ready = Math.floor(current / N);
  return {
    N, stamps, redeemed, spend, lastVisit, lastStampId, current, ready,
    filled: Math.min(current, N), // stamps drawn on the card
    toNext: ready ? 0 : N - current, // visits still needed for a free item
    extra: ready ? current - ready * N : 0, // stamps already counting toward the next card
  };
}

export function visitsSince(state, customerId, since) {
  let n = 0;
  for (const e of state.events) if (e.customerId === customerId && e.type === 'stamp' && e.at >= since) n++;
  return n;
}

// One label per customer, in order of what staff most need to know.
export function statusFor(state, customer, card, now = Date.now()) {
  const s = state.settings;
  if (card.ready) return 'ready';
  if (isRegular(state, customer, now)) return 'regular';
  if (isLapsed(state, card, now)) return 'lapsed';
  if (now - customer.joinedAt < s.newDays * DAY) return 'new';
  return 'member';
}
export const isRegular = (state, customer, now = Date.now()) => visitsSince(state, customer.id, now - 30 * DAY) >= state.settings.regularVisits;
export const isLapsed = (state, card, now = Date.now()) => card.stamps >= 3 && card.lastVisit > 0 && now - card.lastVisit > state.settings.lapsedDays * DAY;

export const STATUS = {
  ready: { label: 'Free item ready', cls: 'chip-ready' },
  regular: { label: 'Regular', cls: 'chip-regular' },
  lapsed: { label: 'Not seen lately', cls: 'chip-lapsed' },
  new: { label: 'New', cls: 'chip-new' },
  member: { label: 'Member', cls: 'chip-member' },
};
