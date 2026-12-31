// Business rules, kept apart from the screens so they can be checked on their own.
(() => {
const sum = (l, f) => l.reduce((n, x) => n + (f ? f(x) : x), 0);
const art = (s, id) => s.articles.find(a => a.id === id);
const isBig = (s, id) => art(s, id).pack >= s.rules.smallUnder;
const GROUPS = { fast: 'Fast', medium: 'Medium', slow: 'Slow' };
const ACCESS = { fast: 'Easy to reach', medium: 'Medium reach', slow: 'Hard to reach' };
const rank = { fast: 0, medium: 1, slow: 2 };

// --- bins ---
const load = (s, b) => { let S = 0, B = 0; for (const i of b.items) isBig(s, i.a) ? B += i.q : S += i.q; return { S, B, n: S + B }; };
const binInfo = (s, b) => {
  const { S, B, n } = load(s, b), cap = b.capS + b.capB;
  const overS = Math.max(0, S - b.capS), overB = Math.max(0, B - b.capB);
  // A bin is as full as its fuller side. An average would hide an over-full side.
  const pct = cap ? Math.round(100 * Math.max(b.capS ? S / b.capS : S ? 9 : 0, b.capB ? B / b.capB : B ? 9 : 0)) : null;
  const state = b.blocked ? 'blocked' : !cap ? 'nocap' : overS || overB ? 'over' : pct >= s.rules.warnAt ? 'near' : n ? 'room' : 'empty';
  return { S, B, n, cap, overS, overB, pct, state };
};
const STATE = { empty: 'Empty', room: 'Has room', near: 'Nearly full', over: 'Over-full', nocap: 'No capacity set', blocked: 'Blocked' };
const space = (s, list) => {
  const r = { bins: list.length, n: 0, cap: 0, S: 0, B: 0, capS: 0, capB: 0, over: 0, nocap: 0, empty: 0 };
  for (const b of list) { const i = binInfo(s, b); r.n += i.n; r.cap += i.cap; r.S += i.S; r.B += i.B; r.capS += b.capS; r.capB += b.capB; if (i.state === 'over') r.over++; if (i.state === 'nocap') r.nocap++; if (i.state === 'empty') r.empty++; }
  r.pct = r.cap ? Math.round(100 * r.n / r.cap) : null; return r;
};
const roomIn = (s, b, a) => { if (b.blocked) return 0; const i = binInfo(s, b); return Math.max(0, isBig(s, a) ? b.capB - i.B : b.capS - i.S); };
const put = (b, a, q) => { const i = b.items.find(x => x.a === a); if (i) i.q += q; else b.items.push({ a, q }); b.items = b.items.filter(x => x.q > 0); };

// Best bins for a carton: closest reach level first, then same article, empty, mixed.
// Bins with only a few places left come last, so the job needs fewer stops.
const suggest = (s, site, a, q, held = {}, skip) => {
  const g = art(s, a).group, out = [];
  const list = s.bins.filter(b => b.site === site && b.zone && b.id !== skip).map(b => {
    const z = s.zones.find(z => z.id === b.zone), room = roomIn(s, b, a) - (held[b.id + (isBig(s, a) ? 'B' : 'S')] || 0);
    const same = b.items.some(i => i.a === a), empty = !b.items.length, far = Math.abs(rank[z.access] - rank[g]);
    return { b, z, room, same, empty, far, k: (s.rules.matchSpeed ? far * 10 : 0) + (s.rules.sameArticle && same ? 0 : empty ? 3 : 5) + (room < Math.min(q, 12) ? 25 : 0) - Math.min(room, 60) / 15 };
  }).filter(x => x.room > 0 && x.z.use === 'Storage' && (s.rules.allowMix || x.same || x.empty)).sort((x, y) => x.k - y.k || y.room - x.room);
  let left = q;
  for (const x of list) { if (left < 1) break; const n = Math.min(left, x.room); left -= n; const kk = x.b.id + (isBig(s, a) ? 'B' : 'S'); held[kk] = (held[kk] || 0) + n;
    out.push({ bin: x.b.id, code: x.b.code, zone: x.z.name, a, q: n, why: (x.same ? 'Already holds this article' : x.empty ? 'Empty bin' : 'Has room') + ', ' + ACCESS[x.z.access].toLowerCase() }); }
  return { list: out, left };
};
const roomFor = (s, site) => sum(s.bins.filter(b => b.site === site && b.zone && !b.blocked), b => { const i = binInfo(s, b); return Math.max(0, b.capS - i.S) + Math.max(0, b.capB - i.B); });

// --- stock ---
const inBins = (s, a, site) => sum(s.bins.filter(b => !site || b.site === site), b => sum(b.items.filter(i => i.a === a), i => i.q));
const setAside = (s, a, site) => sum(s.orders.filter(o => o.stage < 2 && (!site || o.site === site)), o => sum(o.lines.filter(l => l.a === a), l => l.got));
const onRoad = (s, a) => sum(s.transfers.filter(t => t.stage > 1 && t.stage < 5), t => sum(t.lines.filter(l => l.a === a), l => (l.arrived ?? l.loaded) - (l.away || 0)));
const planned = (s, a, not) => sum(s.transfers.filter(t => t.stage < 2 && t.id !== not), t => sum(t.lines.filter(l => l.a === a), l => l.plan));
const freeAtFactory = (s, a) => Math.max(0, art(s, a).factory - planned(s, a));

// --- transfers ---
const STAGES = ['Load', 'Check and seal', 'On the road', 'Receive', 'Put away', 'Done'];
const OWNER = ['dispatch', 'supervisor', 'store', 'store', 'store', null];
const tStatus = t => t.stage === 0 ? (sum(t.lines, l => l.loaded) ? 'Loading' : 'Ready to load') : ['', 'Loaded, not checked', 'On the road', 'Waiting to be counted', 'Counted, not in bins', 'Done'][t.stage];
const units = (s, a) => isBig(s, a) ? 1 : .6; // sample: a small carton takes 60% of a big one
const truckFill = (s, lines, cap, key = 'loaded') => cap ? Math.round(100 * sum(lines, l => l[key] * units(s, l.a)) / cap) : 0;
const truckClass = (s, lines, key = 'loaded') => { const n = { fast: 0, medium: 0, slow: 0 }; lines.forEach(l => n[art(s, l.a).group] += l[key]); const t = n.fast + n.medium + n.slow; return { n, t, top: t ? Object.keys(n).sort((a, b) => n[b] - n[a])[0] : null }; };
// --- loading score, as defined in the warehouse PRD ---
// Score = 100 - (best possible points - leader's points) / cartons scanned.
// To change a rule, change it here. "Proposed" rules are not approved yet in the PRD.
const SCORE = {
  pre: 100, points: [90, 50, 0],                                                                    // pre-booked, then the truck's own class, next, last
  order: { fast: ['fast', 'medium', 'slow'], medium: ['medium', 'fast', 'slow'], slow: ['slow', 'fast', 'medium'] }, // confirmed
  empty: 'fast',        // an empty truck counts as this class
  ownClass: 'start',    // proposed: 'start' = most cartons already on the truck when loading starts, then fixed. 'empty' = always the class above
  freezeStock: true,    // proposed: factory stock is saved when loading starts. false = stock of this moment
  skipPlanned: false,   // cartons planned for another open truck still count as factory stock
  showFill: true,       // proposed: show how full the truck is beside the score
};
// n = cartons on the truck, stock = cartons at the factory, both as { pre, fast, medium, slow }.
const scoreOf = (n, stock, own = SCORE.empty) => {
  const order = SCORE.order[own], keys = ['pre', ...order], worth = k => k === 'pre' ? SCORE.pre : SCORE.points[order.indexOf(k)], count = sum(keys, k => n[k] || 0);
  if (!count) return { got: null, points: 0, best: 0, count, own };
  let left = count, best = 0;
  for (const k of keys) { const q = Math.min(left, Math.max(stock[k] || 0, n[k] || 0)); best += q * worth(k); left -= q; }
  const points = sum(keys, k => (n[k] || 0) * worth(k));
  return { got: Math.round(100 - (best - points) / count), points, best, count, own };
};
const factoryNow = (s, not) => { const r = { pre: 0, fast: 0, medium: 0, slow: 0 }, open = s.transfers.filter(t => t.stage < 2 && t.id !== not);
  s.articles.forEach(a => { const away = sum(open, t => sum(t.lines.filter(l => l.a === a.id), l => SCORE.skipPlanned ? l.plan : l.loaded)), all = Math.max(0, a.factory - away), p = Math.min(a.pre || 0, all); r.pre += p; r[a.group] += all - p; }); return r; };
// Saved with the transfer when loading starts.
const scoreBase = (s, already = [], id) => ({ own: SCORE.ownClass === 'start' && truckClass(s, already).top || SCORE.empty, stock: factoryNow(s, id) });
const score = (s, t) => { const b = t.base || scoreBase(s, [], t.id), r = scoreOf(mix(s, t.lines), SCORE.freezeStock ? b.stock : factoryNow(s, t.id), b.own); return { ...r, got: t.score ?? r.got, final: t.stage > 0 }; };
// Load pre-booked cartons first, then fast, medium, slow. Same order as the loading app today.
const loadOrder = (s, lines) => [...lines].sort((x, y) => (art(s, y.a).pre > 0) - (art(s, x.a).pre > 0) || rank[art(s, x.a).group] - rank[art(s, y.a).group]);

// The load as steps: every pre-booked carton first, then the rest, each time fast, medium, slow.
const loadSteps = (s, lines) => { const pre = l => Math.min(art(s, l.a).pre || 0, l.plan), by = x => x.sort((a, b) => rank[a.g] - rank[b.g]), st = (l, p, from, to) => ({ l, a: l.a, g: art(s, l.a).group, pre: p, from, to });
  return [...by(lines.filter(l => pre(l) > 0).map(l => st(l, true, 0, pre(l)))), ...by(lines.filter(l => l.plan > pre(l)).map(l => st(l, false, pre(l), l.plan)))]; };
const inStep = (x, k = 'loaded') => Math.max(0, Math.min(x.l[k], x.to) - x.from);
const nextStep = (s, lines) => { const x = loadSteps(s, lines).find(x => x.l.loaded < x.to); return x && { ...x, left: x.to - Math.max(x.l.loaded, x.from), done: inStep(x), all: x.to - x.from }; };
const mix = (s, lines, k) => { const n = { pre: 0, fast: 0, medium: 0, slow: 0 }; loadSteps(s, lines).forEach(x => { n[x.pre ? 'pre' : x.g] += inStep(x, k); }); return n; };

// Over-full bins and where their extra cartons can go.
const suggestMoves = (s, site, max = 10) => {
  const held = {}, out = [];
  const over = s.bins.filter(b => b.site === site && binInfo(s, b).state === 'over').map(b => ({ b, i: binInfo(s, b) })).sort((x, y) => (y.i.overS + y.i.overB) - (x.i.overS + x.i.overB));
  for (const { b, i } of over) for (const big of [true, false]) {
    let extra = big ? i.overB : i.overS; if (extra < 1) continue;
    for (const it of b.items.filter(x => isBig(s, x.a) === big).sort((x, y) => x.q - y.q)) {
      if (extra < 1 || out.length >= max) break;
      const r = suggest(s, site, it.a, Math.min(extra, it.q), held, b.id);
      for (const x of r.list) { if (out.length >= max) break; if (x.q < Math.min(8, it.q)) continue; // not worth a trip
        out.push({ from: b.id, fromCode: b.code, ...x }); extra -= x.q; }
    }
  }
  return out;
};
// Which bins to pick an order from: fewest bins, emptying over-full bins first.
const pickFrom = (s, site, a, q) => {
  const l = s.bins.filter(b => b.site === site && !b.blocked).map(b => ({ b, have: sum(b.items.filter(i => i.a === a), i => i.q), over: binInfo(s, b).state === 'over' })).filter(x => x.have).sort((x, y) => y.over - x.over || y.have - x.have), out = [];
  for (const x of l) { if (q < 1) break; const n = Math.min(q, x.have); q -= n; out.push({ bin: x.b.id, code: x.b.code, a, q: n }); }
  return out;
};
window.Rules = { loadSteps, nextStep, mix, sum, art, isBig, GROUPS, ACCESS, STATE, load, binInfo, space, roomIn, put, suggest, roomFor, inBins, setAside, onRoad, planned, freeAtFactory, STAGES, OWNER, tStatus, units, truckFill, truckClass, SCORE, scoreOf, scoreBase, score, loadOrder, suggestMoves, pickFrom };
})();
