import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Screen, Midnight } from './Screen';
import { Phone } from './Phone';
import { OPENS, unseal } from './porra';
import type { Porra } from './types';
import './styles.css';

const route = () => decodeURIComponent(location.hash.replace(/^#\/?/, ''));
function App() {
  const [r, set] = useState(route()); useEffect(() => { const f = () => set(route()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  if (r === 'pantalla') return <Screen />;
  if (r === 'porra') return <Open />;
  if (/^[A-Za-z]{4}$/.test(r)) return <Phone key={r} code={r.toUpperCase()} />;
  return <Home />;
}
function Home() {
  const [c, set] = useState('');
  return <main class="page narrow stack mid"><div class="logo">🍾</div><h1>Cap d'any,<br />però no tant</h1><Midnight />
    <form class="stack" onSubmit={(e) => { e.preventDefault(); if (c.length === 4) location.hash = '/' + c; }}><input class="codein" value={c} maxLength={4} autoCapitalize="characters" autoComplete="off" spellcheck={false} placeholder="CODI" aria-label="Codi de la sala" onInput={(e) => { const v = e.currentTarget.value.toUpperCase().replace(/[^A-Z]/g, ''); e.currentTarget.value = v; set(v); }} /><button class="btn main xl" disabled={c.length !== 4}>Entrar a la sala</button></form>
    <hr /><a class="btn" href="#/pantalla">📺 Fer de pantalla de tots</a><a class="btn ghost" href="#/porra">🔮 Obrir una porra segellada</a></main>;
}
function Open() {
  const [p, set] = useState<Porra | null>(null), [e, setE] = useState(''), early = Date.now() < OPENS;
  return <main class="page narrow stack mid"><div class="logo">{p ? '🔓' : '🔐'}</div><h1>La porra del 2027</h1>
    {early ? <p>Encara no. S'obre el 31 de desembre de 2027. Tramposos.</p> : !p && <><p>Tria el fitxer «porra-2027-segellada».</p><input type="file" accept=".json,application/json" aria-label="Fitxer de la porra" onChange={async (x) => { try { set(unseal(await x.currentTarget.files![0].text())); setE(''); } catch { setE('Aquest fitxer no és una porra.'); } }} />{e && <p class="warn card">{e}</p>}</>}
    {p && p.q.map((q, i) => <div class="card stack tight left"><b>{q}</b>{p.by.map((b) => <span><u>{b.name}</u>: {b.a[i] || 'en blanc'}</span>)}</div>)}
    <a class="btn ghost" href="#/">Tornar</a></main>;
}
render(<App />, document.getElementById('app')!);
