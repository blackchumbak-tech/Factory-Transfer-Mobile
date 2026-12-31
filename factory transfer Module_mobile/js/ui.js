// Shared parts: the store, routing and every reusable control.
(() => {
const { useState, useEffect, useRef, useMemo, useReducer } = React;
const html = htm.bind(React.createElement);
const KEY = window.STORE_KEY || 'asian-erp-prototype-3';

// ---- store ----
let state = null, before = null, toast = null, tick = 0; const subs = new Set();
try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && x.v === 3) state = x; } catch (e) {}
state = state || freshState();
const emit = () => { tick++; subs.forEach(f => f(tick)); };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
let timer;
const say = (msg, kind = 'ok', undo = false) => { toast = { msg, kind, undo, id: Math.random() }; clearTimeout(timer); timer = setTimeout(() => { toast = null; emit(); }, 7000); emit(); };
// act('Done message', s => change s). No message means a quiet change, such as typing in a form.
const act = (msg, fn) => {
  const next = structuredClone(state); fn(next);
  if (msg) before = state;
  state = next; save();
  if (msg) say(msg, 'ok', true); else emit();
};
const undo = () => { if (before) { state = before; before = null; toast = null; save(); say('Undone', 'info'); } };
const reset = () => { state = freshState(); before = null; save(); say('Sample data is back to the start', 'info'); go('home'); };
const useStore = () => { const [, f] = useReducer((_, x) => x, 0); useEffect(() => { subs.add(f); return () => subs.delete(f); }, []); return state; };
const getState = () => state, getToast = () => toast, clearToast = () => { toast = null; emit(); };

// ---- routing: #transfers, #transfer-TR-1048 ----
let route = location.hash.slice(1) || 'home';
const go = r => { if (route !== r) { route = r; try { location.hash = r; } catch (e) {} } emit(); document.querySelector('main')?.scrollTo?.(0, 0); scrollTo(0, 0); };
addEventListener('hashchange', () => { const r = location.hash.slice(1) || 'home'; if (r !== route) { route = r; emit(); scrollTo(0, 0); } });
const getRoute = () => route;

// ---- formatting ----
const num = n => Number(n || 0).toLocaleString('en-IN');
const money = n => '₹' + num(Math.round(n));
const many = (n, one, more) => num(n) + ' ' + (n === 1 ? one : more || one + 's');

