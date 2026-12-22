# Recon map: AcordeonIA (web)

Scope: the learner loop of a button-accordion web app: an on-screen accordion, a beginner course, and "upload a song, get the buttons". Not cloned: the vendor's own AI model, accounts/billing back end, their copy, brand, artwork or audio.
For: the user's own product (working name **Fuelle**, Spanish first, English second).
Date: 2026-12-22
Method: public pages read once each at human pace (home, aprender, escalas, lesson pages, tocar, sin-acordeon, precios, legal pages, sitemap, robots), plus one visit to the home page in a browser to read the keyboard's labels when the bellows direction is switched. No scripts, bundles or network calls were read. Screenshots in `replica/screens/` are reference only.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | home / marketing | acordeonia.com/ | pitch, 3-step flow, FAQ, pricing, interactive 34-button board |
| 2 | song upload page | /aprender | file types, consent, limits |
| 3 | course index | /escalas | 14 lessons, first 4 free, progress kept in the browser |
| 4 | lesson pages | /escalas/primer-sonido, /cinco-notas ... | "stuck?" help, colors for bellows direction |
| 5 | playable accordion | /tocar | tunings, registers, settings, keyboard |
| 6 | songs without accordion | /sin-acordeon | lead-guitar (requinto) route, 3 difficulty levels |
| 7 | pricing | /precios | Basic / Pro, monthly or yearly, per-month song quota |
| 8 | legal | /terminos /privacidad /derechos-de-autor /reembolsos /contacto | structure only |
| 9 | sitemap, robots | /sitemap.xml /robots.txt | route list; private areas disallowed |

## Core loop

Pick any song, see which button and bellows direction plays each note on your own accordion, and practice it slowly.

## Screens

| ID | screen | route | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Home | / | explain and convert | headline, live board with Jalando/Cerrando toggle, 3-step flow, "start with scales" and "play on phone" cards, pricing, FAQ | light, dark, ES, EN |
| S02 | Learn a song | /aprender | upload audio, get buttons | file drop, song name, terms checkbox, analyze button, progress, free-trial note | empty, analyzing, error, result |
| S03 | Songs without accordion | /sin-acordeon | same, for songs led by guitar | 3-step explainer, uploader, 3 levels (ultra simple, simple, original) | same as S02 |
| S04 | Beginner course | /escalas | list of 14 lessons | your accordion, today's lesson, progress, locked lessons, "stuck?" | none done, some done, locked |
| S05 | Lesson | /escalas/{slug} | learn by playing | on-screen accordion, blue = pulling, red = pushing, slower, again, pause, play on screen or in your own accordion | waiting, correct, wrong, done |
| S06 | Before you play | /escalas/principiantes/* | background reading | pages on choosing an accordion, key, history, intro | read |
| S07 | Play | /tocar | free play | accordion, tuning, registers, settings (labels, size, 31/34, invert bellows), keyboard map, rotate-phone hint | portrait hint, playing |
| S08 | Pricing | /precios | plans | monthly/yearly toggle, 2 plans, promo, taxes note | monthly, yearly |
| S09 | Cart | /pago/carrito | start checkout | plan summary | (not cloned: payments) |
| S10 | Legal and contact | /terminos /privacidad /derechos-de-autor /reembolsos /contacto | trust | plain text pages | read |

## Flows

```
F01 Try a song free
    S01 -> S02 -> upload -> accept terms -> analyze -> result (first 30 s free, 2 songs without an account)
F02 Learn the basics
    S01 -> S04 -> S05 (lessons 1-4 free) -> locked lesson -> S08
F03 Play for fun
    S01 -> S07 -> choose tuning -> play with touch or keyboard
F04 Subscribe
    S08 -> choose plan -> S09
```

## Data model (inferred, public behavior only)

- Accordion layout: 3 rows (Fa 11, Do 12, Sol 11 = 34 buttons) x 2 bellows directions; a 31-button variant; six tunings (Sol, Fa, Mi, La, Sib, Fa#) that transpose the same layout.
- Lesson: slug, title, free flag, steps (button, direction, length), text.
- Progress: lessons done (browser only), chosen accordion, settings (labels, size, buttons, invert).
- Song analysis: notes with start time, length, pitch -> button, row, direction, level.
- Plans: Basic (15 songs/month, 6 min), Pro (50/month, 10 min), monthly quota resets on the payment day.

## Rules worth keeping

- Blue means pulling, red means pushing.
- Everything starts by pulling; pushing is introduced late in the course.
- A song result must say it can be wrong.
- Uploaded audio: user must confirm the right to use it.
- Progress and settings stay in the browser.

## Out of scope for the clone

Their trained model, stem separation, accounts and card payments (a local demo plan stands in), their texts and graphics, the Tocar register samples.
