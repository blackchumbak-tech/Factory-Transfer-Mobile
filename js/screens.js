// Every phone screen. One screen asks for one thing.
(() => {
const R = Rules, { sum } = R, P = 'M4';
const total = (T, k = 'loaded') => sum(T.lines, l => l[k] || 0);
const capOf = (s, T) => s.trucks.find(x => x.no === T.truck)?.cap;
const site = k => t(SITES[k].name);

// ---- jobs for this person, most urgent first. Home shows them, and every finish screen offers the next ----
const jobs = s => {
  const r = s.m.role, l = [];
  if (r === 'loader') s.transfers.filter(T => T.stage === 0 && T.loader === PEOPLE.loader[0]).forEach(T => l.push({ T, to: 'load-' + T.id, title: T.id, head: t('Your truck to {s}', { s: site(T.to) }), text: t('{n} of {m} cartons loaded', { n: num(total(T)), m: num(total(T, 'plan')) }), btn: total(T) ? t('Continue loading') : t('Start loading'), pct: 100 * total(T) / total(T, 'plan') }));
  if (r === 'supervisor') s.transfers.filter(T => T.stage === 1).forEach(T => l.push({ T, to: 'check-' + T.id, title: T.id, head: t('Check this truck'), text: t('Loaded by {p}. {n} cartons to {s}.', { p: T.loader, n: num(total(T)), s: site(T.to) }), btn: t('Start the check') }));
  if (r === 'store') { const m = s.transfers.filter(T => T.to === P);
    m.filter(T => T.stage === 3).forEach(T => l.push({ T, to: 'receive-' + T.id, title: T.id, head: t('Count this truck'), text: t('It is at the gate now.'), btn: T.count ? t('Continue counting') : t('Start counting') }));
    m.filter(T => T.stage === 4).forEach(T => { const p = T.put || {}, d = sum(Object.values(p.done || {})); l.push({ T, to: 'put-' + T.id, title: T.id, head: t('Put these cartons in bins'), text: t('{n} cartons are waiting in receiving.', { n: num(total(T, 'arrived') - sum(T.lines, l => l.damaged) - d) }), btn: t('Show me the bins') }); });
    m.filter(T => T.stage === 2).sort((a, b) => a.id.localeCompare(b.id)).forEach(T => l.push({ T, to: 'road-' + T.id, title: T.id, head: t('This truck is coming'), text: t('Expected at {e}. {n} cartons.', { e: T.eta, n: num(total(T)) }), btn: t('It has arrived') })); }
  return l;
};
// Scores of one loader, newest first: today's trucks, then earlier ones.
const scores = (s, who) => [...s.transfers.filter(T => T.stage > 0 && T.loader === who).map(T => [T.id, who, R.score(s, T).got, t('Today')]).filter(x => x[2] !== null), ...s.past.filter(p => p[1] === who)];
const average = l => l.length ? Math.round(sum(l, p => p[2]) / l.length) : 0;
// The score, with how full the truck is beside it.
const Scored = ({ s, T }) => { const r = R.score(s, T), wait = s.m.offline || s.m.queue > 0, tag = wait ? 'Score so far' : T.stage ? 'Final score' : 'Score now'; return html`<div class="stats"><div><small>${t(tag)}</small><strong>${r.got ?? '-'}</strong><small>${t('out of 100')}</small></div>${R.SCORE.showFill && html`<div><small>${t('Truck full')}</small><strong>${R.truckFill(s, T.lines, capOf(s, T))}%</strong><small>${t('Target {n}%', { n: s.rules.target })}</small></div>`}</div>`; };
const nextJob = s => { const j = jobs(s)[0]; return j && { to: j.to, title: j.title, btn: j.btn }; };

// ---- home ----
const Home = ({ s }) => {
  const [who] = PEOPLE[s.m.role], l = jobs(s), j = l[0], sc = average(scores(s, who)), cnt = s.transfers.filter(T => T.stage === 0 && T.loader !== who);
  useDemo([]);
  return html`<div class="pad"><header class="hi"><div><p>${t('Namaste')}</p><h1>${t(who)}</h1></div><span class="place"><${Icon} n="pin" size=${16}/>${t(PEOPLE[s.m.role][2])}</span></header>
  ${j ? html`<section class="main1"><h2>${j.head}</h2><p>${j.title}. ${j.text}</p>${j.T && html`<${Truck} s=${s} lines=${j.T.lines} cap=${capOf(s, j.T)}/><${Mix} s=${s} lines=${j.T.lines} say=${t}/>`}${j.pct !== undefined && html`<${Meter} pct=${j.pct} label=${j.text}/>`}<${Big} onClick=${() => go(j.to)}>${j.btn}<//></section>` : html`<section class="main1 calm"><${Star} k="success"/><h2>${t('Nothing is waiting for you')}</h2><p>${t('New work appears here on its own.')}</p>${s.m.role === 'loader' && html`<${Big} onClick=${() => go('start')}>${t('Load a new truck')}<//>`}</section>`}
  ${l.length > 1 && html`<h3>${t('Next')}</h3><ul class="rows">${l.slice(1).map(x => html`<li key=${x.to + x.head}><button type="button" onClick=${() => go(x.to)}><${Icon} n="truck"/><span><b>${x.head}</b><small>${x.title}. ${x.text}</small></span><${Icon} n="right"/></button></li>`)}</ul>`}
  ${s.m.role === 'loader' && html`${j && html`<button type="button" class="lineb" onClick=${() => go('start')}><${Icon} n="plus"/>${t('Load a new truck')}</button>`}<button type="button" class="score" onClick=${() => go('me')}><span><b>${t('Your loading score')}</b><small>${t('Average this week')}</small></span><strong>${sc}</strong><${Icon} n="right"/></button>`}
  ${s.m.role === 'supervisor' && html`<h3>${t('Loading now')}</h3><ul class="rows plain">${s.transfers.filter(T => T.stage === 0).map(T => html`<li key=${T.id}><div><${Icon} n="truck"/><span><b>${T.id}, ${T.loader}</b><small>${t('{n} of {m} cartons loaded', { n: num(total(T)), m: num(total(T, 'plan')) })}</small></span></div></li>`)}</ul>`}
  ${s.m.role === 'store' && html`<h3>${t('Bins')}</h3><div class="tools">${[['moves', 'move', 'Move cartons'], ['count', 'count', 'Count a bin'], ['find', 'search', 'Find a carton']].map(([r, i, n]) => html`<button type="button" key=${r} onClick=${() => go(r)}><${Icon} n=${i} size=${28}/>${t(n)}</button>`)}</div>`}</div>`;
};

// ---- start a new truck: three short questions ----
const Start = ({ s }) => {
  const d = s.m.nt || { step: 0 }, set = o => act(null, x => { x.m.nt = { ...(x.m.nt || { step: 0 }), ...o }; }), busy = no => s.transfers.find(T => T.truck === no && T.stage < 4), C = s.trucks.find(x => x.no === d.truck)?.cap || 420;
  const suggest = to => { let left = Math.floor(C * s.rules.target / 100); const list = R.loadOrder(s, s.articles.map(a => ({ a: a.id, plan: 0 }))), q = {}, take = (a, n) => { const u = R.units(s, a); n = Math.floor(Math.min(n, R.freeAtFactory(s, a) - (q[a] || 0), left / u) / 2) * 2; if (n > 0) { q[a] = (q[a] || 0) + n; left -= n * u; } };
    list.forEach(l => take(l.a, R.art(s, l.a).pre)); // then the best class first: a fair share of each article, then more of it, before the next class
    for (const g of R.SCORE.order[R.SCORE.empty]) for (const most of [Math.floor(C / 30) * 10, 1e9]) for (const l of list) if (left >= 10 && R.art(s, l.a).group === g) take(l.a, most - (q[l.a] || 0)); return q; };
  const q = d.q || {}, lines = R.loadOrder(s, Object.entries(q).filter(x => x[1] > 0).map(([a, plan]) => ({ a, plan }))), pct = R.truckFill(s, lines, C, 'plan');
  useDemo([]);
  const back = () => d.step ? set({ step: d.step - 1 }) : (setM({ nt: null }), go('home'));
  const start = () => { const id = 'TR-' + s.next.tr; doit(null, x => { x.next.tr++; x.transfers.unshift({ id, from: 'BGH', to: d.to, truck: d.truck, loader: PEOPLE.loader[0], stage: 0, when: 'Today', lines: lines.map(l => ({ a: l.a, plan: l.plan, loaded: 0, arrived: null, damaged: 0, reason: '' })), base: R.scoreBase(x) }); x.m.nt = null; }); go('load-' + id); };
  return html`<${Bar} back=${back} title=${t(['Which truck?', 'Where is it going?', 'Load these cartons'][d.step])} sub=${t('Step {n} of 3', { n: d.step + 1 })}/>
  ${d.step === 0 && html`<div class="pad"><ul class="rows">${[...s.trucks].sort((a, b) => !!busy(a.no) - !!busy(b.no)).map(x => { const b = busy(x.no); return html`<li key=${x.no}><button type="button" disabled=${!!b} onClick=${() => set({ truck: x.no, step: 1 })}><${Icon} n="truck"/><span><b class="plate">${x.no}</b><small>${b ? t('Busy on {id}', { id: b.id }) : t('Free. Holds {n} cartons', { n: x.cap })}</small></span>${!b && html`<${Icon} n="right"/>`}</button></li>`; })}</ul></div>`}
  ${d.step === 1 && html`<div class="pad"><ul class="rows">${['M4', 'BAW'].map(k => html`<li key=${k}><button type="button" onClick=${() => set({ to: k, q: suggest(k), step: 2 })}><${Icon} n="warehouse"/><span><b>${site(k)}</b><small>${t('Room for {n} cartons', { n: num(R.roomFor(s, k)) })}</small></span><${Icon} n="right"/></button></li>`)}</ul></div>`}
  ${d.step === 2 && html`<div class="pad"><section class="main1"><h2>${t('Truck {n}% full', { n: pct })}</h2><p>${t('Chosen for you: pre-booked first, then fast cartons.')}</p><${Truck} s=${s} lines=${lines} cap=${C} k="plan"/><${Mix} s=${s} lines=${lines} k="plan" say=${t}/></section>
    ${pct > 100 && html`<${Note} tone="bad" title=${t('This does not fit. Take some out.')}/>`}
    <ul class="lst">${(d.edit ? R.loadOrder(s, s.articles.map(a => ({ a: a.id, plan: q[a.id] || 0 }))) : lines).map(l => html`<li key=${l.a}><${Art} s=${s} a=${l.a} tag n=${d.edit ? undefined : l.plan}/>${d.edit ? html`<${Step} id=${'nq-' + l.a} label=${R.art(s, l.a).name} value=${l.plan} max=${R.freeAtFactory(s, l.a)} onChange=${v => set({ q: { ...q, [l.a]: v } })}/>` : html`<strong>${num(l.plan)}</strong>`}</li>`)}</ul>
    <button type="button" class="lineb" onClick=${() => set({ edit: !d.edit })}><${Icon} n=${d.edit ? 'check' : 'edit'}/>${t(d.edit ? 'Done changing' : 'Change the cartons')}</button></div>
    <${Foot}><${Big} disabled=${!lines.length || pct > 100} onClick=${start}>${t('Start loading')}<//><//>`}`;
};

// ---- load ----
const Load = ({ s, id }) => {
  const T = tr(s, id), [ask, setAsk] = useState(false), [list, setList] = useState(false);
  const order = R.loadOrder(s, T.lines), next = R.nextStep(s, T.lines), other = order.find(l => next && l.a !== next.a && l.loaded < l.plan), n = total(T), all = total(T, 'plan'), last = s.m.last?.t === id && s.m.last, on = T.stage === 0;
  useDemo(on && next ? [['Scan the right carton', () => Scan.load(id, next.a)], ['Scan the rest of these', () => Scan.loadMany(id)], ['Scan a wrong carton', () => Scan.load(id, s.articles.find(a => !T.lines.some(l => l.a === a.id)).id)], other && ['Scan out of order', () => Scan.load(id, other.a)], n > 0 && ['Scan the same carton twice', () => Scan.load(id, next.a, false, true)]] : []);
  if (!on) { const r = R.score(s, T), off = s.m.offline || s.m.queue > 0; return html`<${Win} title=${t('Loading is finished')} text=${t('{n} cartons are on the truck. The supervisor checks it next.', { n: num(n) })} next=${nextJob(s)}><section class="card1"><${Scored} s=${s} T=${T}/>${off ? html`<p>${t('The score is final when the internet is back.')}</p>` : r.got < 100 && html`<p>${t('Cartons with more points were still at the factory.')}</p>`}<${Truck} s=${s} lines=${T.lines} cap=${capOf(s, T)}/><${Mix} s=${s} lines=${T.lines} say=${t}/></section><//>`; }
  const finish = why => { doit(null, x => { const y = tr(x, id); y.stage = 1; if (why) y.short = why; y.score = R.score(x, y).got; x.m.last = null; }); setAsk(false); };
  return html`<${Bar} title=${id} sub=${t('To {s}', { s: site(T.to) })}><button type="button" class="cnt" onClick=${() => setList(true)} aria-label=${t('See all cartons')}><b>${num(n)}</b>/${num(all)}<${Icon} n="down" size=${16}/></button><//>
  ${next ? html`<${Cam} tag=${next.a} flash=${s.m.flash} onTap=${() => Scan.load(id, next.a)} onType=${c => Scan.load(id, c)}/>
    <div class="pad tight"><section class="nx"><p>${t('Load this now')} <span class="tags"><${Sp} g=${next.g}/>${next.pre && html`<${PreTag} g=${next.g}>${t('Pre-booked')}<//>`}</span></p><div><${Art} big=${1} s=${s} a=${next.a}/><div class=${'left ' + next.g + (next.pre ? ' pre' : '')}><strong>${num(next.left)}</strong><small>${t('left')}</small></div></div><${Meter} pct=${100 * next.done / next.all}/></section>
    <${Scored} s=${s} T=${T}/>
    ${last ? html`<div class="last"><${Icon} n="check"/><span><b>${R.art(s, last.a).name}</b><small>${last.code}</small></span><button type="button" onClick=${() => { doit(null, x => { tr(x, id).lines.find(l => l.a === last.a).loaded--; x.m.last = null; }); }}>${t('Remove')}</button></div>` : ''}
    <section class="tk"><${Truck} s=${s} lines=${T.lines} cap=${capOf(s, T)}/></section><${Mix} s=${s} lines=${T.lines} say=${t}/></div>
    <${Foot}><${Big} kind="line" disabled=${!n} onClick=${() => setAsk(true)}>${t('Finish loading')}<//><//>` : html`<div class="win"><${Star} k="success"/><h1>${t('Everything is loaded')}</h1><p>${t('{n} cartons are on the truck.', { n: num(n) })}</p><section class="card1"><${Scored} s=${s} T=${T}/><${Truck} s=${s} lines=${T.lines} cap=${capOf(s, T)}/><${Mix} s=${s} lines=${T.lines} say=${t}/></section></div><${Foot}><${Big} onClick=${() => finish()}>${t('Finish loading')}<//><//>`}
  ${ask && html`<${Pop} title=${t('{n} cartons are not loaded. Why?', { n: num(all - n) })} onClose=${() => setAsk(false)}><div class="why">${['Truck is full', 'Cartons not ready', 'Cartons torn or damaged', 'Truck has to leave now'].map(w => html`<button type="button" key=${w} onClick=${() => finish(w)}>${t(w)}<${Icon} n="right"/></button>`)}</div><${Big} kind="line" onClick=${() => setAsk(false)}>${t('Keep loading')}<//><//>`}
  ${list && html`<${Pop} title=${t('On this truck')} onClose=${() => setList(false)}><ul class="lst">${order.map(l => html`<li key=${l.a}><${Art} s=${s} a=${l.a} tag n=${l.plan}/><strong class=${l.loaded >= l.plan ? 'gd' : ''}>${num(l.loaded)}/${num(l.plan)}</strong></li>`)}</ul><${Big} kind="line" onClick=${() => setList(false)}>${t('Close')}<//><//>`}`;
};

// ---- supervisor check ----
const Check = ({ s, id }) => {
  const T = tr(s, id), c = T.checks || [], [k, setK] = useState(Math.min(c.filter(x => x !== undefined && x !== null).length, 5)), ph = T.photos || {}, [fix, setFix] = useState(false);
  const upd = f => doit(null, x => f(tr(x, id))), ans = v => { upd(y => { y.checks = [...(y.checks || [])]; y.checks[k] = v; }); buzzOk(); setK(k + 1); setFix(false); }, buzzOk = () => { try { navigator.vibrate?.(30); } catch (e) {} };
  useDemo(T.stage === 1 && k === 5 ? [['Scan the seal', () => upd(y => { y.seal = 'S-20421'; })]] : []);
  if (T.stage > 1) return html`<${Win} title=${t('The truck can leave')} text=${t('{id} is on the road to {s}. The warehouse knows it is coming.', { id, s: site(T.to) })} next=${nextJob(s)}/>`;
  return html`<${Bar} back=${() => k ? setK(k - 1) : go('home')} title=${k < 5 ? t('Question {n} of 5', { n: k + 1 }) : t('Seal the door')} sub=${id + ', ' + T.loader}/><div class="dots">${[0, 1, 2, 3, 4].map(i => html`<i key=${i} class=${i < k ? 'on' : i === k ? 'at' : ''}/>`)}</div>
  ${k < 5 ? html`<div class="pad q1" key=${k}><${Pic} name=${k}/><h1>${t(CHECKS[k])}?</h1><button type="button" class=${'lineb' + (ph[k] ? ' got' : '')} onClick=${() => upd(y => { y.photos = { ...y.photos, [k]: !ph[k] }; })}><${Icon} n=${ph[k] ? 'check' : 'image'}/>${t(ph[k] ? 'Photo added' : 'Add a photo')}</button></div>${fix && html`<${Pop} title=${t('Ask {p} to fix it now', { p: T.loader })} onClose=${() => setFix(false)}><${Big} icon="check" onClick=${() => ans(1)}>${t('It is fixed')}<//><${Big} kind="line" onClick=${() => ans(0)}>${t('Leave it and note it')}<//><//>`}<${Foot}><div class="yn"><${Big} kind="no" icon="x" onClick=${() => setFix(true)}>${t('No')}<//><${Big} kind="yes" icon="check" onClick=${() => ans(1)}>${t('Yes')}<//></div><//>`
    : html`<div class="pad"><p class="lead">${t('Put the seal on the door, then type or scan its number.')}</p><input id="seal" class="code" aria-label=${t('Seal number')} placeholder="S-20421" value=${T.seal || ''} onChange=${e => act(null, x => { tr(x, id).seal = e.target.value.toUpperCase(); })}/><section class="card1"><h2>${t('Loading check')}: ${sum(c)} / 5</h2><ul class="ck">${CHECKS.map((q, i) => html`<li key=${i} class=${c[i] ? 'y' : 'n'}><${Icon} n=${c[i] ? 'check' : 'x'}/>${t(q)}</li>`)}</ul></section></div>
    <${Foot}><${Big} icon="truck" disabled=${!(T.seal || '').trim()} onClick=${() => upd(y => { y.stage = 2; y.eta = '4:30 pm'; })}>${t('Let the truck leave')}<//><//>`}`;
};

// ---- arrival and count ----
const Road = ({ s, id }) => { const T = tr(s, id), n = total(T), room = R.roomFor(s, T.to); useDemo([]); return html`<${Bar} title=${id} sub=${t('Expected at {e}. {n} cartons.', { e: T.eta || '', n: num(n) })}/><div class="pad"><section class="main1"><${Truck} s=${s} lines=${T.lines} cap=${capOf(s, T)}/><${Mix} s=${s} lines=${T.lines} say=${t}/><h2>${T.truck}</h2><p>${s.trucks.find(x => x.no === T.truck).driver}</p></section><${Note} tone=${room >= n ? 'good' : 'warn'} title=${t(room >= n ? 'There is room for all of it' : 'There is not enough room')}>${t('Room for {n} cartons', { n: num(room) })}<//></div><${Foot}><${Big} onClick=${() => { doit(null, x => { tr(x, id).stage = 3; }); go('receive-' + id); }}>${t('It has arrived')}<//><//>`; };
const Receive = ({ s, id }) => {
  const T = tr(s, id), c = T.count || {}, n = sum(Object.values(c)), last = s.m.last?.t === id && s.m.last, upd = f => doit(null, x => f(tr(x, id), x)), [sure, setSure] = useState(false);
  const cur = T.lines.find(l => (c[l.a] || 0) < l.loaded) || T.lines[0], counting = T.stage === 3 && T.sealOk !== undefined && !T.compared;
  useDemo(counting ? [['Scan one carton', () => Scan.count(id, cur.a)], ['Scan the whole truck', () => Scan.countAll(id, 0)], ['Scan it with 2 missing', () => Scan.countAll(id, 2)], ['Scan a wrong carton', () => Scan.count(id, 'ZZZ')]] : []);
  if (T.stage > 3) return html`<${Win} title=${t('The count is saved')} text=${t('Now put the cartons in bins.')} next=${{ to: 'put-' + id, title: id, btn: t('Show me the bins') }}/>`;
  if (T.sealOk === undefined) return html`<${Bar} title=${t('Look at the seal')} sub=${id}/><div class="pad q1"><div class="sealp"><${Icon} n="lock" size=${54}/><strong>${T.seal}</strong></div><h1>${t('Is this the number, and is the seal unbroken?')}</h1></div><${Foot}><div class="yn"><${Big} kind="no" icon="x" onClick=${() => upd(y => { y.sealOk = false; })}>${t('No')}<//><${Big} kind="yes" icon="check" onClick=${() => upd(y => { y.sealOk = true; })}>${t('Yes')}<//></div><//>`;
  if (!T.compared) return html`<${Bar} back=${() => n ? go('home') : upd(y => { delete y.sealOk; })} title=${t('Count the cartons')} sub=${id}/>
    <${Cam} tag=${cur.a} flash=${s.m.flash} onTap=${() => Scan.count(id, cur.a)} onType=${v => Scan.count(id, v)}/>
    <div class="pad tight">${T.sealOk === false && !T.sealPhoto && html`<button type="button" class="lineb warnb" onClick=${() => upd(y => { y.sealPhoto = true; })}><${Icon} n="image"/>${t('Seal was broken. Add a photo')}</button>`}<section class="nx cen"><strong>${num(n)}</strong><p>${t('cartons counted')}</p></section>
    ${last && html`<div class="last"><${Icon} n="check"/><span><b>${R.art(s, last.a).name}</b><small>${last.code}</small></span><button type="button" disabled=${last.dmg} onClick=${() => doit(null, x => { tr(x, id).lines.find(l => l.a === last.a).damaged++; x.m.last.dmg = true; })}>${t(last.dmg ? 'Marked' : 'It is damaged')}</button></div>`}
    <ul class="lst">${T.lines.filter(l => c[l.a]).map(l => html`<li key=${l.a}><${Art} s=${s} a=${l.a}/>${l.damaged > 0 && html`<${Badge} tone="warn">${l.damaged} ${t('damaged')}<//>`}<strong>${num(c[l.a])}</strong></li>`)}</ul>${T.aside > 0 && html`<${Note} tone="warn" title=${t('{n} kept aside', { n: T.aside })}/>`}</div>
    <${Foot}><${Big} disabled=${!n} onClick=${() => setSure(true)}>${t('The truck is empty')}<//><//>
    ${sure && html`<${Pop} title=${t('Did you scan every carton?')} onClose=${() => setSure(false)}><p class="lead">${t('You counted {n}. Next you see if it matches the factory.', { n: num(n) })}</p><${Big} onClick=${() => { setSure(false); upd((y, x) => { y.compared = true; y.lines.forEach(l => { l.arrived = y.count[l.a] || 0; }); x.m.last = null; }); }}>${t('Yes, all of them')}<//><${Big} kind="line" onClick=${() => setSure(false)}>${t('Keep counting')}<//><//>`}`;
  const bad = T.lines.filter(l => l.arrived !== l.loaded), cur2 = bad.find(l => !l.reason);
  const save = () => { upd((y, x) => { y.stage = 4; }); go('put-' + id); };
  return html`<${Bar} back=${() => upd(y => { y.compared = false; y.lines.forEach(l => { l.reason = ''; }); })} title=${t(bad.length ? 'The count is different' : 'Everything matches')} sub=${id}/><div class="pad">
    ${!bad.length && html`<div class="win in"><${Star} k="success"/><h1>${t('{n} cartons, same as loaded', { n: num(n) })}</h1></div>`}
    ${bad.map(l => html`<section class="card1 diff" key=${l.a}><${Art} s=${s} a=${l.a}/><p class="dn">${Math.abs(l.arrived - l.loaded)} ${t(l.arrived < l.loaded ? 'short' : 'extra')}</p><small>${t('Factory loaded {a}. You counted {b}.', { a: num(l.loaded), b: num(l.arrived) })}</small>${l === cur2 || l.reason ? html`<h3>${t('What happened?')}</h3><div class="chips">${(l.arrived < l.loaded ? ['Short in truck', 'Lost on the way', 'I do not know'] : ['Extra in truck', 'Wrong article loaded', 'I do not know']).map(w => html`<button type="button" key=${w} aria-pressed=${l.reason === w} class=${l.reason === w ? 'on' : ''} onClick=${() => upd(y => { y.lines.find(z => z.a === l.a).reason = w; })}>${t(w)}</button>`)}</div>` : ''}</section>`)}</div>
    <${Foot}>${bad.length > 0 && html`<${Big} kind="line" onClick=${() => upd(y => { y.compared = false; y.count = {}; y.lines.forEach(l => { l.reason = ''; l.damaged = 0; }); })}>${t('Count again')}<//>`}<${Big} disabled=${!!cur2} onClick=${save}>${t('Save the count')}<//><//>`;
};

// ---- go to a bin. Used for bin inward and for moves ----
const Go = ({ s, bin, line, q, onRight, action, children }) => {
  const b = s.bins.find(x => x.code === bin && x.site === P), z = s.zones.find(z => z.id === b.zone), near = s.bins.find(x => x.site === P && x.zone === b.zone && x.code !== bin);
  const scan = c => { if (c === bin) { good(); onRight(); } else if (s.bins.some(x => x.site === P && x.code === c)) stopScan({ kind: 'bad', title: t('Wrong bin'), text: t('This is {a}. Go to {b}.', { a: c, b: bin }) }); else stopScan({ kind: 'bad', title: t('This is not a bin'), text: t('Scan the label on the bin.') }); };
  useDemo([['Scan the right bin', () => scan(bin)], ['Scan a wrong bin', () => scan(near.code)]]);
  return html`<div class="pad tight"><section class="goto"><p>${t(action)}</p><div class="what"><${Art} s=${s} a=${line} tag n=${0}/><strong>${num(q)}</strong></div><div class="binc"><small>${t(b.floor)}, ${t(z ? z.name : 'No zone')}</small><strong>${bin}</strong></div></section></div><${Cam} small=${1} what="bin" tag=${bin} onTap=${() => scan(bin)} onType=${scan}/>${children}`;
};
const makeStops = (s, T) => { const held = {}, l = T.lines.flatMap(l => R.suggest(s, T.to, l.a, l.arrived - l.damaged, held).list), k = i => { const b = s.bins.find(b => b.id === i.bin); return (b.floor === 'Ground floor' ? 0 : 1) + b.code; }; return l.map(i => ({ bin: i.bin, code: i.code, a: i.a, q: i.q })).sort((x, y) => k(x).localeCompare(k(y))); };
const Put = ({ s, id }) => {
  const T = tr(s, id), p = T.put, at = p?.at || 0, st = p?.stops[at], [q, setQ] = useState(null), [menu, setMenu] = useState(false);
  useEffect(() => { if (T.stage === 4 && !T.put) act(null, x => { const y = tr(x, id); y.put = { stops: makeStops(x, y), at: 0, here: false, done: {} }; }); }, []);
  const here = p?.here;
  useDemo(T.stage === 4 && p && !here ? null : T.stage === 4 && p ? [['Finish all the other stops', () => { doit(null, x => { const y = tr(x, id); for (const z of y.put.stops.slice(y.put.at)) { R.put(x.bins.find(b => b.id === z.bin), z.a, z.q); y.put.done[z.bin + z.a] = z.q; } y.put.at = y.put.stops.length; y.stage = 5; }); }]] : []);
  if (T.stage === 5) return html`<${Win} title=${t('All cartons are in bins')} text=${t('{n} cartons from {id} are ready to sell.', { n: num(sum(Object.values(p.done))), id })} next=${nextJob(s)}/>`;
  if (!p) return null;
  const move = ok => doit(null, x => { const y = tr(x, id), z = y.put.stops[y.put.at], n = ok ?? z.q; if (n) { R.put(x.bins.find(b => b.id === z.bin), z.a, n); y.put.done[z.bin + z.a] = (y.put.done[z.bin + z.a] || 0) + n; }
    const rest = z.q - n; y.put.here = false; y.put.at++;
    if (rest > 0) { const held = {}; y.put.stops.slice(y.put.at).forEach(w => { const k = w.bin + (R.isBig(x, w.a) ? 'B' : 'S'); held[k] = (held[k] || 0) + w.q; }); y.put.stops.splice(y.put.at, 0, ...R.suggest(x, y.to, z.a, rest, held, z.bin).list.map(i => ({ bin: i.bin, code: i.code, a: i.a, q: i.q }))); }
    if (y.put.at >= y.put.stops.length) y.stage = 5; });
  const v = q ?? st.q, b = s.bins.find(b => b.id === st.bin);
  return html`<${Bar} title=${t('Stop {n} of {m}', { n: at + 1, m: p.stops.length })} sub=${id}/><div class="prog"><${Meter} pct=${100 * at / p.stops.length} label=${at + '/' + p.stops.length}/></div>
  ${!here ? html`<${Go} key=${at} s=${s} bin=${st.code} line=${st.a} q=${st.q} action="Take these cartons to this bin" onRight=${() => { setQ(null); act(null, x => { tr(x, id).put.here = true; }); }}/><${Foot}><${Big} kind="line" onClick=${() => { setQ(null); move(0); }}>${t('This bin is full')}<//><//>`
    : html`<div class="pad q1"><div class="okbin"><${Icon} n="check" size=${30}/>${st.code}</div><h1>${t('How many did you put in?')}</h1><${Art} s=${s} a=${st.a}/><${Step} id="put-q" label=${t('cartons')} value=${v} max=${st.q} onChange=${setQ}/>${v < st.q && html`<p class="lead">${t('The other {n} go to another bin.', { n: st.q - v })}</p>`}</div><${Foot}><${Big} disabled=${!v} onClick=${() => { setQ(null); move(v); }}>${t(at + 1 < p.stops.length || v < st.q ? 'Done, next bin' : 'Done')}<//><//>`}`;
};

// ---- moves ----
const Moves = ({ s }) => {
  const j = s.m.job, list = useMemo(() => j ? [] : R.suggestMoves(s, P, 6), [s.bins, j]);
  useDemo(j && j.at < 2 ? null : []);
  if (!j) return html`<${Bar} title=${t('Move cartons')} sub=${t('Empty the fullest bins first')}/><div class="pad"><ul class="rows">${list.map(m => html`<li key=${m.fromCode + m.code + m.a}><button type="button" onClick=${() => setM({ job: { ...m, at: 0 } })}><span class="qn">${num(m.q)}</span><span><b>${R.art(s, m.a).name}</b><small class="path2">${m.fromCode} <${Icon} n="arrow" size=${15}/> ${m.code}</small></span><${Icon} n="right"/></button></li>`)}</ul>${!list.length && html`<p class="lead">${t('No bin is over-full.')}</p>`}</div>`;
  if (j.at === 3) return html`<${Win} title=${t('{n} cartons moved', { n: num(j.q) })} text=${t('From {a} to {b}', { a: j.fromCode, b: j.code })}/>`;
  return html`<${Bar} back=${() => j.at ? setM({ job: { ...j, at: j.at - 1 } }) : setM({ job: null })} title=${t(j.at === 0 ? 'Go to the full bin' : 'Take them to the new bin')} sub=${t('Step {n} of 2', { n: j.at + 1 })}/>
  <${Go} key=${j.at} s=${s} bin=${j.at ? j.code : j.fromCode} line=${j.a} q=${j.q} action=${j.at ? 'Put these cartons in this bin' : 'Take these cartons out of this bin'} onRight=${() => j.at ? doit(null, x => { R.put(x.bins.find(b => b.id === j.from), j.a, -j.q); R.put(x.bins.find(b => b.id === j.bin), j.a, j.q); x.m.job.at = 3; }) : setM({ job: { ...j, at: 1 } })}/>`;
};

// ---- count a bin ----
const Count = ({ s }) => {
  const c = s.m.cnt, set = o => act(null, x => { x.m.cnt = o === null ? null : { ...x.m.cnt, ...o }; }), next = s.bins.filter(b => b.site === P && b.items.length && !b.counted).sort((a, b) => (R.binInfo(s, b).state === 'over') - (R.binInfo(s, a).state === 'over')).slice(0, 5), b = c && s.bins.find(x => x.id === c.bin), n = c?.n || {};
  const open = v => { const x = s.bins.find(y => y.site === P && y.code === v); if (!x) return stopScan({ kind: 'bad', title: t('This is not a bin'), text: t('Scan the label on the bin.') }); good(); set({ bin: x.id, n: {}, done: false }); };
  useDemo(!c ? [['Scan bin ' + next[0]?.code, () => open(next[0].code)]] : !c.done ? [['Fill in a sample count', () => set({ n: Object.fromEntries(b.items.map((i, k) => [i.a, k ? i.q : Math.max(0, i.q - 1)])) })]] : []);
  if (!c) return html`<${Bar} title=${t('Count a bin')} sub=${t('Scan any bin to begin')}/><${Cam} what="bin" tag=${next[0]?.code} onTap=${() => open(next[0].code)} onType=${open}/><div class="pad tight"><h3>${t('Count these first')}</h3><div class="chips">${next.map(b => html`<button type="button" key=${b.id} onClick=${() => open(b.code)}>${b.code}</button>`)}</div></div>`;
  if (c.done) return html`<${Win} title=${t(c.diff ? 'Sent to Admin' : 'The bin is correct')} text=${c.diff ? t('Difference in {b}: {n}. Stock changes after approval.', { b: b.code, n: c.diff }) : t('{b} matches the system.', { b: b.code })}/>`;
  const end = () => { const d = b.items.map(i => ({ a: i.a, was: i.q, now: n[i.a] || 0 })).filter(x => x.was !== x.now); doit(null, x => { x.bins.find(y => y.id === b.id).counted = 'today'; if (d.length) x.counts.unshift({ id: 'C' + Date.now(), bin: b.id, code: b.code, diff: d, ok: false }); x.m.cnt.done = true; x.m.cnt.diff = sum(d, y => Math.abs(y.was - y.now)); }); };
  return html`<${Bar} back=${() => set(null)} title=${t('Count bin {b}', { b: b.code })} sub=${t('Write what you see')}/><div class="pad">${b.items.map(i => html`<section class="card1 cb1" key=${i.a}><${Art} s=${s} a=${i.a}/><${Step} id=${'cn-' + i.a} label=${R.art(s, i.a).name} value=${n[i.a]} onChange=${v => set({ n: { ...n, [i.a]: v } })}/></section>`)}</div><${Foot}><${Big} disabled=${b.items.some(i => n[i.a] === undefined)} onClick=${end}>${t('I have counted all')}<//><//>`;
};

// ---- find ----
const Find = ({ s }) => {
  const [r, setR] = useState(null), look = v => { const b = s.bins.find(x => x.site === P && x.code === v), a = s.articles.find(x => v.startsWith(x.id)); if (!b && !a) return stopScan({ kind: 'warn', title: t('Nothing found'), text: t('No bin or article has the code {c}.', { c: v }) }); good(); setR(b ? { b: b.id } : { a: a.id }); };
  useDemo([['Scan a bin', () => look('L0098')], ['Scan a carton', () => look('RUN07')]]);
  useEffect(() => { if (s.m.find) { look(s.m.find); setM({ find: null }); } }, [s.m.find]);
  const b = r?.b && s.bins.find(x => x.id === r.b), i = b && R.binInfo(s, b), at = r?.a && s.bins.filter(x => x.site === P && x.items.some(y => y.a === r.a)).map(x => ({ x, q: sum(x.items.filter(y => y.a === r.a), y => y.q) })).sort((p, q) => q.q - p.q);
  return html`<div class="hd"><h1>${t('Find')}</h1><p>${t('Scan a bin or a carton to see what it is')}</p></div><${Cam} tag="RUN07" onTap=${() => look('RUN07')} onType=${look}/><div class="pad tight">
    ${!r && html`<p class="lead mid">${t('A carton shows where the same article is kept. A bin shows what is inside.')}</p>`}
    ${b && html`<section class="card1"><div class="bt"><h2>${b.code}</h2><${Badge} tone=${{ over: 'bad', near: 'warn', nocap: 'warn' }[i.state] || 'good'}>${t(R.STATE[i.state])}<//></div><p>${t(b.floor)}, ${t(s.zones.find(z => z.id === b.zone)?.name || 'No zone')}</p><ul class="lst">${b.items.map(y => html`<li key=${y.a}><${Art} s=${s} a=${y.a}/><strong>${num(y.q)}</strong></li>`)}</ul></section>`}
    ${at && html`<section class="card1"><${Art} big=${1} s=${s} a=${r.a} tag/><p class="dn">${num(sum(at, y => y.q))} <small>${t('cartons in {n} bins', { n: at.length })}</small></p><ul class="lst">${at.slice(0, 5).map(({ x, q }) => html`<li key=${x.id}><span class="art"><b>${x.code}</b><small>${t(x.floor)}, ${t(s.zones.find(z => z.id === x.zone)?.name || 'No zone')}</small></span><strong>${num(q)}</strong></li>`)}</ul></section>`}</div>`;
};

// ---- me ----
const Me = ({ s }) => {
  const [who, job, place] = PEOPLE[s.m.role], mine = scores(s, who), avg = average(mine), [o1, o2, o3] = R.SCORE.order[R.SCORE.empty], P3 = R.SCORE.points;
  useDemo([]);
  return html`<div class="hd me2"><div><h1>${t(who)}</h1><p>${t(job)}, ${t(place)}</p></div><${LogOut} s=${s}/></div><div class="pad">
    ${s.m.role === 'loader' && html`<section class="card1"><div class="ring" style=${{ '--p': avg + '%' }}><strong>${avg}</strong><small>${t('out of 100')}</small></div><h2 class="mid">${t('Your loading score')}</h2><ul class="lst">${mine.slice(0, 4).map(p => html`<li key=${p[0]}><span class="art"><b>${p[0]}</b><small>${p[3]}</small></span><strong>${p[2]}</strong></li>`)}</ul></section>
    <section class="card1"><h2>${t('How to get a high score')}</h2><p>${t('Load the cartons with the most points first.')}</p><ul class="lst pts">${[['pre', 'Any speed', R.SCORE.pre], [o1, 'Same speed as the truck', P3[0]], [o2, 'Next', P3[1]], [o3, 'Last', P3[2]]].map(([g, x, n]) => html`<li key=${g}><span class="art"><span class="tags">${g === 'pre' ? html`<${PreTag} g="any">${t('Pre-booked')}<//>` : html`<${Sp} g=${g}/>`}</span><small>${t(x)}</small></span><strong>${n}</strong></li>`)}</ul><p>${t('An empty truck counts as Fast. You lose no points for cartons the factory does not have.')}</p><p>${t('Damage, missing cartons and time do not change the score.')}</p></section>`}
    <section class="card1"><h2><${Icon} n="globe"/> ${t('Language')}</h2><div class="seg" role="radiogroup" aria-label=${t('Language')}>${[['en', 'English'], ['hi', 'हिन्दी']].map(([k, n]) => html`<button type="button" role="radio" key=${k} aria-checked=${s.m.lang === k} class=${s.m.lang === k ? 'on' : ''} onClick=${() => setM({ lang: k })}>${n}</button>`)}</div></section></div>`;
};
Object.assign(window, { jobs, SCREENS: { home: Home, start: Start, load: Load, check: Check, road: Road, receive: Receive, put: Put, moves: Moves, count: Count, find: Find, me: Me } });
})();
