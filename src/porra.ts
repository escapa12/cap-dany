import type { Porra } from './types';
export const OPENS = new Date('2027-12-31T00:00:00+01:00').getTime();
const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))), un = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
/** Not real secrecy: just enough to not read it by accident before time. */
export const seal = (p: Porra) => JSON.stringify({ porra: 2027, obre: '2027-12-31', web: 'https://escapa12.github.io/cap-dany/#/porra', dades: b64(JSON.stringify(p)) }, null, 1);
export const unseal = (t: string): Porra => { const p = JSON.parse(un(JSON.parse(t).dades)); if (!Array.isArray(p.by) || !Array.isArray(p.q)) throw new Error('format'); return p; };
export function download(p: Porra) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([seal(p)], { type: 'application/json' })); a.download = 'porra-2027-segellada.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