// ---- controls ----
const Icon = ({ n, size = 20 }) => html`<svg class="ic" width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: ICONS[n] || '' }}/>`;
const Btn = ({ kind = 'plain', icon, children, small, label, ...p }) => html`<button type="button" class=${'btn ' + kind + (small ? ' small' : '') + (children ? '' : ' only')} aria-label=${label} title=${label} ...${p}>${icon && html`<${Icon} n=${icon} size=${18}/>`}${children}</button>`;
const Badge = ({ tone = 'gray', children, icon }) => html`<span class=${'badge ' + tone}>${icon && html`<${Icon} n=${icon} size=${14}/>`}${children}</span>`;
const Speed = ({ g, name }) => html`<span class=${'speed ' + g}><b>${name || Rules.GROUPS[g]}</b></span>`;
const PreTag = ({ g, children }) => html`<span class=${'speed pre ' + g}><b>${children || 'Pre-booked'}</b></span>`;
// What is on the truck, and what each box means.
const Mix = ({ s, lines, k = 'loaded', say = x => x }) => { const n = Rules.mix(s, lines, k); return html`<ul class="mix">${[['pre', 'Pre-booked'], ['fast', 'Fast'], ['medium', 'Medium'], ['slow', 'Slow']].map(([g, w]) => html`<li key=${g} class=${g}><i/><span><b>${num(n[g])}</b>${say(w)}</span></li>`)}</ul>`; };
const Meter = ({ pct, tone, label }) => html`<div class=${'meter ' + (tone || '')} role="img" aria-label=${label || pct + '%'}><i style=${{ width: Math.min(100, Math.max(0, pct || 0)) + '%' }}/></div>`;
const Field = ({ label, hint, error, children, id }) => html`<div class="field"><label for=${id}>${label}</label>${children}${error ? html`<p class="err"><${Icon} n="alert" size=${15}/>${error}</p>` : hint && html`<p class="hint">${hint}</p>`}</div>`;
const Text = ({ id, value, onChange, ...p }) => html`<input id=${id} class="in" value=${value} onChange=${e => onChange(e.target.value)} ...${p}/>`;
const Select = ({ id, value, onChange, options, label }) => html`<span class="sel"><select id=${id} aria-label=${label} value=${value} onChange=${e => onChange(e.target.value)}>${options.map(o => html`<option key=${o[0]} value=${o[0]} disabled=${o[2]}>${o[1]}</option>`)}</select><${Icon} n="down" size=${18}/></span>`;
const Qty = ({ id, value, onChange, max = 99999, step = 10, label }) => {
  const set = n => onChange(Math.max(0, Math.min(max, Math.round(+n || 0))));
  return html`<span class="qty"><button type="button" aria-label=${'Less, ' + label} disabled=${value <= 0} onClick=${() => set(value - step)}><${Icon} n="minus" size=${16}/></button><input id=${id} inputmode="numeric" aria-label=${label} value=${value} onFocus=${e => e.target.select()} onChange=${e => set(e.target.value.replace(/\D/g, ''))}/><button type="button" aria-label=${'More, ' + label} disabled=${value >= max} onClick=${() => set(value + step)}><${Icon} n="plus" size=${16}/></button></span>`;
};
const Choice = ({ value, onChange, options, label }) => html`<div class="choice" role="radiogroup" aria-label=${label}>${options.map(o => html`<button type="button" role="radio" aria-checked=${value === o[0]} key=${o[0]} class=${value === o[0] ? 'on' : ''} onClick=${() => onChange(o[0])}>${o[1]}</button>`)}</div>`;
const Tabs = ({ items, on }) => html`<nav class="tabs" aria-label="Section">${items.map(([r, t, n]) => html`<a key=${r} href=${'#' + r} aria-current=${on === r ? 'page' : null} class=${on === r ? 'on' : ''}>${t}${n > 0 && html`<span>${num(n)}</span>`}</a>`)}</nav>`;
const Head = ({ title, sub, back, children }) => html`<header class="head"><div>${back && html`<a class="back" href=${'#' + back[0]}><${Icon} n="left" size=${18}/>${back[1]}</a>`}<h1>${title}</h1>${sub && html`<p>${sub}</p>`}</div>${children && html`<div class="acts">${children}</div>`}</header>`;
const Card = ({ title, sub, action, children, cls = '' }) => html`<section class=${'card ' + cls}>${title && html`<div class="ct"><div><h2>${title}</h2>${sub && html`<p>${sub}</p>`}</div>${action}</div>`}${children}</section>`;
const Note = ({ tone = 'info', icon, title, children, action }) => html`<div class=${'note ' + tone}><${Icon} n=${icon || (tone === 'good' ? 'check' : tone === 'info' ? 'info' : 'alert')}/><div>${title && html`<b>${title}</b>`}${children && html`<p>${children}</p>`}</div>${action}</div>`;
const Empty = ({ icon = 'check', title, children, action }) => html`<div class="empty"><${Icon} n=${icon} size=${30}/><b>${title}</b>${children && html`<p>${children}</p>`}${action}</div>`;
const Table = ({ cols, rows, onRow, empty = 'Nothing here yet', name }) => rows.length ? html`<div class="scroll"><table class="stack"><caption class="vh">${name}</caption><thead><tr>${cols.map(c => html`<th key=${c.h} class=${c.num ? 'num' : ''}>${c.h}</th>`)}</tr></thead><tbody>${rows.map((r, i) => html`<tr key=${r.id || i} class=${onRow ? 'click' : ''} onClick=${onRow && (e => { if (!e.target.closest('button,a,input,select')) onRow(r); })}>${cols.map((c, j) => html`<td key=${c.h} data-l=${c.h} class=${c.num ? 'num' : ''}>${j === 0 && onRow ? html`<button type="button" class="cell" onClick=${() => onRow(r)}>${c.r(r)}</button>` : c.r(r)}</td>`)}</tr>`)}</tbody></table></div>` : html`<${Empty} title=${empty}/>`;
const Sheet = ({ title, sub, onClose, children, foot, wide }) => {
  const ref = useRef();
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); return () => d.open && d.close(); }, []);
  return html`<dialog ref=${ref} class=${'sheet' + (wide ? ' wide' : '')} aria-label=${typeof title === 'string' ? title : undefined} onCancel=${e => { e.preventDefault(); onClose(); }} onClick=${e => e.target === ref.current && onClose()}><div class="sb"><div class="sh"><div><h2>${title}</h2>${sub && html`<p>${sub}</p>`}</div><${Btn} icon="x" label="Close" kind="ghost" onClick=${onClose}/></div><div class="sc">${children}</div>${foot && html`<div class="sf">${foot}</div>`}</div></dialog>`;
};
const Steps = ({ names, at }) => html`<ol class="steps">${names.map((n, i) => html`<li key=${n} class=${i < at ? 'done' : i === at ? 'now' : ''} aria-current=${i === at ? 'step' : null}><i>${i < at ? html`<${Icon} n="check" size=${16}/>` : i + 1}</i><span>${n}</span></li>`)}</ol>`;
const ArtName = ({ a, sub = true }) => html`<span class="an"><b>${a.name}</b>${sub && html`<small>${a.colour}, sizes ${a.sizes}, ${a.pack} pairs</small>`}</span>`;

