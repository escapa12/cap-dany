// The private content of the night (guests, faces, pictures, messages) travels with the page, encrypted. The key comes in the
// link of the shared screen, stays in that browser, and is never sent anywhere. Without it, the game is the general one.
const K = 'capdany-clau';
const get = () => { try { return localStorage.getItem(K); } catch { return null; } };
export const hasKey = () => !!get();
/** Takes the key out of the address, so it isn't seen on the TV. */
export function keepKey(route: string) { const k = /^pantalla\/([\w-]{43})$/.exec(route)?.[1]; if (!k) return; try { localStorage.setItem(K, k); } catch { /* */ } history.replaceState(null, '', location.pathname + location.search + '#/pantalla'); }
export const forgetKey = () => { try { localStorage.removeItem(K); } catch { /* */ } };
/** The content if there is something newer than `have`. null = nothing to do. */
export async function nit(have?: string): Promise<{ v: string; p: any } | null> {
  const k = get(); if (!k) return null;
  const r = await fetch(import.meta.env.BASE_URL + 'nit.bin', { cache: 'no-cache' }); if (!r.ok) throw new Error('xarxa');
  const b = new Uint8Array(await r.arrayBuffer()), v = Array.from(b.slice(0, 12), (x) => x.toString(16).padStart(2, '0')).join(''); if (v === have) return null;
  const raw = Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/') + '='), (c) => c.charCodeAt(0));
  let z: ArrayBuffer; try { z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']), b.slice(12)); } catch { throw new Error('clau'); }
  return { v, p: JSON.parse(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text()) };
}
