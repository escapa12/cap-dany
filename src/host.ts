// The host device (the screen everybody looks at) owns the game. State in localStorage, voice notes in IndexedDB: a reload loses nothing.
import { chan, type Chan } from './net';
import { act, counts, GAMES, guestFaces, guestList, newFull, tick, type Act } from './engine';
import { decode } from './audio';
import { setFace } from './faces';
import { BUILD } from './version';
import type { Full, Pid } from './types';

const SAVE = 'capdany-host';
export const saved = (): Full | null => { try { const f = JSON.parse(localStorage.getItem(SAVE) ?? 'null'); return f?.s?.code ? f : null; } catch { return null; } };
export const forget = () => { localStorage.removeItem(SAVE); idb((s) => s.delete(IDBKeyRange.bound('0', '9~'))).catch(() => {}); };
// what belongs to the night and not to a room: guests, own jokes, faces and pictures survive a new room
const KEPT = 'capdany-kept';
const withKept = (f: Full): Full => { try { const k = JSON.parse(localStorage.getItem(KEPT) ?? 'null'); if (k) { Object.assign(f.h, k); f.s.guests = guestList(k.own?.guests ?? '').map((x) => x.n); f.s.title = k.own?.title; } } catch { /* */ } return f; };
export const picKey = (id: string) => 'pic-' + id;
export const savePic = (id: string, d: string) => idb((s) => s.put(d, picKey(id)));
export const getPic = (id: string) => idb((s) => s.get(picKey(id))) as Promise<string | undefined>;
export const dropPic = (id: string) => idb((s) => s.delete(picKey(id)));
const newCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVXZ'[Math.floor(Math.random() * 21)]).join('');

function idb<T>(fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((ok, ko) => {
    const o = indexedDB.open('capdany', 1); o.onupgradeneeded = () => o.result.createObjectStore('clips'); o.onerror = () => ko(o.error);
    o.onsuccess = () => { const q = fn(o.result.transaction('clips', 'readwrite').objectStore('clips')); q.onsuccess = () => { ok(q.result); o.result.close(); }; q.onerror = () => { ko(q.error); o.result.close(); }; };
  });
}

export class Host {
  full: Full; up = false; clash = false;
  /** last live message of each player in a duel */ live: Record<Pid, any> = {};
  private subs = new Set<() => void>();
  private main: Chan; private lines = new Map<Pid, Chan>(); private seen = new Map<Pid, number>(); private done = new Map<Pid, string[]>();
  private parts = new Map<string, string[]>(); private clips = new Map<string, Float32Array>();
  private id = Math.random().toString(36).slice(2); private timer = 0; private last = 0; private ints: number[] = [];

  constructor(f: Full | null) {
    // a game that this version no longer has, or has changed
    const g = f?.s.g; if (f && g && (!GAMES[g.k] || g.u === undefined || (g.k === 'reves' && !g.d.tema) || (g.k === 'bomba' && !g.d.guess) || (g.k === 'milio' && !g.d.hits) || (g.k === 'excusa' && g.d.jury === undefined))) { f.s.g = null; f.s.phase = 'menu'; }
    // a contest that began with the old predictions
    if (f?.s.show) { const sh = f.s.show as any, n = (k: string) => (k === 'porra' ? 'propos' : k); sh.opts = sh.opts.map(n); sh.sel = sh.sel && n(sh.sel); for (const x of sh.done) x.k = n(x.k); }
    if (f) { f.s.log = f.s.log.filter((l) => GAMES[l.k]); delete (f.h as any).porra; }
    this.full = f ?? withKept(newFull(newCode())); this.full.s.cnt = counts(this.full); this.save(); this.faces();
    this.main = chan('cd-' + this.full.s.code, (m) => {
      if (m.t === 'hi' && typeof m.pid === 'string') { this.beat(m.pid); this.line(m.pid); this.soon(); }
      if (m.t === 's' && m.h !== this.id) { this.clash = true; this.draw(); }
    }, (ok) => { this.up = ok; if (ok) this.push(); this.draw(); });
    for (const p of this.full.s.players) if (p.phone) { this.line(p.id); if (this.full.s.on.includes(p.id)) this.beat(p.id); }
    this.ints = [window.setInterval(() => this.set(tick(this.full, this.online(), Date.now())), 250), window.setInterval(() => this.push(), 5000)];
  }
  close() { this.ints.forEach(clearInterval); clearTimeout(this.timer); this.main.close(); this.lines.forEach((c) => c.close()); }
  sub(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }
  private draw() { this.subs.forEach((f) => f()); }
  private beat(p: Pid) { this.seen.set(p, Date.now()); }
  private online() { const t = Date.now() - 25000; return this.full.s.players.filter((p) => p.phone && (this.seen.get(p.id) ?? 0) > t).map((p) => p.id); }
  private kept = '';
  private save() { try { localStorage.setItem(SAVE, JSON.stringify(this.full)); const { own, pics, app, gf, used, nit } = this.full.h, k = JSON.stringify({ own, pics, app, gf, used, nit }); if (k !== this.kept) { this.kept = k; localStorage.setItem(KEPT, k); } } catch { /* full */ } }
  private set(f: Full) { if (f === this.full) return; if (f.s.g?.x !== this.full.s.g?.x && f.s.g?.st !== 'r') this.live = {}; /* the result keeps the last picture */ f.s.cnt = counts(f); this.full = f; this.faces(); this.save(); this.soon(); this.draw(); }
  private gkey: unknown[] = []; private gf: Record<string, string> = {};
  private faces() {
    const h = this.full.h, key = [h.own.guests, Object.values(h.gf ?? {}).join('').length, Object.values(h.app ?? {}).join('').length];
    if (key.some((x, i) => x !== this.gkey[i])) { this.gkey = key; this.gf = guestFaces(h); }
    this.full.s.gfv = Object.fromEntries(Object.entries(this.gf).map(([n, d]) => [n, d.length])); for (const [n, d] of Object.entries(this.gf)) setFace('g:' + n, d.length, d);
    for (const p of this.full.s.players) { const d = this.full.h.faces?.[p.id]; if (d && p.fv) setFace(p.id, p.fv, d); } }
  do(a: Act) { this.set(act(this.full, null, a, Date.now())); }

