// The app header. Built from the TailAdmin design system: "Mobile Header navigation" (Default, Advance, Search, Profile details),
// the open mobile menu and the Notifications panel. Icons in img/icons are the design system's own files.
(() => {
const I = ({ n, size = 24 }) => html`<img class="hi1" src=${'img/icons/' + n + '.svg'} width=${size} height=${size} alt=""/>`;
const Logo = () => html`<img class="mark" src="img/asian-logo.svg" width="109" height="30" alt="Asian One"/>`;
const HB = ({ n, label, open, dot, ...p }) => html`<button type="button" class="hb" aria-label=${label} aria-expanded=${open} ...${p}><${I} n=${n}/>${dot && html`<i class="dot"/>`}</button>`;
const Item = ({ n, on, badge, children, ...p }) => html`<button type="button" class=${'navi' + (on ? ' on' : '')} aria-current=${on ? 'page' : null} ...${p}><${I} n=${n}/><span>${children}</span>${badge > 0 && html`<b class="nb">${badge}</b>`}</button>`;
// Pages that each person can open from the menu.
const WORK = { loader: [['start', 'truck', 'Load a new truck']], supervisor: [], store: [['moves', 'move', 'Move cartons'], ['count', 'count', 'Count a bin']] };

const Menu = ({ s, to, close, n }) => {
  const r = useRef(), at = getRoute(), work = WORK[s.m.role]; useEffect(() => r.current.focus(), []);
  return html`<nav class="side" aria-label=${t('Menu')} tabindex="-1" ref=${r}><div class="sidet"><${HB} n="close" label=${t('Close')} onClick=${close}/><${Logo}/></div>
    <h2>${t('Menu')}</h2>${[['home', 'home', 'Home', n], ['find', 'search', 'Find'], ['me', 'user', 'Me']].map(([x, i, w, b]) => html`<${Item} key=${x} n=${i} on=${at === x} badge=${b} onClick=${() => to(x)}>${t(w)}<//>`)}
    ${work.length > 0 && html`<h2>${t('Work')}</h2>${work.map(([x, i, w]) => html`<${Item} key=${x} n=${i} on=${at === x} onClick=${() => to(x)}>${t(w)}<//>`)}`}</nav>`;
};
const SearchBox = ({ s, to }) => {
  const [q, setQ] = useState(''), k = q.trim().toUpperCase(), has = x => x.toUpperCase().includes(k);
  const l = !k ? [] : [...s.articles.filter(a => has(a.id) || has(a.name)).slice(0, 4).map(a => [a.id, a.name, a.colour + ', ' + t('size') + ' ' + a.sizes]), ...s.bins.filter(b => b.site === 'M4' && has(b.code)).slice(0, 4).map(b => [b.code, b.code, t(b.floor)])];
  const open = c => { setM({ find: c }); to('find'); };
  return html`<form class="hpan srch" role="search" onSubmit=${e => { e.preventDefault(); if (l[0]) open(l[0][0]); }}><label class="sfld"><${I} n="search-field" size=${20}/><input autofocus ref=${e => e && !e.done && (e.done = 1, e.focus())} autocomplete="off" aria-label=${t('Search bin or article')} placeholder=${t('Search bin or article')} value=${q} onChange=${e => setQ(e.target.value)}/></label>
    ${k && (l.length ? html`<div class="res">${l.map(([c, a, b]) => html`<button type="button" key=${c} onClick=${() => open(c)}><b>${a}</b><small>${b}</small></button>`)}</div>` : html`<p class="none1" role="status">${t('Nothing found')}</p>`)}</form>`;
};
const Bell = ({ l, to, close }) => html`<section class="hpan bell" aria-label=${t('Notifications')}><header><h2>${t('Notifications')}</h2><${HB} n="close" label=${t('Close')} onClick=${close}/></header>
  ${l.length ? html`<ul>${l.map(j => html`<li key=${j.to}><button type="button" onClick=${() => to(j.to)}><i><${I} n="truck"/></i><span><b>${j.head}</b><span>${j.text}</span><small>${j.title}<em/>${j.btn}</small></span></button></li>`)}</ul>` : html`<p class="none1"><b>${t('Nothing is waiting for you')}</b>${t('New work appears here on its own.')}</p>`}</section>`;
const Profile = ({ s, to, out }) => { const [who, job, place] = PEOPLE[s.m.role], hi = s.m.lang === 'hi'; return html`<section class="hpan prof" aria-label=${t('Me')}><div class="pid"><b>${t(who)}</b><small>${t(job)}, ${t(place)}</small></div>
  <div class="pac"><${Item} n="user" onClick=${() => to('me')}>${t(s.m.role === 'loader' ? 'Your loading score' : 'Me')}<//><button type="button" class="navi" onClick=${() => setM({ lang: hi ? 'en' : 'hi' })}><${I} n="globe" size=${24}/><span>${t('Language')}</span><b class="lchip">${hi ? 'हिन्दी' : 'English'}</b></button></div>
  <button type="button" class="navi red" onClick=${out}><${I} n="exit" size=${20}/><span>${t('Log out')}</span></button></section>`; };

const Head = ({ back }) => {
  const s = getState(), [open, setOpen] = useState(''), close = () => setOpen(''), flip = k => () => setOpen(open === k ? '' : k), to = r => { close(); go(r); };
  useEffect(() => { if (!open || open === 'out') return; const old = document.activeElement, h = e => e.key === 'Escape' && close(); addEventListener('keydown', h); return () => { removeEventListener('keydown', h); old?.isConnected && old.focus?.(); }; }, [open]);
  if (!s.m.auth.in) return html`<header class="head basic">${back ? html`<button type="button" class="hb" aria-label=${t('Back')} onClick=${back}><${Icon} n="left" size=${24}/></button>` : html`<i/>`}<${Logo}/><i/></header>`;
  const [who] = PEOPLE[s.m.role], l = jobs(s), bell = t('Notifications') + (l.length ? ', ' + l.length : '');
  return html`${open && open !== 'out' && html`<div class="scrim" onClick=${close}/>`}
  <header class=${'head' + (open ? ' open' : '')}><${HB} n="menu" label=${t('Menu')} open=${open === 'menu'} onClick=${flip('menu')}/><${Logo}/><div><${HB} n="search" label=${t('Search')} open=${open === 'search'} onClick=${flip('search')}/><${HB} n="bell" label=${bell} open=${open === 'bell'} dot=${l.length > 0} onClick=${flip('bell')}/><button type="button" class="hb" aria-label=${t(who) + ', ' + t('Me')} aria-expanded=${open === 'me'} onClick=${flip('me')}><span class="av">${[...t(who)][0]}</span></button></div>
    ${open === 'search' && html`<${SearchBox} s=${s} to=${to}/>`}${open === 'bell' && html`<${Bell} l=${l} to=${to} close=${close}/>`}${open === 'me' && html`<${Profile} s=${s} to=${to} out=${() => setOpen('out')}/>`}</header>
  ${open === 'menu' && html`<${Menu} s=${s} to=${to} close=${close} n=${l.length}/>`}${open === 'out' && html`<${OutPop} s=${s} onClose=${close}/>`}`;
};
Object.assign(window, { Head });
})();
