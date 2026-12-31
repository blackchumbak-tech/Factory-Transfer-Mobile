// Starting data for the prototype. Mundka 4 zone totals and Zone B bins copy the
// 29 Dec 2026 ERP screenshots. Everything else is sample data.
(() => {
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];

// ---- people and roles ----
const ROLES = {
  admin:    { name: 'Admin', who: 'Admin', does: 'Sees everything, gives final approvals', areas: ['transfers','warehouse','stock','orders','purchasing','production','payments','products','reports','setup'] },
  dispatch: { name: 'Factory dispatch', who: 'Dispatch desk', does: 'Plans transfers and trucks at the factory', areas: ['transfers','stock','production'] },
  supervisor:{ name: 'Factory supervisor', who: 'Supervisor', does: 'Checks loading, receives material, approves requests', areas: ['transfers','production','purchasing','stock'] },
  store:    { name: 'Warehouse store manager', who: 'Store manager', does: 'Receives trucks and runs the bins', areas: ['transfers','warehouse','stock','orders'] },
  buyer:    { name: 'Procurement', who: 'Procurement', does: 'Quotes, orders, deliveries and vendor bills', areas: ['purchasing','payments','products'] },
  finance:  { name: 'Finance', who: 'Finance', does: 'Pays approved bills and expenses', areas: ['payments','reports'] },
};

const SITES = {
  BGH: { name: 'BGH factory', type: 'factory' },
  M4:  { name: 'Mundka 4', type: 'warehouse' },
  BAW: { name: 'Bawana', type: 'warehouse' },
  NAR: { name: 'Narela', type: 'warehouse' },
};

// ---- articles: one row is one article + colour + sizes + pack ----
const A = (id, name, colour, sizes, pack, group, sold90, last30, factory, pre, propose, why) =>
  ({ id, name, colour, sizes, pack, group, sold90, last30, factory, pre, propose, why });
const articles = [
  A('RUN07', 'Runner 07', 'Navy', '6x10', 32, 'fast', 5200, 1790, 1240, 60),
  A('GLD12', 'Glide 12', 'Grey', '6x10', 24, 'fast', 4100, 1400, 860, 0),
  A('SCH01', 'School Lite', 'Black', '2x5', 20, 'fast', 2900, 540, 620, 40, 'medium', 'Dispatch fell from 1,180 to 540 cartons a month'),
  A('KID16', 'Kids Zoom', 'Red', '8x12', 16, 'fast', 1700, 590, 480, 0),
  A('WK41', 'Wonderwalk-41', 'Full black', '7x10', 24, 'medium', 1650, 910, 740, 24, 'fast', 'Dispatch rose from 370 to 910 cartons a month'),
  A('FLX03', 'Flexi 03', 'Olive', '7x10', 16, 'medium', 1300, 430, 390, 0),
  A('CNV02', 'Canvas 02', 'White', '4x8', 20, 'medium', 1050, 350, 300, 0),
  A('WK23', 'Wonderwalk-23 Rex', 'Full black', '7x10', 24, 'slow', 780, 250, 910, 0),
  A('CMF18', 'Comfy 18', 'Tan', '6x9', 12, 'slow', 640, 210, 260, 0),
  A('TRK55', 'Trek 55', 'Brown', '7x10', 32, 'slow', 520, 180, 330, 0),
];
const art = Object.fromEntries(articles.map(a => [a.id, a]));
const small = articles.filter(a => a.pack < 24).map(a => a.id), big = articles.filter(a => a.pack >= 24).map(a => a.id);

// ---- space ----
const zones = [
  { id: 'M4-B', site: 'M4', floor: 'First floor', name: 'Zone B', access: 'medium', use: 'Storage' },
  { id: 'M4-C', site: 'M4', floor: 'First floor', name: 'Zone C', access: 'medium', use: 'Storage' },
  { id: 'M4-D', site: 'M4', floor: 'First floor', name: 'Zone D', access: 'slow', use: 'Storage' },
  { id: 'M4-A', site: 'M4', floor: 'Ground floor', name: 'Zone A', access: 'fast', use: 'Storage' },
  { id: 'M4-E', site: 'M4', floor: 'Ground floor', name: 'Zone E', access: 'fast', use: 'Storage' },
  { id: 'BAW-A', site: 'BAW', floor: 'Ground floor', name: 'Zone A', access: 'fast', use: 'Storage' },
  { id: 'BAW-B', site: 'BAW', floor: 'Ground floor', name: 'Zone B', access: 'medium', use: 'Storage' },
];
const floors = { M4: ['Ground floor', 'First floor'], BAW: ['Ground floor'], NAR: [] };
const split = (total, w) => { // whole numbers that add up to total
  const s = w.reduce((a, b) => a + b, 0), r = w.map(x => Math.floor(total * x / s));
  let left = total - r.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i = (i + 1) % r.length, left--) r[i]++;
  return r;
};
const stockFor = (n, ids) => {
  if (n < 1) return [];
  if (n < 12 || rnd() < .45) return [{ a: pick(ids), q: n }];
  const a = pick(ids), b = pick(ids.filter(x => x !== a)), k = Math.round(n * (.35 + rnd() * .35));
  return [{ a, q: k }, { a: b, q: n - k }];
};
const bins = [];
const addBin = (code, site, floor, zone, capS, capB, S, B) =>
  bins.push({ id: site + '-' + code, code, site, floor, zone, capS, capB, items: [...stockFor(S, small), ...stockFor(B, big)], blocked: false, counted: null });
