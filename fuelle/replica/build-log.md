# Build log: Fuelle

## 2026-12-22
- Recon of the public pages of the studied product; the keyboard's push/pull labels read once in a browser. Written to `replica/recon.md` and `replica/features.csv`.
- Engine: layout, six tunings, note lookup (`lib/accordion.ts`); YIN pitch tracker and note segmentation (`lib/pitch.ts`); melody to buttons by cheapest path at three levels (`lib/tab.ts`); song package for embedding (`lib/package.ts`); course of 14 lessons written as buttons (`lib/lessons.ts`).
- UI: home, play, course, lessons, song tool with "My songs" shelf (IndexedDB), embed player, pricing and demo checkout, beginner reading, legal pages; Spanish/English; light/dark.
- Checks: 27 unit tests (layout equals the studied keyboard in both directions; every lesson tune and scale checked by pitch; pitch tracker recovers a synthesized melody exactly; package round trip and rejection of bad links). Browser run (real Chromium): home toggle and scale, keyboard play and bellows, tuning change, lesson 1 completed with the keyboard, progress kept, locked lesson gate and demo plan, song consent check, analysis of a 14-note melody, player highlight, embed code, shelf survives reload, embed alone, broken embed link, English, dark, 404, no sideways scroll on a phone, no console errors.
- Not done: accounts and real payments; trained melody model; separating a voice from instruments; the studied product's stem players, registers' real reed sounds and song library.
