// Login. First time: language, mobile number, code by SMS, own PIN. Every day after that: tap your name, type the PIN.
// Prototype only: numbers, code and PIN are samples. Digits typed here stay in memory and are never saved or sent.
(() => {
const NUM = { loader: '0000000001', supervisor: '0000000002', store: '0000000003' }, CODE = '482915', SAMPLE = '2468', pins = {};
const pinOf = r => pins[r] || SAMPLE, show = n => '+91 ' + n.slice(0, 5) + (n.length > 5 ? ' ' + n.slice(5) : '');
const auth = o => act(null, s => { Object.assign(s.m.auth, o); });
const weak = p => /^(\d)\1+$/.test(p) || '0123456789'.includes(p) || '9876543210'.includes(p);
const enter = r => { act(null, s => { s.m.role = r; s.m.job = s.m.cnt = null; const a = s.m.auth; a.in = true; a.step = 'who'; a.who = r; a.tries = 0; a.forgot = false; a.idle = false; if (!a.users.includes(r)) a.users.push(r); }); go('home'); };
const buzz = () => { try { navigator.vibrate?.([80, 50, 80]); } catch (e) {} };

// Big number keys. A computer keyboard works too.
const Keys = ({ v, max, set, off }) => {
  const f = useRef(); f.current = k => { if (off) return; if (k === '<') set(v.slice(0, -1)); else if (v.length < max) set(v + k); };
  useEffect(() => { const h = e => { if (e.target.closest?.('input') || document.querySelector('.pop') || e.ctrlKey || e.metaKey) return; if (/^\d$/.test(e.key)) f.current(e.key); else if (e.key === 'Backspace') f.current('<'); }; addEventListener('keydown', h); return () => removeEventListener('keydown', h); }, []);
  return html`<div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '<'].map((k, i) => k ? html`<button type="button" key=${i} disabled=${off} aria-label=${k === '<' ? t('Delete last digit') : k} onClick=${() => f.current(k)}>${k === '<' ? html`<${Icon} n="del" size=${28}/>` : k}</button>` : html`<span key=${i}/>`)}</div>`;
};
const Boxes = ({ v, n, hide, bad }) => html`<div class=${'boxes n' + n + (bad ? ' bad' : '')} role="img" aria-label=${t('{a} of {b} digits typed', { a: v.length, b: n })}>${Array.from({ length: n }, (_, i) => html`<i key=${i} class=${i < v.length ? 'full' : i === v.length ? 'at' : ''}>${v[i] ? (hide ? '•' : v[i]) : ''}</i>`)}</div>`;
const Err = ({ children }) => html`<p class="lerr" role="alert">${children && html`<${Icon} n="alert" size=${18}/>`}${children}</p>`;
const Top = ({ back, title, sub }) => html`<div class="ltop">${back ? html`<button type="button" class="ib" aria-label=${t('Back')} onClick=${back}><${Icon} n="left" size=${26}/></button>` : html`<b class="mark">Asian One</b>`}<h1>${title}</h1>${sub && html`<p>${sub}</p>`}</div>`;
const Sample = ({ children, onClick }) => html`<button type="button" class="smp" onClick=${onClick}>${children}</button>`;
const Person = ({ r }) => html`<span class="face" aria-hidden="true"><${Icon} n="user" size=${24}/></span><span><b>${t(PEOPLE[r][0])}</b><small>${t(PEOPLE[r][1])}, ${t(PEOPLE[r][2])}</small></span>`;

const Lang = () => { useDemo([]); return html`<div class="ltop big0"><b class="mark">Asian One</b><h1 lang="hi">अपनी भाषा चुनें</h1><h1>Choose your language</h1></div><div class="pad lang">${[['hi', 'हिन्दी'], ['en', 'English']].map(([k, n]) => html`<button type="button" key=${k} lang=${k} onClick=${() => act(null, s => { s.m.lang = k; s.m.auth.step = 'num'; })}>${n}<${Icon} n="right" size=${26}/></button>`)}</div>`; };

const Num = ({ s, a }) => {
  const [v, setV] = useState(''), [err, setErr] = useState(''), off = s.m.offline, set = x => { setErr(''); setV(x); };
  const send = x => { const r = Object.keys(NUM).find(k => NUM[k] === x); if (r) return auth({ step: 'code', who: r, tries: 0 }); buzz(); setErr(t('This number is not in Asian One. Ask your Admin to add it.')); };
  useDemo([...Object.keys(NUM).map(r => ['Use the number of: ' + PEOPLE[r][1], () => set(NUM[r])]), ['Use a number that is not added', () => set('0000000009')]]);
  return html`<${Top} back=${() => auth({ step: a.users.length ? 'who' : 'lang' })} title=${t('Your mobile number')} sub=${t('We send a code to this number.')}/>
  <div class="lmid"><p class=${'num1' + (v ? '' : ' none')} role="status" aria-label=${v ? show(v) : t('Your mobile number')}>${v ? show(v) : '+91'}<i class="car"/></p><${Err}>${off ? t('You need internet for the first login.') : err}<//>
  ${!v && html`<${Sample} onClick=${() => set(NUM.loader)}>${t('Sample number: {n}. Tap to fill.', { n: '00000 00001' })}<//>`}</div>
  <div class="lfoot"><${Keys} v=${v} max=${10} set=${set}/><${Big} disabled=${v.length < 10 || off || !!err} onClick=${() => send(v)}>${t('Send code')}<//></div>`;
};

const Code = ({ s, a }) => {
  const [v, setV] = useState(''), [err, setErr] = useState(''), [sms, setSms] = useState(false), [left, setLeft] = useState(30), [sent, setSent] = useState(0), lock = a.tries >= 3;
  useEffect(() => { const x = setTimeout(() => setSms(true), 1500); return () => clearTimeout(x); }, [sent]);
  useEffect(() => { if (left < 1) return; const x = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(x); }, [left]);
  const set = x => { setErr(''); setV(x); if (x.length < 6) return; if (x === CODE) return setTimeout(() => auth({ step: 'pin', tries: 0 }), 250); buzz(); const n = a.tries + 1; auth({ tries: n }); setTimeout(() => setV(''), 400); setErr(n >= 3 ? '' : t('Wrong code. Try again.')); };
  const again = () => { auth({ tries: 0 }); setV(''); setErr(''); setSms(false); setLeft(30); setSent(sent + 1); };
  useDemo([['Use the code from the SMS', () => !lock && set(CODE)], ['Type a wrong code', () => !lock && set('111222')], ['Skip the 30 seconds', () => setLeft(0)]]);
  return html`<${Top} back=${() => auth({ step: a.forgot ? 'key' : 'num', tries: 0 })} title=${t('Type the code')} sub=${t('Sent by SMS to {n}', { n: show(NUM[a.who]) })}/>
  <div class="lmid"><${Boxes} v=${v} n=${6} bad=${!!err}/><${Err}>${lock ? t('3 wrong codes. Get a new code.') : err}<//>
  <button type="button" class="lnk" disabled=${left > 0 && !lock} onClick=${again}>${left > 0 && !lock ? t('New code in {n} seconds', { n: left }) : t('Send a new code')}</button></div>
  <div class="lfoot">${sms && !v && !lock && html`<button type="button" class="sms" onClick=${() => set(CODE)}><${Icon} n="bell" size=${20}/><span><b>${t('Sample SMS')}</b><small>${t('{c} is your Asian One code', { c: CODE })}</small></span><em>${t('Fill')}</em></button>`}<${Keys} v=${v} max=${6} set=${set} off=${lock || v.length === 6}/></div>`;
};

const Pin = ({ a }) => {
  const [v, setV] = useState(''), [first, setFirst] = useState(''), [err, setErr] = useState('');
  const set = x => { setErr(''); setV(x); if (x.length < 4) return; setTimeout(() => { setV('');
    if (!first) { if (weak(x)) { buzz(); return setErr(t('Too easy to guess. Choose another PIN.')); } return setFirst(x); }
    if (x !== first) { buzz(); setFirst(''); return setErr(t('The two PINs are different. Start again.')); }
    pins[a.who] = x; a.forgot ? enter(a.who) : auth({ step: 'hello' }); }, 250); };
  useDemo([['Type the sample PIN', () => set(SAMPLE)], ['Type an easy PIN', () => set('1234')], first && ['Type a different PIN', () => set('9753')]]);
  return html`<${Top} back=${first ? () => { setFirst(''); setV(''); setErr(''); } : null} title=${first ? t('Type the PIN again') : t(a.forgot ? 'Make a new PIN' : 'Make your PIN')} sub=${first ? t('The same 4 numbers.') : t('4 numbers. You use it every day. Tell nobody.')}/>
  <div class="lmid"><${Boxes} v=${v} n=${4} hide bad=${!!err}/><${Err}>${err}<//><${Sample} onClick=${() => set(SAMPLE)}>${t('Sample PIN: {n}. Do not use a real one.', { n: SAMPLE })}<//></div>
  <div class="lfoot"><${Keys} v=${v} max=${4} set=${set} off=${v.length === 4}/></div>`;
};

const Hello = ({ a }) => { useDemo([]); const p = PEOPLE[a.who]; return html`<div class="win"><i><${Icon} n="check" size=${56}/></i><h1>${t('Welcome, {n}', { n: t(p[0]) })}</h1><section class="card1"><h2>${t(p[1])}</h2><p>${t(p[2])}</p></section><p class="lead">${t('Wrong job or place? Tell your Admin.')}</p></div><${Foot}><${Big} onClick=${() => enter(a.who)}>${t('Start work')}<//><//>`; };

const Who = ({ a }) => { useDemo([]); return html`<${Top} title=${t('Who are you?')} sub=${t('Tap your name.')}/><div class="pad"><ul class="rows ppl">${a.users.map(r => html`<li key=${r}><button type="button" onClick=${() => auth({ step: 'key', who: r, tries: 0 })}><${Person} r=${r}/><${Icon} n="right"/></button></li>`)}</ul><button type="button" class="lineb" onClick=${() => auth({ step: 'num', who: null, forgot: false })}><${Icon} n="plus"/>${t('Another person')}</button></div>`; };

const Key = ({ s, a }) => {
  const [v, setV] = useState(''), [err, setErr] = useState(''), lock = a.tries >= 5, forgot = () => auth({ step: 'code', forgot: true, tries: 0 });
  const set = x => { setErr(''); setV(x); if (x.length < 4) return; if (x === pinOf(a.who)) return setTimeout(() => enter(a.who), 200); buzz(); const n = a.tries + 1; auth({ tries: n }); setTimeout(() => setV(''), 400); setErr(n >= 5 ? '' : n >= 3 ? t('Wrong PIN. Tries left: {n}', { n: 5 - n }) : t('Wrong PIN. Try again.')); };
  useDemo([['Type the right PIN', () => !lock && set(pinOf(a.who))], ['Type a wrong PIN', () => !lock && set('9999')]]);
  return html`<${Top} back=${() => auth({ step: 'who', idle: false, tries: 0 })} title=${t('Type your PIN')} sub=${a.idle ? t('The phone was not used for some time.') : null}/>
  <div class="lmid"><div class="me1"><${Person} r=${a.who}/></div><${Boxes} v=${v} n=${4} hide bad=${!!err}/><${Err}>${lock ? t('5 wrong PINs. Get a code to make a new PIN.') : err}<//>
  ${lock ? html`<${Big} disabled=${s.m.offline} onClick=${forgot}>${t(s.m.offline ? 'You need internet for this' : 'Get a code')}<//>` : html`<div class="two1"><${Sample} onClick=${() => set(pinOf(a.who))}>${t('Sample PIN: {n}', { n: pinOf(a.who) })}<//><button type="button" class="lnk" disabled=${s.m.offline} onClick=${forgot}>${t('Forgot PIN?')}</button></div>`}</div>
  <div class="lfoot"><${Keys} v=${v} max=${4} set=${set} off=${lock || v.length === 4}/></div>`;
};

// Log out sits in Me. The work stays on the phone.
const LogOut = ({ s }) => { const [ask, setAsk] = useState(false); return html`<button type="button" class="outb" onClick=${() => setAsk(true)}>${t('Log out')}</button>
  ${ask && html`<${Pop} title=${t('Log out?')} onClose=${() => setAsk(false)}><p class="lead">${s.m.offline && s.m.queue > 0 ? t('{n} scans are safe on this phone. They are sent when the internet is back.', { n: s.m.queue }) : t('Your work is saved. The next person can use this phone.')}</p><${Big} onClick=${() => { auth({ in: false, step: 'who', idle: false, tries: 0 }); go('home'); }}>${t('Log out')}<//><${Big} kind="line" onClick=${() => setAsk(false)}>${t('Stay')}<//><//>`}`; };
const lockIdle = () => act(null, s => { Object.assign(s.m.auth, { in: false, step: 'key', who: s.m.role, idle: true, tries: 0 }); });

const Login = ({ s }) => { const a = s.m.auth, V = { lang: Lang, num: Num, code: Code, pin: Pin, hello: Hello, who: Who, key: Key }[a.step] || Lang; return html`<${V} key=${a.step + (a.who || '')} s=${s} a=${a}/>`; };
Object.assign(window, { Login, LogOut, lockIdle, enterAs: enter });
})();
