// Song excerpts: the 30-second previews that Apple offers in the public iTunes API, streamed when needed. Nothing is stored here.
import { SONGS_IT } from './bank/cancons';
let el: HTMLAudioElement | null = null, urls: Promise<Map<string, string>> | null = null;
/** Call inside a click: Safari only lets an element play later if it once played from a tap. */
export function primeMusic() { if (el) return; el = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='); el.play().catch(() => {}); }
const load = () => (urls ??= (async () => {
  const ids = SONGS_IT.split('\n').map((l) => l.split('|')[0]), m = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 50) { const j = await (await fetch(`https://itunes.apple.com/lookup?id=${ids.slice(i, i + 50).join()}&country=ES`)).json(); for (const x of j.results) if (x.previewUrl) m.set(String(x.trackId), x.previewUrl); }
  if (!m.size) throw new Error('buit'); return m;
})().catch((e) => { urls = null; throw e; }));
export const warmMusic = () => { load().catch(() => {}); };
export async function playSong(id: string): Promise<boolean> {
  try { const u = (await load()).get(id); if (!u) return false; primeMusic(); el!.src = u; el!.volume = 1; await el!.play(); return true; } catch { return false; }
}
export const stopSong = () => { try { el?.pause(); } catch { /* */ } };
