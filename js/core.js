// Mobile state, words, scanning and the parts every phone screen uses.
// Rules (bins, scores, load order) are in logic.js, the same file the web ERP uses.
(() => {
// ---- words: English is the key, hindi.js holds the other language ----
window.MISSING = new Set();
const t = (k, v) => { const hi = getState()?.m.lang === 'hi'; if (hi && !HI[k]) MISSING.add(k); let x = (hi && HI[k]) || k; if (v) for (const n in v) x = x.split('{' + n + '}').join(v[n]); return x; };
// ---- changes. Without internet they wait on the phone and are counted ----
const doit = (msg, fn) => act(msg, s => { fn(s); if (s.m.offline) s.m.queue++; });
const setM = o => act(null, s => { Object.assign(s.m, o); });
const code = () => String(Math.floor(Math.random() * 9000) + 1000).padStart(4, '0') + ' ' + String(Math.floor(Math.random() * 9000) + 1000);
const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} };
let au; const beep = ok => { try { au = au || new (window.AudioContext || window.webkitAudioContext)(); const o = au.createOscillator(), g = au.createGain(); o.frequency.value = ok ? 1200 : 240; g.gain.setValueAtTime(.08, au.currentTime); g.gain.exponentialRampToValueAtTime(.001, au.currentTime + (ok ? .12 : .4)); o.connect(g).connect(au.destination); o.start(); o.stop(au.currentTime + .4); } catch (e) {} };
const good = () => { beep(true); buzz(40); };
const stopScan = a => { beep(false); buzz([120, 60, 120]); setM({ alert: a }); };

// ---- demo actions: each screen says what can be tried on it ----
let demos = [], sig = ''; const dsubs = new Set();
const useDemo = list => useEffect(() => { if (!list) return; demos = list.filter(Boolean); const g = demos.map(d => d[0]).join('|'); if (g !== sig) { sig = g; dsubs.forEach(f => f({})); } });
const useDemoList = () => { const [, f] = useState(); useEffect(() => { dsubs.add(f); return () => dsubs.delete(f); }, []); return demos; };
const runDemo = i => demos[i]?.[1]();

