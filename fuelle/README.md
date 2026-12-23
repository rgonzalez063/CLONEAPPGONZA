# Fuelle

A clean-room web app for learning button accordion: an on-screen accordion, a 14-lesson beginner course, and "pick a song, see the buttons" with your own audio files. Spanish first, English second. Built from a public-pages study of an existing product (see `replica/recon.md`); it uses none of that product's code, text, graphics, audio, or model.

Fuelle is a working name. Run a name, trademark and domain check before launch.

## Run it
`npm install`, `npm run build`, `npm start -p 3100` (or double-click `start-windows.bat`). `npm test` runs the checks.

## What is in it
| Page | What it does |
| --- | --- |
| `/` | headline, live 34-button board (pull/push), scale player, how it works, pricing, FAQ |
| `/tocar` | playable accordion: touch, mouse, computer keyboard (W/A/Z rows, space or left Shift = push), 6 tunings, 31/34 buttons, labels, size, registers, volume |
| `/escalas` and `/escalas/[lesson]` | 14 lessons; first 4 free; the lesson waits for the right button; "own accordion" mode with pause, again, slower |
| `/aprender`, `/sin-acordeon` | "My songs" shelf (kept in the browser), melody finding, 3 levels, speed 25-100%, button list |
| `/embed` | the player alone, for another site: song carried in the link, optional mp3 address |
| `/precios`, `/pago/carrito` | pricing; checkout is a demo that only turns a plan on in the browser |
| legal and contact | sample wording to be reviewed by a lawyer |

## How the song feature works (and its limits)
Two ways to find the melody. "In the mix" (`lib/spectral.ts`, default) scores each note of the accordion's upper range by the sound at the note and its overtones, takes the two strongest per slice, ignores overtones of the strongest note, and follows the upper voice (the melody in thirds). "Single note" (`lib/pitch.ts`, YIN) is for clean one-instrument recordings. Checked on synthetic tunes in thirds over a bass, a chord and noise; NOT confirmed on real band recordings yet (see replica/build-log.md).

Audio is decoded in the browser, a pitch tracker (YIN) follows the strongest steady pitch, notes are cut from it, and a path search picks one button per note with the least hand and bellows movement. Nothing is uploaded. It follows one clear melodic line; a mix where the voice or several instruments compete will give mistakes. A trained melody-extraction model on a server would do better and can replace `lib/pitch.ts` without touching the rest.

## Layout facts
The three-row Sol (GCF) layout, pulling and pushing, is read from the public keyboard of the studied site and checked in `lib/accordion.test.ts`. Other tunings transpose it. The 31-button model is assumed to lack the first button of each row. Octaves per button are approximate (the pitch class of every button is exact).

## Limits and settings
Plan limits (2 free songs, 30 seconds, locked lessons) are OFF: this is a personal tool. Set `NEXT_PUBLIC_LIMITS=on` in `.env.local` and rebuild to switch them on; the pricing pages then appear again.
