# Build log: Fuelle

## 2026-12-22
- Recon of the public pages of the studied product; the keyboard's push/pull labels read once in a browser. Written to `replica/recon.md` and `replica/features.csv`.
- Engine: layout, six tunings, note lookup (`lib/accordion.ts`); YIN pitch tracker and note segmentation (`lib/pitch.ts`); melody to buttons by cheapest path at three levels (`lib/tab.ts`); song package for embedding (`lib/package.ts`); course of 14 lessons written as buttons (`lib/lessons.ts`).
- UI: home, play, course, lessons, song tool with "My songs" shelf (IndexedDB), embed player, pricing and demo checkout, beginner reading, legal pages; Spanish/English; light/dark.
- Checks: 27 unit tests (layout equals the studied keyboard in both directions; every lesson tune and scale checked by pitch; pitch tracker recovers a synthesized melody exactly; package round trip and rejection of bad links). Browser run (real Chromium): home toggle and scale, keyboard play and bellows, tuning change, lesson 1 completed with the keyboard, progress kept, locked lesson gate and demo plan, song consent check, analysis of a 14-note melody, player highlight, embed code, shelf survives reload, embed alone, broken embed link, English, dark, 404, no sideways scroll on a phone, no console errors.
- Not done: accounts and real payments; trained melody model; separating a voice from instruments; the studied product's stem players, registers' real reed sounds and song library.

## 2026-12-22 (later): melody finding on real recordings
- Tested the single-note tracker on three class recordings (Tampico Hermoso, El Lucero, El Manicero): it followed the bass and chord notes (median pitch more than an octave below the tab's melody) because the accordion plays thirds and a one-note tracker hears a ghost pitch under them.
- Stem separation (Demucs, htdemucs, CPU): works, about 30 s per minute of audio, but the 'other' stem still holds guitars and chords; it did not fix the melody by itself. Not part of the app (needs Python and about 5 GB); it can be run offline on a folder of songs.
- Built the two-note spectral finder (`lib/spectral.ts`), now the default. 33 unit tests pass, including thirds, bass, chord and noise, repeated notes, the lower voice, progress and a time limit.
- NOT confirmed: aligning the Tampico tab (read with black = pull) against what the finder hears on the real recording scored no better than chance under any reading of the legend. Possible causes: legend wrong, the recording differs from the tab, or the finder still misses the melody on real band audio. Needs the legend from the book project and note-level checking.

## 2026-12-22 (later): player brought closer to the studied product's (from a screenshot of its song screen)
- Added: waveform with click-to-seek and drag-to-repeat, Start here / End here / Loop, lane view (rows F, C, G; bar numbers; button numbers; bellows strip), tempo detection (`lib/beat.ts`: 100.1, 120.1 and 94.0 BPM on the three class recordings) with 1/2x, 2x, tap tempo, beat-here and 2/4, 3/4, 4/4, metronome, count-in, register chips, the next button ringed on the keyboard, an optional accordion-only track per song (used for the melody search and for the Mix choice).
- Not done: sections ("Whole song" dropdown), fingering numbers on notes, "?" marks for uncertain notes, preview lock. The accordion-only track must be supplied (made with a stem-separation program); the app cannot make it in the browser.
- Checks: 40 unit tests; browser run covers waveform, lanes, tempo field, loop by dragging, metronome, 2x, registers, adding an accordion-only track and seeing the Mix choice; no console errors.

## 2026-12-22 (later still): note editor
- Added `lib/tabEdit.ts` (set, insert, delete, snap to the beat grid, hit-testing a click, default button for a new note, undo/redo history) and the editor in the player: select a note in the lane view, change row/button/direction/start/length, give it a keyboard button by clicking, add by clicking an empty spot, duplicate, delete, undo/redo, restore the automatic tab, keyboard shortcuts. Edits are stored with the song in the browser and carried in the embed link (`tab` field of the song package, validated); the embedded player is read-only.
- Fixed while testing: after choosing from a dropdown the Delete key was ignored because the dropdown kept the focus.
- Checks: 50 unit tests; browser run covers selecting, changing the button, keyboard assignment, delete, undo, adding, 'edited' label, persistence after reload and the embed showing the edited tab without editing buttons (41 checks, no console errors).
- Still not confirmed: how well the automatic finder matches your real tabs. The editor is the way around that.

## 2026-12-23: plan limits removed
- Plan limits are off by default (`lib/limits.ts`: on only with NEXT_PUBLIC_LIMITS=on). Songs of any length, no song counter, all 14 lessons open, no lock icons or plan messages, pricing link and section and the 'try it free' line hidden. The pricing and demo checkout pages still exist for a later public version.
