// The phone, its tab bar, and the demo panel beside it.
(() => {
const TABS = [['home', 'Home', 'home'], ['find', 'Find', 'scan'], ['me', 'Me', 'user']];
const Controls = ({ s, done }) => { const l = useDemoList(); return html`
  <h2>Skip login and use the app as</h2><div class="who">${Object.entries(PEOPLE).map(([k, p]) => html`<button type="button" key=${k} aria-pressed=${s.m.auth.in && s.m.role === k} class=${s.m.auth.in && s.m.role === k ? 'on' : ''} onClick=${() => { setM({ alert: null }); enterAs(k); done?.(); }}>${p[1]}</button>`)}</div>
  ${l.length > 0 && html`<h2>Try on this screen</h2><div class="tryb">${l.map((d, i) => html`<button type="button" key=${d[0]} disabled=${!!s.m.alert} onClick=${() => { runDemo(i); done?.(); }}>${d[0]}</button>`)}</div>`}
  <h2>Try at any time</h2><div class="tryb"><button type="button" onClick=${() => { setM({ lang: s.m.lang === 'hi' ? 'en' : 'hi' }); done?.(); }}>${s.m.lang === 'hi' ? 'Switch to English' : 'Switch to Hindi'}</button><button type="button" onClick=${() => { const q = s.m.queue; act(s.m.offline && q ? t('{n} scans are sent', { n: q }) : null, x => { x.m.offline = !x.m.offline; x.m.queue = 0; }); done?.(); }}>${s.m.offline ? 'Bring the internet back' : 'Lose the internet'}</button>${s.m.auth.in && html`<button type="button" onClick=${() => { lockIdle(); done?.(); }}>Leave the phone unused</button>`}<button type="button" onClick=${() => { reset(); done?.(); }}>Start again from login</button></div>`; };
class Guard extends React.Component { constructor(p) { super(p); this.state = { bad: 0 }; } static getDerivedStateFromError() { return { bad: 1 }; } componentDidCatch(e) { console.error(e); } render() { return this.state.bad ? html`<div class="pad"><p class="lead">This screen could not open.</p><${Big} onClick=${() => { this.setState({ bad: 0 }); reset(); }}>Start again<//></div>` : this.props.children; } }
const App = () => {
  const s = useStore(), r = getRoute(), m = r.match(/^([a-z]+)(?:-(TR-\d+))?$/) || [], ok = SCREENS[m[1]] && (!m[2] || tr(s, m[2])) && (m[2] || !['load', 'check', 'road', 'receive', 'put'].includes(m[1])), k = ok ? m[1] : 'home', inn = s.m.auth.in, V = SCREENS[k], tab = inn && TABS.some(x => x[0] === k), to = getToast(), [demo, setDemo] = useState(false), box = useRef();
  useEffect(() => { if (box.current) box.current.scrollTop = 0; document.documentElement.lang = s.m.lang; }, [r, s.m.lang]);
  useEffect(() => { if (k !== 'moves' && s.m.job) setM({ job: null }); if (k !== 'count' && s.m.cnt) setM({ cnt: null }); }, [k]);
  return html`<div class="stage"><aside class="panel"><h1>Asian One mobile app</h1><p>Working prototype with sample data. Start with the login, or skip it below.</p><${Controls} s=${s}/></aside>
  <div class=${'phone' + (s.m.lang === 'hi' ? ' hindi' : '')}><div class="screen" inert=${s.m.alert ? '' : undefined}>
    <button type="button" class="demob" onClick=${() => setDemo(true)}>Sample data<span>Demo controls</span></button>
    ${s.m.offline && html`<div class="off" role="status"><${Icon} n="offline" size=${18}/>${t(inn ? 'No internet. Keep working.' : 'No internet')}${s.m.queue > 0 && html`<b>${t('{n} saved on this phone', { n: s.m.queue })}</b>`}</div>`}
    ${tab && html`<${Head}/>`}
    <main class=${'v ' + (inn ? k : 'login')} ref=${box}><${Guard} key=${inn ? r + s.m.role : 'login'}>${inn ? html`<${V} s=${s} id=${m[2]}/>` : html`<${Login} s=${s}/>`}<//></main>
    ${tab && html`<nav class="tabbar" aria-label="Main">${TABS.map(([x, n, i]) => html`<a key=${x} href=${'#' + x} class=${k === x ? 'on' : ''} aria-current=${k === x ? 'page' : null}><${Icon} n=${i} size=${26}/>${t(n)}</a>`)}</nav>`}
    </div>
    ${to && html`<div class="tst" role="status"><${Icon} n="check"/>${to.msg}</div>`}
    ${demo && html`<div class="democ"><${Pop} title="Demo controls" onClose=${() => setDemo(false)}><${Controls} s=${s} done=${() => setDemo(false)}/><//></div>`}
    ${s.m.alert && html`<${Alert} a=${s.m.alert}/>`}</div></div>`;
};
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);
})();
