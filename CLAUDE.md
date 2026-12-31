# cap-dany · «Pessigàvers de Cap d'Any»
Vite + Preact + TS, sense base de dades. Tot en català. Repo públic: cap broma privada ni cognom als bancs (van a «Coses nostres», localStorage de la pantalla).

- `src/engine.ts`: totes les regles, pur (`act`, `tick`, `next`). Cada joc = passos `joc/pas`; `g.x` canvia a cada pas i invalida respostes velles. Tests a `engine.test.ts` (partides senceres amb 2, 3, 7 i 14).
- `src/host.ts`: la pantalla és l'amfitriona (estat a localStorage, àudios a IndexedDB). `src/client.ts`: el mòbil, reenvia cada acció fins que l'amfitriona la confirma.
- `src/net.ts`: Supabase Realtime broadcast (projecte de som-joves, sense taules). Un canal comú i un per mòbil. `?local` = BroadcastChannel entre pestanyes, per provar sense xarxa.
- `src/audio.ts`: gravació → µ-law 16 kHz mono en trossos de 32 KB. El so només arrenca dins un toc (iOS).
- `src/duels.tsx`: proves en directe. `Screen.tsx` / `Phone.tsx`: pantalles. Bancs a `src/bank/`.
- `src/faces.ts`: cares. Mai al repo: les de Som joves es llegeixen amb la sessió d'aquell navegador (mateix origen) i, com les fotos, es guarden a la pantalla (`h.faces`) i s'envien pel canal de cada mòbil. La llista de convidats també és només de la pantalla.
- `src/bank/tancat.ts`: preguntes de Milionari i de l'aposta i frases d'«Al revés» (`FRASES`, per temes; les d'«Amics 2026» són privades, a `convidats.json`), codificades perquè l'Arnau també juga: no ensenyar-les ni al xat ni en commits. `src/mida/`: dibuixos copiats de som-joves. `src/music.ts`: fragments d'iTunes en directe, res desat.
- Provar: `npm test`, `npm run build`, i `npx vite preview` amb `/?local#/pantalla` i altres pestanyes a `/?local#/CODI`.
- Push a `main` = desplegament (GitHub Pages via Actions).
- `src/bg.ts`: música de fons de la pantalla (sintonia pròpia, generada a `src/sintonia.ts`; la de «Qui la té més gran?» es llegeix de `/som-joves/music/mida.mp3`, mateix origen). Callada quan hi ha res a escoltar.
- `src/tempo.ts`: error del duel de tempo. `same()` / `suggest()` a `engine.ts`: comparar frases i buscar cançons amb faltes.
- Concurs: `s.show` (fetes, opcions, qui tria), `plan()` / `finish()` / `launch()` a `engine.ts`; pantalla a `src/Hub.tsx` + `hub.css`. Chill = `s.show.on` fals.
- Punts: `unit()` dona el valor d'una ronda perquè cada prova valgui ~1.000 punts per a un equip perfecte, sigui quin sigui el nombre de rondes o de persones (sempre mitjana de l'equip). L'aposta juga amb bosses (`bagOf`).
- `public/nit.bin`: contingut privat de la nit (convidats, cares, fotos, missatges), xifrat (AES-GCM). La clau va a l'enllaç de la pantalla (`#/pantalla/CLAU`), es queda al navegador i mai al repo ni als commits. Es refà amb `CLAU=… node scripts/xifra.mjs convidats.json`; la pantalla el recarrega sola quan canvia (`src/nit.ts`). Sense clau, versió general.
- Milionari: `s.solo` = una persona per equip (`d.champs`, pas `milio/pick`); la resta vota a `d.aud`, que és el que mostra el comodí del públic. `plays()` / `canTake()` a `engine.ts`.
- Concurs: comença amb la porra (sense raïm al menú; resultats al final) i els propòsits. Propòsits creuats (`propos`): `d.to` = qui escriu a qui (un sol cercle), `d.list` = els que es llegeixen, `d.cur` = el d'ara. No puntua.