// Whose step is it? Anyone else sees who to wait for, and can step into that role in the prototype.
const canDo = (s, role) => s.role === 'admin' || s.role === role;
const Waiting = ({ s, role, children }) => html`<${Note} icon="clock" title=${'Waiting for: ' + ROLES[role].name} action=${html`<${Btn} small onClick=${() => act(null, x => { x.role = role; })}>See it as ${ROLES[role].name}<//>`}>${children || 'They do this step. You will see it here when it is done.'}<//>`;

// The truck, seen from the side. Cartons fill up from the cab, as they do in the yard.
const Truck = ({ s, lines, cap, k = 'loaded', w }) => {
  const cols = 22, rows = 6, total = cols * rows, cells = [];
  for (const x of Rules.loadSteps(s, lines)) { const n = Math.round(total * Math.max(0, Math.min(x.l[k], x.to) - x.from) * Rules.units(s, x.a) / (cap || 1)); for (let i = 0; i < n; i++) cells.push(x); }
  const over = cells.length > total, pct = Rules.truckFill(s, lines, cap, k);
  return html`<svg class="truck" viewBox="0 0 330 128" style=${w ? { width: w } : null} role="img" aria-label=${'Truck ' + pct + '% full'}>
    <line x1="0" x2="330" y1="121" y2="121" class="ground"/>
    <rect x="4" y="8" width="240" height="90" rx="5" class=${'box' + (over ? ' over' : '')}/>
    ${cells.slice(0, total).map((g, i) => { const c = Math.floor(i / rows), r = i % rows; const p = g.pre ? 1 : 0; return html`<rect key=${i} class=${'c ' + g.g + (p ? ' pre' : '')} x=${239 - (c + 1) * 10.6 + p} y=${93 - (r + 1) * 13.6 + p} width=${9.4 - 2 * p} height=${12.4 - 2 * p} rx="1.6"/>`; })}
    <path class="cab" d="M249 98V38a6 6 0 0 1 6-6h34a10 10 0 0 1 8.6 5L315 66a10 10 0 0 1 1.4 5V98Z"/><path class="win" d="M262 42h25a4 4 0 0 1 3.4 2l10 18H262Z"/>
    <rect x="4" y="98" width="314" height="7" class="bed"/>
    ${[48, 80, 284].map(x => html`<g key=${x}><circle cx=${x} cy="108" r="13" class="tyre"/><circle cx=${x} cy="108" r="5" class="hub"/></g>`)}
  </svg>`;
};

Object.assign(window, { html, useState, useEffect, useRef, useMemo, act, undo, reset, say, useStore, getState, getToast, clearToast, go, getRoute, num, money, many, Icon, Btn, Badge, Speed, PreTag, Mix, Meter, Field, Text, Select, Qty, Choice, Tabs, Head, Card, Note, Empty, Table, Sheet, Steps, ArtName, canDo, Waiting, Truck });
})();