// ---- parts ----
const Big = ({ kind = 'primary', icon, children, ...p }) => html`<button type="button" class=${'bigb ' + kind} ...${p}>${icon && html`<${Icon} n=${icon} size=${22}/>`}${children}</button>`;
const Bar = ({ title, sub, back, children }) => html`<header class="bar"><button type="button" class="ib" aria-label=${t('Back')} onClick=${() => typeof back === 'function' ? back() : go(back || 'home')}><${Icon} n="left" size=${26}/></button><div><h1>${title}</h1>${sub && html`<p>${sub}</p>`}</div>${children}</header>`;
const Foot = ({ children, note }) => html`<footer class="foot">${note && html`<p>${note}</p>`}${children}</footer>`;
// The round badge of the design system's alert windows: success, warning or error.
const Star = ({ k }) => html`<span class="star"><img src=${'img/status/' + k + '.svg'} width="80" height="80" alt=""/>${k === 'warning' && html`<img class="mk" src="img/status/warning-mark.svg" alt=""/>`}</span>`;
const Pop = ({ title, onClose, children }) => { const r = useRef(); useEffect(() => { const old = document.activeElement; r.current.focus(); return () => old?.focus?.(); }, []); return html`<div class="pop" onClick=${e => e.target === e.currentTarget && onClose()} onKeyDown=${e => e.key === 'Escape' && onClose()}><section role="dialog" aria-modal="true" aria-label=${title} tabindex="-1" ref=${r}><header><h2>${title}</h2><button type="button" class="xb" aria-label=${t('Close')} onClick=${onClose}><span><img src="img/icons/close.svg" width="24" height="24" alt=""/></span></button></header>${children}</section></div>`; };
const Pic = ({ name }) => { const B = (x, y, w, h, c = 'b', q) => html`<g><rect x=${x} y=${y} width=${w} height=${h} rx="3" class=${c}/>${q && html`<rect x=${x + w / 2 - 6} y=${y + h / 2 - 6} width="12" height="12" class="q"/>`}</g>`;
  const p = { 0: [B(40, 92, 56, 44), B(100, 92, 56, 44), B(160, 92, 56, 44), B(52, 60, 36, 28, 'm'), B(110, 60, 36, 28, 'm'), B(168, 60, 36, 28, 'm')], 1: [0, 1, 2].flatMap(i => [B(44 + i * 58, 82, 52, 54, 'b', 1), B(44 + i * 58, 24, 52, 54, 'b', 1)]), 2: [0, 1, 2, 3].flatMap(i => [0, 1, 2].map(j => B(28 + i * 51, 28 + j * 37, 48, 34))), 3: [0, 1, 2, 3].flatMap(i => [0, 1].map(j => B(36 + i * 48, 66 + j * 36, 44, 32))).concat(html`<path d="M22 50H234" class="lim"/>`), 4: [0, 1, 2].flatMap(j => [B(30, 28 + j * 37, 46, 34), B(79, 28 + j * 37, 46, 34), B(133, 28 + j * 37, 46, 34, 'g'), B(182, 28 + j * 37, 46, 34, 'g')]) }[name];
  return html`<svg class="pic" viewBox="0 0 256 150" aria-hidden="true"><path d="M8 8V140H248V8" class="wall"/>${p.map((x, i) => html`<${React.Fragment} key=${i}>${x}<//>`)}</svg>`; };
// The camera. The browser may not open a real one here, so tapping it scans the thing in front of you.
const Cam = ({ what = 'carton', onTap, onType, tag, flash, small }) => {
  const [typing, setTyping] = useState(false), [torch, setTorch] = useState(false), [v, setV] = useState('');
  return html`<div class=${'cam' + (small ? ' small' : '') + (torch ? ' torch' : '')}>
    <button type="button" class="view" onClick=${onTap} aria-label=${t(what === 'bin' ? 'Scan the bin label' : 'Scan the carton')}><svg viewBox=${what === 'bin' ? '0 14 390 230' : '0 26 390 230'} preserveAspectRatio="xMidYMid slice" aria-hidden="true">${what === 'bin' ? html`<g><rect x="60" y="20" width="270" height="200" class="rack"/><path d="M60 70H330M60 160H330" class="beam"/><rect x="120" y="82" width="150" height="66" rx="5" class="lab"/></g>` : html`<g><path d="M95 60 195 36 295 60V200L195 226 95 200Z" class="cb"/><path d="M95 60 195 84 295 60 195 36Z" class="ct1"/><path d="M195 84V226L295 200V60Z" class="cs"/><rect x="130" y="92" width="130" height="76" rx="5" class="lab"/></g>`}
      ${[0, 1, 2, 3, 4, 5].flatMap(i => [0, 1, 2, 3, 4, 5].map(j => (i * 7 + j * 5 + i * j) % 3 ? html`<rect key=${i + '-' + j} x=${(what === 'bin' ? 130 : 141) + i * 7.4} y=${(what === 'bin' ? 92 : 107) + j * 7.4} width="7.4" height="7.4" class="qr"/>` : null))}
      <text x=${what === 'bin' ? 184 : 194} y=${what === 'bin' ? 124 : 136} class="lt">${tag || ''}</text></svg><i class="fr"/><span class="tap">${t('Tap to scan')}</span></button>
    ${flash > 0 && html`<i class="ok" key=${flash}><${Icon} n="check" size=${64}/></i>`}
    <div class="ctl"><button type="button" class="pill" aria-pressed=${torch} onClick=${() => setTorch(!torch)}><${Icon} n="torch" size=${18}/>${t('Light')}</button><button type="button" class="pill" onClick=${() => setTyping(true)}><${Icon} n="keys" size=${18}/>${t('Type the code')}</button></div>
    ${typing && html`<${Pop} title=${t('Type the code on the label')} onClose=${() => setTyping(false)}><form onSubmit=${e => { e.preventDefault(); if (!v.trim()) return; setTyping(false); onType(v.trim().toUpperCase()); setV(''); }}><input id="typed" class="code" autocomplete="off" autocapitalize="characters" aria-label=${t('Code')} placeholder=${what === 'bin' ? 'G0026' : 'RUN07'} value=${v} onChange=${e => setV(e.target.value)}/><${Big} type="submit" disabled=${!v.trim()}>${t('Use this code')}<//></form><//>`}</div>`;
};
const Alert = ({ a }) => html`<div class=${'stop ' + a.kind} role="alertdialog" aria-modal="true" aria-label=${a.title}><section><${Star} k=${a.kind === 'bad' ? 'error' : 'warning'}/><h2>${a.title}</h2><p>${a.text}</p>${a.yes && html`<${Big} kind="white" onClick=${() => { setM({ alert: null }); }}>${a.no}<//>`}<${Big} kind=${a.yes ? 'line' : 'white'} autofocus onClick=${() => { const f = a.do; setM({ alert: null }); f && Scan[f[0]](...f.slice(1)); }}>${a.yes || t('OK, I understand')}<//></section></div>`;
const Art = ({ s, a, big, tag, n }) => { const x = Rules.art(s, a); return html`<span class=${'art' + (big ? ' big1' : '')}><b>${x.name}</b><small>${x.colour}, ${t('size')} ${x.sizes}, ${x.pack} ${t('pairs')}</small>${tag && html`<${Tags} s=${s} a=${a} n=${n}/>`}</span>`; };
// Filled box: selling speed. Bordered box: how many are pre-booked.
const Tags = ({ s, a, n }) => { const x = Rules.art(s, a), p = Math.min(x.pre || 0, n ?? 1e9); return html`<span class="tags"><${Sp} g=${x.group}/>${p > 0 && html`<${PreTag} g=${x.group}>${num(p)} ${t('Pre-booked')}<//>`}</span>`; };
const Sp = ({ g }) => html`<${Speed} g=${g} name=${t(Rules.GROUPS[g])}/>`;
const Step = ({ value, onChange, max = 9999, label, id }) => { const set = n => onChange(Math.max(0, Math.min(max, Math.round(+n || 0)))); return html`<div class="step"><button type="button" aria-label=${t('Less') + ', ' + label} disabled=${value === 0} onClick=${() => set((value || 0) - 1)}><${Icon} n="minus" size=${26}/></button><input id=${id} inputmode="numeric" aria-label=${label} placeholder="?" value=${value ?? ''} onFocus=${e => e.target.select()} onChange=${e => set(e.target.value.replace(/\D/g, ''))}/><button type="button" aria-label=${t('More') + ', ' + label} disabled=${value >= max} onClick=${() => set((value || 0) + 1)}><${Icon} n="plus" size=${26}/></button></div>`; };
const Win = ({ title, text, children, next }) => html`<${Head}/><div class="win"><${Star} k="success"/><h1>${title}</h1>${text && html`<p>${text}</p>`}${children}</div><${Foot}>${next ? html`<${Big} onClick=${() => go(next.to)}>${next.btn}: ${next.title}<//><${Big} kind="line" onClick=${() => go('home')}>${t('Go to Home')}<//>` : html`<${Big} onClick=${() => go('home')}>${t('Go to Home')}<//>`}<//>`;

// ---- what each scan does ----
const tr = (s, id) => s.transfers.find(x => x.id === id);
const Scan = window.Scan = {
  load(id, c, forced, again) {
    const s = getState(), T = tr(s, id), a = s.articles.find(x => c.startsWith(x.id)), l = a && T.lines.find(l => l.a === a.id), next = Rules.nextStep(s, T.lines);
    if (again) return stopScan({ kind: 'warn', title: t('Already on the truck'), text: t('This same carton was scanned before. It is counted once.') });
    if (!l) return stopScan({ kind: 'bad', title: t('Do not load this carton'), text: a ? t('{a} is not planned for this truck. Keep it in the factory.', { a: a.name }) : t('This code is not known. Keep the carton aside.') });
    if (l.loaded >= l.plan) return stopScan({ kind: 'bad', title: t('Do not load this carton'), text: t('All {n} cartons of {a} are loaded.', { n: l.plan, a: a.name }) });
    if (!forced && next.a !== a.id) return stopScan({ kind: 'warn', title: t('Load {a} first', { a: Rules.art(s, next.a).name }), text: t('{n} cartons are left. They must go in before {a}.', { n: next.left, a: a.name }), no: t('Load that first'), yes: t('Load this one anyway'), do: ['load', id, c, true] });
    good(); doit(null, x => { const y = tr(x, id).lines.find(l => l.a === a.id); y.loaded++; x.m.last = { t: id, a: a.id, code: code() }; x.m.flash++; });
  },
  loadMany(id) { good(); doit(null, x => { const T = tr(x, id), l = Rules.nextStep(x, T.lines); if (!l) return; l.l.loaded += l.left; x.m.last = { t: id, a: l.a, code: code() }; x.m.flash++; }); },
  count(id, c) {
    const s = getState(), T = tr(s, id), a = s.articles.find(x => c.startsWith(x.id)), l = a && T.lines.find(l => l.a === a.id);
    if (!l) { act(null, x => { const y = tr(x, id); y.aside = (y.aside || 0) + 1; }); return stopScan({ kind: 'bad', title: t('Keep this carton aside'), text: t('It is not from this truck. It is noted, and the factory will be told.') }); }
    good(); doit(null, x => { const y = tr(x, id); y.count = { ...y.count, [a.id]: (y.count?.[a.id] || 0) + 1 }; x.m.last = { t: id, a: a.id, code: code() }; x.m.flash++; });
  },
  countAll(id, miss) { good(); doit(null, x => { const y = tr(x, id); y.count = Object.fromEntries(y.lines.map((l, i) => [l.a, Math.max(0, l.loaded - (i === 1 ? miss : 0))])); x.m.last = { t: id, a: y.lines[0].a, code: code() }; x.m.flash++; }); },
};
Object.assign(window, { t, doit, setM, good, stopScan, useDemo, useDemoList, runDemo, Big, Bar, Foot, Star, Pop, Pic, Cam, Alert, Art, Sp, Step, Win, tr });
})();
