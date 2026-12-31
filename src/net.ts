// Live messages, no database. Supabase Realtime broadcast (same project as «Som joves»), or BroadcastChannel between
// tabs of one browser with ?local (tests, or trying the app alone).
//   cd-<code>          host → everybody (state). Phones only say «hi» here.
//   cd-<code>-<pid>    one per phone: its answers, live duel data and audio. Only the host listens, so 14 phones don't
//                      receive each other's traffic (free tier: 100 messages/s, 256 KB each).
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
export const URL_ = 'https://bajaggfebebhgykhupfm.supabase.co';
export const KEY = 'sb_publishable_VYciXm42EPwpD_tgyzKWhA_2CLuu2Rs'; // publishable key: made to be public, it is in every visitor's browser anyway

export const LOCAL = new URLSearchParams(location.search).has('local');
export interface Chan { send(m: any): void; close(): void }
let sb: SupabaseClient | null = null;
export function chan(name: string, onMsg: (m: any) => void, onUp: (ok: boolean) => void = () => {}): Chan {
  if (LOCAL) {
    const b = new BroadcastChannel(name); b.onmessage = (e) => onMsg(e.data); setTimeout(() => onUp(true), 0);
    return { send: (m) => b.postMessage(m), close: () => b.close() };
  }
  sb ??= createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { params: { eventsPerSecond: 20 } } });
  let ok = false, dead = false, ch: any, retry = 0;
  const open = () => {
    if (dead) return;
    const c = ch = sb!.channel(name, { config: { broadcast: { self: false } } });
    c.on('broadcast', { event: 'm' }, ({ payload }: any) => onMsg(payload)).subscribe((st: string) => {
      if (c !== ch || dead) return;
      ok = st === 'SUBSCRIBED'; onUp(ok);
      if (!ok) { clearTimeout(retry); retry = window.setTimeout(() => { if (c === ch && !ok) { ch = null; sb!.removeChannel(c); open(); } }, 3000); }
    });
  };
  open();
  return { send: (m) => { if (ok) ch.send({ type: 'broadcast', event: 'm', payload: m }); }, close: () => { dead = true; clearTimeout(retry); if (ch) sb!.removeChannel(ch); } };
}