  private push() { clearTimeout(this.timer); this.timer = 0; this.last = Date.now(); this.main.send({ t: 's', h: this.id, now: Date.now(), b: BUILD, s: this.full.s }); }
  /** at most one state every 200 ms (400 with 17 people: each one is delivered to everybody), always ending with the newest */
  private soon() { if (!this.timer) this.timer = window.setTimeout(() => this.push(), Math.max(0, 200 + 12 * this.full.s.on.length - (Date.now() - this.last))); }

  private line(pid: Pid) {
    if (this.lines.has(pid) || this.lines.size > 60) return;
    const c = chan(`cd-${this.full.s.code}-${pid}`, (m) => {
      this.beat(pid);
      if (m.t === 'l') { this.live[pid] = { ...m.d, _t: Date.now() }; this.draw(); return; }
      if (m.t === 'want' && Array.isArray(m.ids)) {
        // several faces per message: 17 phones arriving at once must not go over the messages-per-second limit
        let l: { id: string; v: number; d: string }[] = [], size = 0; const go = () => { if (l.length) c.send({ t: 'f', l }); l = []; size = 0; };
        for (const id of m.ids.slice(0, 60)) {
          const p = this.full.s.players.find((x) => x.id === id), g = String(id).startsWith('g:') ? this.gf[id.slice(2)] : undefined, d = g ?? this.full.h.faces?.[id], v = g ? g.length : p?.fv;
          if (d && v) { if (size + d.length > 150000) go(); l.push({ id, v, d }); size += d.length; }
        }
        go(); return;
      }
      if (m.t !== 'a' || typeof m.id !== 'string') return;
      // answers are resent until acknowledged: do each one only once
      const d = this.done.get(pid) ?? []; this.done.set(pid, d);
      if (!d.includes(m.id)) { d.push(m.id); if (d.length > 60) d.shift(); if (m.a.t === 'part') this.part(pid, m.a); else this.set(act(this.full, pid, m.a, Date.now())); }
      c.send({ t: 'ok', id: m.id });
    }, (ok) => { if (ok) c.send({ t: 'hey' }); });
    this.lines.set(pid, c);
  }
  private part(pid: Pid, a: { x: number; k: string; i: number; n: number; b: string }) {
    if (a.n > 20 || a.b.length > 60000) return;
    const key = pid + a.k, l = this.parts.get(key) ?? []; this.parts.set(key, l); l[a.i] = a.b;
    if (l.filter(Boolean).length < a.n) return;
    this.parts.delete(key); const txt = l.join(''), id = a.x + '-' + pid;
    this.clips.set(id, decode(txt)); idb((s) => s.put(txt, id)).catch(() => {});
    this.set(act(this.full, pid, { t: 'ans', x: a.x, v: 1 }, Date.now()));
  }
  /** x = step in which it was recorded */
  async clip(x: number, pid: Pid): Promise<Float32Array | null> {
    const id = x + '-' + pid, c = this.clips.get(id); if (c) return c;
    try { const t = await idb((s) => s.get(id)); return t ? decode(t as string) : null; } catch { return null; }
  }
}
