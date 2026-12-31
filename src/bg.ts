// Background music of the shared screen: our own lounge tune and the song of «Qui la té més gran?».
import { context } from './audio';
export type Track = 'party' | 'lounge' | 'mida';
/** Streamed from its author's site, like the songs. If it doesn't load, our own tune plays. */
export const TUNES = ['Bossa Antigua', 'Local Forecast - Elevator', 'Local Forecast - Slower', 'Lobby Time', 'On Hold for You', 'Airport Lounge', 'Monkeys Spinning Monkeys', ''] as const; // '' = our own
export const CREDIT = { by: 'Kevin MacLeod (incompetech.com)', l: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' };
const KT = 'capdany-tema-2';
export const tune = (): string => { try { const t = localStorage.getItem(KT); return t !== null && (TUNES as readonly string[]).includes(t) ? t : TUNES[0]; } catch { return TUNES[0]; } };
/** Changes the song and plays it at once. */
export function setTune(t: string) {
  try { localStorage.setItem(KT, t); } catch { /* */ }
  const w = want, v = pv || lastV; clearInterval(pt); if (party) { party.onerror = null; party.pause(); party.src = ''; party = null; } pv = 0; bad = !t; if (w === 'party') bg('party', v);
}
let lastV = 0.24;
const urlOf = () => 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/' + encodeURIComponent(tune()) + '.mp3';
let party: HTMLAudioElement | null = null, bad = !tune(), pv = 0, pt = 0;
/** Fades the streamed track to this volume; at 0 it stops. */
function partyTo(v: number) {
  pv = v; if (!party) { if (!v) return; party = new Audio(urlOf()); party.loop = true; party.volume = 0; party.onerror = () => { bad = true; party = null; clearInterval(pt); if (want === 'party') bg('party', pv); }; }
  if (v && party.paused) party.play().catch((e) => { if (e?.name === 'NotSupportedError') party?.onerror?.(e); });
  clearInterval(pt); pt = window.setInterval(() => { if (!party) return; const d = pv - party.volume; if (Math.abs(d) < 0.02) { party.volume = pv; if (!pv) party.pause(); clearInterval(pt); } else party.volume = Math.max(0, Math.min(1, party.volume + Math.sign(d) * 0.02)); }, 40);
}
/** Arnau's own song, already published with Som joves: same web, other folder. */
const URL_MIDA = '/som-joves/music/mida.mp3';
const bufs: Partial<Record<Track, Promise<AudioBuffer>>> = {};
const get = (k: Track) => (bufs[k] ??= fetch(k === 'lounge' ? import.meta.env.BASE_URL + 'music/sintonia.mp3' : URL_MIDA).then((r) => { if (!r.ok) throw new Error(k); return r.arrayBuffer(); }).then((b) => context()!.decodeAudioData(b)).catch((e) => { delete bufs[k]; throw e; }));
let cur: { k: Track; g: GainNode; s: AudioBufferSourceNode } | null = null, want: Track | null = null;
/** 32 bars at 112: what the mp3 adds at the end is not music */
const LOOP = (32 * 4 * 60) / 112;
const KEY = 'capdany-musica';
export const musicOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export const setMusic = (v: boolean) => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* */ } };
const fade = (g: GainNode, v: number, t = 0.8) => { const n = g.context.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(v, n + t); };
/** Plays this track at this volume, or nothing. Safe to call as often as wanted. */
export function bg(t: Track | null, vol = 0.3) {
  const ac = context(); if (!ac || ac.state !== 'running') return; want = t; if (t === 'party') lastV = vol; const own = t === 'party' && bad; partyTo(t === 'party' && !own ? vol : 0);
  const k = t === 'party' ? (own ? 'lounge' : null) : t;
  if (cur && cur.k === k) { fade(cur.g, vol); return; }
  if (cur) { const c = cur; cur = null; fade(c.g, 0, 0.5); setTimeout(() => { try { c.s.stop(); } catch { /* */ } c.g.disconnect(); }, 700); }
  if (!k) return;
  get(k).then((b) => { if ((want !== k && !(own && want === 'party')) || cur) return; const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 0; s.buffer = b; s.loop = true; if (k === 'lounge') s.loopEnd = Math.min(b.duration, LOOP); s.connect(g).connect(ac.destination); s.start(); cur = { k, g, s }; fade(g, vol); }).catch(() => {});
}
export const playing = () => cur?.k ?? null;
