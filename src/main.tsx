import { Component, render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Screen } from './Screen';
import { Phone } from './Phone';
import { keepKey } from './nit';
import './styles.css';
import './hub.css';

const route = () => decodeURIComponent(location.hash.replace(/^#\/?/, ''));
keepKey(route());
function App() {
  const [r, set] = useState(route()); useEffect(() => { const f = () => { keepKey(route()); set(route()); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  if (r === 'pantalla' || r.startsWith('pantalla/')) return <Screen />;
  if (/^[A-Za-z]{4}$/.test(r)) return <Phone key={r} code={r.toUpperCase()} />;
  return <Home />;
}
function Home() {
  const [c, set] = useState('');
  return <main class="page narrow stack mid"><div class="logo">🍾</div><h1 class="title">El concurs<br />de Cap d'Any</h1>
    <form class="stack" onSubmit={(e) => { e.preventDefault(); if (c.length === 4) location.hash = '/' + c; }}><input class="codein" value={c} maxLength={4} autoCapitalize="characters" autoComplete="off" spellcheck={false} placeholder="CODI" aria-label="Codi de la sala" onInput={(e) => { const v = e.currentTarget.value.toUpperCase().replace(/[^A-Z]/g, ''); e.currentTarget.value = v; set(v); }} /><button class="btn main xl" disabled={c.length !== 4}>Entrar a la sala</button></form>
    <hr /><a class="btn" href="#/pantalla">📺 Fer de pantalla de tots</a></main>;
}
/** A blank page is the worst thing that can happen tonight. */
class Safe extends Component<{ children: any }, { bad: boolean }> {
  state = { bad: false };
  componentDidCatch(e: unknown) { console.error(e); this.setState({ bad: true }); }
  render() { return this.state.bad ? <main class="page narrow stack mid"><div class="logo">🤕</div><h1>Alguna cosa ha petat</h1><p>No has perdut res: recarrega i tornes on eres.</p><button class="btn main xl" onClick={async () => { try { await fetch(location.pathname + location.search, { cache: 'reload' }); } catch { /* */ } location.reload(); }}>Recarregar</button></main> : this.props.children; }
}
render(<Safe><App /></Safe>, document.getElementById('app')!);