const pad = (p, n) => p + String(n).padStart(4, '0');
const B_BINS = '1/54 21/38 0/48 8/46 18/25 8/89 26/43 20/94 84/30 6/28 1/20 4/36 3/35 1/37 49/33 15/104 20/106 63/11 12/65 14/35 21/54 2/53 20/33 1/46 2/34 1/48 19/6 26/56 45/10 2/36 9/42 33/19 11/12 4/62 61/5 76/21 17/36 4/75 77/12 54/13 41/27 9/67 3/25 2/32 24/38 1/124 27/12 14/8 135/41 71/13';
B_BINS.split(' ').forEach((v, i) => { const [s, b] = v.split('/').map(Number); addBin(pad('L', 53 + i), 'M4', 'First floor', 'M4-B', 35, 35, s, b); });
const fill = (prefix, from, n, floor, zone, total, cap, spread) => {
  const S = split(Math.round(total * .37), Array.from({ length: n }, () => .3 + rnd() * spread)),
        B = split(total - Math.round(total * .37), Array.from({ length: n }, () => .3 + rnd() * spread));
  for (let i = 0; i < n; i++) { const [cs, cb] = cap(i); addBin(pad(prefix, from + i), 'M4', floor, zone, cs, cb, S[i], B[i]); }
};
fill('L', 103, 70, 'First floor', 'M4-C', 5113, () => [35, 35], .5);
fill('H', 1, 74, 'First floor', 'M4-D', 5379, i => i < 50 ? [98, 98] : [97, 98], 1.6);
fill('L', 1, 37, 'First floor', null, 3246, i => i < 15 ? [35, 35] : i === 15 ? [10, 10] : [0, 0], 1);
fill('G', 1, 55, 'Ground floor', 'M4-A', 4341, i => i < 50 ? [43, 44] : [43, 43], .7);
fill('G', 56, 50, 'Ground floor', 'M4-E', 4702, () => [0, 0], .8);
fill('G', 106, 67, 'Ground floor', null, 5876, () => [0, 0], 1);
for (let i = 1; i <= 12; i++) addBin(pad('A', i), 'BAW', 'Ground floor', 'BAW-A', 35, 35, i % 4 ? Math.round(6 + rnd() * 22) : 0, i % 4 ? Math.round(6 + rnd() * 22) : 0);
for (let i = 1; i <= 12; i++) addBin(pad('B', i), 'BAW', 'Ground floor', 'BAW-B', 35, 35, i % 5 ? Math.round(8 + rnd() * 26) : 0, i % 5 ? Math.round(8 + rnd() * 26) : 0);

