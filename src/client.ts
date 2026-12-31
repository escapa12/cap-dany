// A phone. It only knows the last state the host sent.
import { chan, LOCAL, type Chan } from './net';
import type { Act } from './engine';
import { faceOf, setFace } from './faces';
import { BUILD, update } from './version';
import type { Pid, S } from './types';

export const TEST = new URLSearchParams(location.search).has('prova'); // ?prova: each tab is a different person, over the real network
const store = LOCAL || TEST ? sessionStorage : localStorage;
export const myId = (): Pid => { let id = store.getItem('capdany-id'); if (!id) { id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join(''); store.setItem('capdany-id', id); } return id; };
export const me0 = (): { name: string; emoji: string } => { try { return JSON.parse(store.getItem('capdany-me') ?? '') } catch { return { name: '', emoji: '' }; } };
export const saveMe = (m: { name: string; emoji: string }) => store.setItem('capdany-me', JSON.stringify(m));

export class Client {
  s: S | null = null; pid = myId(); at = 0; up = false; skew = -Infinity;
  private main: Chan; private own: Chan; private q: { id: string; a: any; ok?: () => void }[] = []; private subs = new Set<() => void>(); private ints: number[]; private n = 0; private liveAt = 0;
  constructor(public code: string) {
    this.main = chan('cd-' + code, (m) => {
      if (m.t !== 's') return;
      if (m.b !== BUILD) void update(m.b);
      // the message that took the least time to arrive gives the best clock
      this.skew = Math.max(this.skew, m.now - Date.now()); this.at = Date.now(); this.s = m.s; this.want(); this.draw();
    }, (ok) => { this.up = ok; if (ok) this.hi(); this.draw(); });
    this.own = chan(`cd-${code}-${this.pid}`, (m) => { if (m.t === 'hey') { this.wantAt = 0; this.want(); } if (m.t === 'f') { for (const x of m.l) setFace(x.id, x.v, x.d); this.draw(); } if (m.t !== 'ok') return; const i = this.q.findIndex((x) => x.id === m.id); if (i < 0) return; const [x] = this.q.splice(i, 1); x.ok?.(); this.flush(); this.draw(); }, (ok) => { if (ok) { this.wantAt = 0; this.want(); this.flush(); } });
    this.ints = [window.setInterval(() => this.ping(), 8000), window.setInterval(() => this.flush(), 1500), window.setInterval(() => this.draw(), 1000)];
    document.addEventListener('visibilitychange', this.back);
  }
  private back = () => { if (document.visibilityState === 'visible') { this.skew = -Infinity; this.hi(); } };
  close() { this.ints.forEach(clearInterval); document.removeEventListener('visibilitychange', this.back); this.main.close(); this.own.close(); }
  sub(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }
  private draw() { this.subs.forEach((f) => f()); }
  private wantAt = 0;
  /** asks for the faces it doesn't have yet */
  private want() { if (!this.s) return; const s = this.s, joined = s.players.some((p) => p.id === this.pid), ids = [...(joined ? s.players.filter((p) => p.fv && !faceOf(p.id, p.fv)).map((p) => p.id) : []), ...Object.entries(s.gfv ?? {}).filter(([n, v]) => !faceOf('g:' + n, v) && !(joined && s.players.some((p) => p.fv && p.name === n))).map(([n]) => 'g:' + n)]; if (!ids.length || Date.now() - this.wantAt < 4000) return; this.wantAt = Date.now(); this.own.send({ t: 'want', ids }); }
  /** Still here. Once the host knows this phone, only the host gets it: on the common channel all the others would receive it too. */
  private ping() { if (this.up && !this.lost && this.s?.on.includes(this.pid)) this.own.send({ t: 'p' }); else this.hi(); }
  private hi() { this.main.send({ t: 'hi', pid: this.pid }); }
  now() { return Date.now() + (Number.isFinite(this.skew) ? this.skew : 0); }
  get lost() { return !!this.s && Date.now() - this.at > 13000; }
  get pending() { return this.q.length; }
  private flush() { const x = this.q[0]; if (x) this.own.send({ t: 'a', id: x.id, a: x.a }); }
  /** Resolves when the host has it. Resent until then, in order. */
  send(a: Act | { t: 'part'; x: number; k: string; i: number; n: number; b: string }): Promise<void> {
    return new Promise((ok) => { this.q.push({ id: Date.now().toString(36) + this.n++, a, ok }); if (this.q.length === 1) { this.hi(); this.flush(); } this.draw(); });
  }
  /** Live duel data: may get lost, at most 3 a second. */
  live(d: any, force = false) { if (!force && Date.now() - this.liveAt < 330) return; this.liveAt = Date.now(); this.own.send({ t: 'l', d }); }
  async clip(x: number, b64: string, onP: (p: number) => void) {
    const SZ = 32000, n = Math.ceil(b64.length / SZ), k = Date.now().toString(36);
    for (let i = 0; i < n; i++) { onP(i / n); await this.send({ t: 'part', x, k, i, n, b: b64.slice(i * SZ, (i + 1) * SZ) }); }
    onP(1);
  }
}
