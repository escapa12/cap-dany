// Background music of the shared screen: our own lounge tune and the song of «Qui la té més gran?».
import { context } from './audio';
export type Track = 'lounge' | 'mida';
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
export function bg(k: Track | null, vol = 0.3) {
  const ac = context(); if (!ac || ac.state !== 'running') return; want = k;
  if (cur && cur.k === k) { fade(cur.g, vol); return; }
  if (cur) { const c = cur; cur = null; fade(c.g, 0, 0.5); setTimeout(() => { try { c.s.stop(); } catch { /* */ } c.g.disconnect(); }, 700); }
  if (!k) return;
  get(k).then((b) => { if (want !== k || cur) return; const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 0; s.buffer = b; s.loop = true; if (k === 'lounge') s.loopEnd = Math.min(b.duration, LOOP); s.connect(g).connect(ac.destination); s.start(); cur = { k, g, s }; fade(g, vol); }).catch(() => {});
}
export const playing = () => cur?.k ?? null;