// ---- trucks ----
const trucks = [
  { no: 'DL01 SM 0101', by: 'Sample Roadlines', driver: 'Ramesh', cap: 420 },
  { no: 'DL01 SM 0102', by: 'Sample Roadlines', driver: 'Harish', cap: 420 },
  { no: 'HR55 SM 0203', by: 'Own truck', driver: 'Mukesh', cap: 300 },
  { no: 'HR55 SM 0204', by: 'Own truck', driver: 'Salim', cap: 300 },
  { no: 'DL01 SM 0105', by: 'City Carriers', driver: 'Gopal', cap: 500 },
  { no: 'DL01 SM 0106', by: 'City Carriers', driver: 'Pawan', cap: 500 },
];
const loaders = ['Imran', 'Suresh', 'Vikas', 'Deepak'];
const L = (a, plan, loaded = 0, x = {}) => ({ a, plan, loaded, arrived: null, damaged: 0, reason: '', ...x });
// stage: 0 load, 1 check and seal, 2 on the road, 3 receive, 4 put away, 5 done
const transfers = [
  { id: 'TR-1049', from: 'BGH', to: 'M4', truck: 'DL01 SM 0105', loader: 'Vikas', stage: 0, when: 'Today, 4:30 pm', lines: [L('RUN07', 180), L('SCH01', 90), L('GLD12', 140), L('CNV02', 60)] },
  { id: 'TR-1048', from: 'BGH', to: 'M4', truck: 'DL01 SM 0101', loader: 'Imran', stage: 0, when: 'Today, 2:00 pm', lines: [L('WK41', 24, 24), L('RUN07', 200, 142), L('GLD12', 110, 0), L('KID16', 60, 0)] },
  { id: 'TR-1047', from: 'BGH', to: 'BAW', truck: 'HR55 SM 0203', loader: 'Suresh', stage: 1, when: 'Today, 11:40 am', lines: [L('RUN07', 120, 120), L('GLD12', 90, 90), L('FLX03', 90, 88)], short: 'Two cartons were torn and left at the factory' },
  { id: 'TR-1046', from: 'BGH', to: 'M4', truck: 'DL01 SM 0102', loader: 'Deepak', stage: 2, when: 'Today, 12:15 pm', eta: '1:45 pm', road: .55, lines: [L('GLD12', 210, 210), L('WK23', 130, 130), L('SCH01', 80, 80)], checks: [1,1,1,1,1], seal: 'S-20418' },
  { id: 'TR-1045', from: 'BGH', to: 'BAW', truck: 'HR55 SM 0204', loader: 'Imran', stage: 3, when: 'Today, 10:20 am', lines: [L('RUN07', 160, 160), L('KID16', 90, 90), L('FLX03', 70, 70)], checks: [1,1,0,1,1], seal: 'S-20417' },
  { id: 'TR-1044', from: 'BGH', to: 'M4', truck: 'DL01 SM 0106', loader: 'Vikas', stage: 4, when: 'Today, 8:50 am', lines: [L('RUN07', 240, 240, { arrived: 240 }), L('GLD12', 170, 170, { arrived: 168, damaged: 1, reason: 'Short in truck' }), L('CMF18', 60, 60, { arrived: 60 })], checks: [1,1,1,0,1], seal: 'S-20416', sealOk: true },
];
const past = [['TR-1043','Imran',96,'29 Dec'],['TR-1042','Suresh',88,'29 Dec'],['TR-1041','Deepak',71,'29 Dec'],['TR-1040','Vikas',90,'28 Dec'],['TR-1039','Imran',93,'28 Dec'],['TR-1038','Deepak',78,'27 Dec'],['TR-1037','Suresh',84,'27 Dec'],['TR-1036','Vikas',86,'26 Dec'],['TR-1035','Imran',89,'26 Dec'],['TR-1034','Suresh',91,'25 Dec'],['TR-1033','Deepak',74,'25 Dec'],['TR-1032','Vikas',82,'24 Dec']];

