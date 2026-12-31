// GitHub Pages lets browsers keep the page for 10 minutes: after a deploy, a phone may run an older version than the screen.
declare const __BUILD__: string;
export const BUILD: string = typeof __BUILD__ === 'undefined' ? 'dev' : __BUILD__;
let busy = false;
/** Fetches the page again and reloads, once per version of the screen (if the screen is the old one, the phone stays as it is). */
export async function update(other?: string) {
  const k = 'capdany-act-' + (other ?? 'vella'); if (busy || sessionStorage.getItem(k)) return; busy = true; sessionStorage.setItem(k, '1');
  try { await fetch(location.pathname + location.search, { cache: 'reload' }); } catch { /* offline: reload anyway */ }
  location.reload();
}
