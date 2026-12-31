// Encrypts the private file of the night so the page can carry it. Usage: CLAU=… node scripts/xifra.mjs convidats.json
// The key never goes in the repo: it travels in the link of the shared screen (#/pantalla/KEY).
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createHash, webcrypto as wc } from 'node:crypto';
const raw = Buffer.from(process.env.CLAU ?? '', 'base64url'); if (raw.length !== 32) throw new Error('CLAU: 32 bytes en base64url');
const key = await wc.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']), iv = wc.getRandomValues(new Uint8Array(12));
const out = Buffer.concat([iv, Buffer.from(await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, gzipSync(readFileSync(process.argv[2]))))]);
writeFileSync(new URL('../public/nit.bin', import.meta.url), out); console.log('nit.bin', out.length, createHash('sha256').update(out).digest('hex').slice(0, 8));
