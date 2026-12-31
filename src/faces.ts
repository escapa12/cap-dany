// Faces. Never in the repo: kept on the host device and sent to each phone on its own channel.
import { createClient } from '@supabase/supabase-js';
import { KEY, URL_ } from './net';
const cache = new Map<string, string>(), subs = new Set<() => void>();
export const faceOf = (id: string, v?: number) => (v ? cache.get(id + '/' + v) : undefined);
const last = new Map<string, string>();
export const lastFace = (id: string) => last.get(id);
export const setFace = (id: string, v: number, d: string) => { if (cache.get(id + '/' + v) === d) return; cache.set(id + '/' + v, d); last.set(id, d); subs.forEach((f) => f()); };
export const onFace = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

const img = (src: string) => new Promise<HTMLImageElement>((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
/** Members of «Som joves» with their cut-out face. Needs that app signed in on this same browser (same origin, same stored session). */
export async function appFaces(): Promise<Record<string, string>> {
  const sb = createClient(URL_, KEY), { data: ses } = await sb.auth.getSession();
  if (!ses.session) throw new Error('sessio');
  const { data, error } = await sb.from('members').select('nickname,avatar_data').eq('active', true);
  if (error || !data?.length) throw new Error('sessio');
  const out: Record<string, string> = {};
  for (const m of data) if (m.avatar_data) try {
    const i = await img(m.avatar_data), k = 160 / Math.max(i.width, i.height), c = document.createElement('canvas');
    c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height);
    out[m.nickname] = c.toDataURL('image/webp', 0.85); // Safari can't write WebP and gives PNG: bigger, but fine
  } catch { /* one broken picture */ }
  return out;
}
/** A photo from the phone, small enough to handle. */
export async function loadPhoto(f: File): Promise<HTMLImageElement> { const u = URL.createObjectURL(f); try { return await img(u); } finally { setTimeout(() => URL.revokeObjectURL(u), 10000); } }