// ---- distributor orders. stage: 0 set stock aside, 1 pick, 2 dispatch, 3 done ----
const orders = [
  { id: 'SO-5521', who: 'Sharma Traders', city: 'Jaipur', due: 'Tomorrow', stage: 0, site: 'M4', lines: [{ a: 'RUN07', q: 80, got: 0 }, { a: 'GLD12', q: 40, got: 0 }] },
  { id: 'SO-5520', who: 'Lucknow Shoe House', city: 'Lucknow', due: '1 Jan', stage: 0, site: 'BAW', lines: [{ a: 'KID16', q: 400, got: 0 }, { a: 'SCH01', q: 30, got: 0 }] },
  { id: 'SO-5519', who: 'Punjab Footwear', city: 'Ludhiana', due: 'Today', stage: 1, site: 'M4', lines: [{ a: 'WK41', q: 60, got: 60 }, { a: 'FLX03', q: 30, got: 30 }] },
  { id: 'SO-5518', who: 'City Shoes', city: 'Bhopal', due: 'Today', stage: 2, site: 'M4', lines: [{ a: 'RUN07', q: 100, got: 100 }] },
];

// ---- purchasing. stage: 0 supervisor approval, 1 quotes, 2 admin approval, 3 delivery notice, 4 goods check, 5 done ----
const vendors = [
  { id: 'v1', name: 'Sample Polymers', supplies: 'EVA, PU, soles', ok: true, city: 'Bahadurgarh' },
  { id: 'v2', name: 'North Textiles', supplies: 'Mesh, lining', ok: true, city: 'Panipat' },
  { id: 'v3', name: 'Bright Chemicals', supplies: 'Adhesives, primers', ok: true, city: 'Delhi' },
  { id: 'v4', name: 'New Age Soles', supplies: 'Soles', ok: false, city: 'Agra' },
  { id: 'v5', name: 'Pack Right', supplies: 'Cartons, labels', ok: true, city: 'Sonipat' },
];
const Q = (v, rate, days) => ({ v, rate, days });
const purchases = [
  { id: 'PR-2041', item: 'EVA sheet, 4 mm black', qty: 1200, unit: 'sheets', need: '6 Jan', by: 'Production', why: 'Runner 07 plan needs 1,200 more', stage: 0, quotes: [Q('v1', 212, 4), Q('v4', 198, 7)] },
  { id: 'PR-2040', item: 'Air mesh, navy', qty: 900, unit: 'metres', need: '5 Jan', by: 'Production', why: 'Stock covers 3 days', stage: 1, quotes: [Q('v2', 148, 3), Q('v1', 151, 5)] },
  { id: 'PR-2039', item: 'PU adhesive', qty: 60, unit: 'drums', need: '3 Jan', by: 'Production', why: 'Monthly requirement', stage: 2, quotes: [Q('v3', 7400, 2)], chosen: 'v3' },
  { id: 'PR-2038', item: 'Phylon sole, size 6x10', qty: 4000, unit: 'pairs', need: '2 Jan', by: 'Production', why: 'Glide 12 plan', stage: 3, quotes: [Q('v1', 96, 4)], chosen: 'v1', notice: { date: '1 Jan', qty: 2500 } },
  { id: 'PR-2037', item: 'Master carton, 24 pairs', qty: 3000, unit: 'pieces', need: '30 Dec', by: 'Packing', why: 'Monthly requirement', stage: 4, quotes: [Q('v5', 42, 2)], chosen: 'v5', notice: { date: 'Today', qty: 3000 } },
];

