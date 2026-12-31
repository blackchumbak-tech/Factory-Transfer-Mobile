// Phone state on top of the shared sample data.
(() => {
const base = window.freshState;
window.STORE_KEY = 'asian-one-mobile-3';
window.freshState = () => { const s = base(), x = s.transfers.find(t => t.id === 'TR-1045'); x.to = 'M4'; s.transfers.find(t => t.id === 'TR-1048').lines[0].loaded = 10; x.loader = 'Suresh'; s.role = 'admin';
  s.m = { role: 'loader', lang: 'en', offline: false, queue: 0, alert: null, last: null, flash: 0, job: null, nt: null,
    auth: { in: false, step: 'lang', who: null, users: [], tries: 0, forgot: false, idle: false } };
  return s; };
window.PEOPLE = { loader: ['Imran', 'Truck loader', 'BGH factory'], supervisor: ['Supervisor', 'Factory supervisor', 'BGH factory'], store: ['Store manager', 'Warehouse store manager', 'Mundka 4'] };
})();
