import { Component, render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Screen } from './Screen';
import { Phone } from './Phone';
import { unseal } from './porra';
import { keepKey } from './nit';
import type { Porra } from './types';
import './styles.css';
import './hub.css';

const route = () => decodeURIComponent(location.hash.replace(/^#\/?/, ''));
keepKey(route());
function App() {
  const [r, set] = useState(route()); useEffect(() => { const f = () => { keepKey(route()); set(route()); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  if (r === 'pantalla' || r.startsWith('pantalla/')) return <Screen />;
  if (r === 'porra') return <Open />;
  if (/^[A-Za-z]{4}$/.test(r)) return <Phone key={r} code={r.toUpperCase()} />;
  return <Home />;
}
function Home() {
  const [c, set] = useState('');
  return <main class="page narrow stack mid"><div class="logo">🍾</div><h1 class="title">Pessigàvers<br />de Cap d'Any</h1>
    <form class="stack" onSubmit={(e) => { e.preventDefault(); if (c.length === 4) location.hash = '/' + c; }}><input class="codein" value={c} maxLength={4} autoCapitalize="characters" autoComplete="off" spellcheck={false} placeholder="CODI" aria-label="Codi de la sala" onInput={(e) => { const v = e.currentTarget.value.toUpperCase().replace(/[^A-Z]/g, ''); e.currentTarget.value = v; set(v); }} /><button class="btn main xl" disabled={c.length !== 4}>Entrar a la sala</button></form>
    <hr /><a class="btn" href="#/pantalla">📺 Fer de pantalla de tots</a><a class="btn ghost" href="#/porra">🔮 Obrir una porra guardada</a></main>;
}
function Open() {
  const [p, set] = useState<Porra | null>(null), [e, setE] = useState('');
  return <main class="page narrow stack mid"><div class="logo">{p ? '🔓' : '🔮'}</div><h1>La porra del 2027</h1>
    {!p && <><p>Tria el fitxer «porra-2027».</p><input type="file" accept=".json,application/json" aria-label="Fitxer de la porra" onChange={async (x) => { try { set(unseal(await x.currentTarget.files![0].text())); setE(''); } catch { setE('Aquest fitxer no és una porra.'); } }} />{e && <p class="warn card">{e}</p>}</>}
    {p && p.q.map((q, i) => <div class="card stack tight left"><b>{q}</b>{p.by.map((b) => <span><u>{b.name}</u>: {([] as string[]).concat(b.a[i] || []).join(', ') || 'en blanc'}</span>)}</div>)}
    <a class="btn ghost" href="#/">Tornar</a></main>;
}
/** A blank page is the worst thing that can happen tonight. */
class Safe extends Component<{ children: any }, { bad: boolean }> {
  state = { bad: false };
  componentDidCatch(e: unknown) { console.error(e); this.setState({ bad: true }); }
  render() { return this.state.bad ? <main class="page narrow stack mid"><div class="logo">🤕</div><h1>Alguna cosa ha petat</h1><p>No has perdut res: recarrega i tornes on eres.</p><button class="btn main xl" onClick={async () => { try { await fetch(location.pathname + location.search, { cache: 'reload' }); } catch { /* */ } location.reload(); }}>Recarregar</button></main> : this.props.children; }
}
render(<Safe><App /></Safe>, document.getElementById('app')!);