// ---- payments. stage: 0 Procurement, 1 Admin, 2 Finance, 3 paid ----
const bills = [
  { id: 'INV-884', kind: 'Vendor bill', from: 'North Textiles', what: 'Lining fabric, 600 metres', amount: 84960, date: '29 Dec', stage: 0, match: 'Matches the order and the goods received' },
  { id: 'INV-883', kind: 'Vendor bill', from: 'Pack Right', what: 'Labels, 20,000 pieces', amount: 23600, date: '28 Dec', stage: 1, match: 'Matches the order and the goods received' },
  { id: 'INV-882', kind: 'Vendor bill', from: 'Bright Chemicals', what: 'Primer, 40 cans', amount: 61360, date: '27 Dec', stage: 1, match: 'Bill is for 40 cans, 38 were received', warn: true },
  { id: 'EXP-311', kind: 'Expense', from: 'Field sales', what: 'Travel to Ludhiana, 2 days', amount: 6480, date: '28 Dec', stage: 0, match: '4 receipts attached' },
  { id: 'EXP-310', kind: 'Expense', from: 'Maintenance', what: 'Conveyor belt repair', amount: 12200, date: '26 Dec', stage: 2, match: '1 receipt attached' },
  { id: 'INV-881', kind: 'Vendor bill', from: 'Sample Polymers', what: 'EVA sheet, 800 sheets', amount: 200128, date: '24 Dec', stage: 2, match: 'Matches the order and the goods received' },
];

// ---- production ----
const lines = [
  { id: 'Line 1', a: 'RUN07', plan: 160, made: 118 },
  { id: 'Line 2', a: 'GLD12', plan: 140, made: 96 },
  { id: 'Line 3', a: 'WK41', plan: 120, made: 121 },
  { id: 'Line 4', a: 'KID16', plan: 90, made: 22, stop: 'Waiting for red mesh since 10:40 am' },
];
const materials = [
  { m: 'EVA sheet, 4 mm black', have: 640, daily: 310, unit: 'sheets', pr: 'PR-2041' },
  { m: 'Air mesh, red', have: 0, daily: 120, unit: 'metres' },
  { m: 'Air mesh, navy', have: 960, daily: 320, unit: 'metres', pr: 'PR-2040' },
  { m: 'Phylon sole, size 6x10', have: 5200, daily: 900, unit: 'pairs', pr: 'PR-2038' },
  { m: 'PU adhesive', have: 21, daily: 2, unit: 'drums', pr: 'PR-2039' },
];
const bom = { default: [['Upper mesh', '0.18 metre'], ['EVA sheet', '0.24 sheet'], ['Phylon sole', '1 pair'], ['PU adhesive', '0.03 kg'], ['Laces', '1 pair'], ['Inner box', '1 piece']] };

window.ROLES = ROLES; window.SITES = SITES; window.LOADERS = loaders; window.BOM = bom;
window.CHECKS = ['Large and heavy cartons are at the bottom', 'Cartons stand upright with the QR facing out', 'No loose gaps that let cartons move', 'Stacks are at a safe height, nothing crushed', 'Cartons of the same article are together'];
window.freshState = () => structuredClone({
  v: 3, role: 'admin', articles, zones, floors, bins, trucks, transfers, past, orders, vendors, purchases, bills, lines, materials,
  access: Object.fromEntries(Object.entries(ROLES).map(([k, r]) => [k, r.areas])),
  moves: [], counts: [], draft: null, seen: {},
  rules: { smallUnder: 24, warnAt: 80, target: 90, weights: { placement: 35, damage: 25, fill: 20, count: 20 }, sameArticle: true, matchSpeed: true, allowMix: true },
  reviewDone: false, next: { tr: 1050, pr: 2042, inv: 885, exp: 312 },
});
})();
