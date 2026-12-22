// The beginner course: 14 short lessons. Each step is one or more buttons to press together, written as
// row, button and bellows direction, so the same lesson works on every tuning (the note names follow the tuning).
// The tunes are public domain.
import type { Dir, RowId } from './accordion'

export interface Pos { row: RowId; n: number; dir: Dir }
export interface Step { at: Pos[]; beats: number }
export interface Lesson {
  slug: string
  free: boolean
  title: { es: string; en: string }
  goal: { es: string; en: string }
  tips: { es: string[]; en: string[] }
  steps: Step[]
}

const FA: RowId = 0
const DO: RowId = 1
const SOL: RowId = 2
const pl = (row: RowId, n: number): Pos => ({ row, n, dir: 'pull' })
const ph = (row: RowId, n: number): Pos => ({ row, n, dir: 'push' })
const one = (p: Pos, beats = 1): Step => ({ at: [p], beats })
const run = (ps: Pos[], beats = 1) => ps.map((p) => one(p, beats))
const up = (ps: Pos[]) => [...ps, ...[...ps].reverse().slice(1)]

// Do row, in C: C=push 3, D=pull 3, E=push 4, F=pull 4, G=push 5, A=pull 5, B=pull 6, C=push 6, D=pull 7, E=push 7, F=pull 8, G=push 8
const C4 = ph(DO, 3), D4 = pl(DO, 3), E4 = ph(DO, 4), F4 = pl(DO, 4), G4 = ph(DO, 5), A4 = pl(DO, 5), B4 = pl(DO, 6)
const C5 = ph(DO, 6), D5 = pl(DO, 7), E5 = ph(DO, 7), F5 = pl(DO, 8), G5 = ph(DO, 8)

const twinkle: Step[] = [C4, C4, G4, G4, A4, A4, G4, F4, F4, E4, E4, D4, D4, C4].map((p, i) => one(p, i === 6 || i === 13 ? 2 : 1))
const odePart1: Step[] = [E4, E4, F4, G4, G4, F4, E4, D4].map((p) => one(p))
const odeFull = (p: Pos[]): Step[] => {
  // degrees 3 3 4 5 5 4 3 2 1 1 2 3 3(1.5) 2(.5) 2(2)
  const [d1, d2, d3, d4, d5] = p
  return [d3, d3, d4, d5, d5, d4, d3, d2, d1, d1, d2, d3].map((x) => one(x)).concat([one(d3, 1.5), one(d2, 0.5), one(d2, 2)])
}
// the same tune on the three rows: Fa row in F, Do row in C, Sol row in G (degrees 1 to 5)
const rowFa = [ph(FA, 3), pl(FA, 3), ph(FA, 4), pl(FA, 4), ph(FA, 5)]
const rowDo = [C4, D4, E4, F4, G4]
const rowSol = [ph(SOL, 2), pl(SOL, 2), ph(SOL, 3), pl(SOL, 3), ph(SOL, 4)]

export const LESSONS: Lesson[] = [
  {
    slug: 'primer-sonido', free: true,
    title: { es: 'Tu primer sonido', en: 'Your first sound' },
    goal: { es: 'Tres botones de la fila de Sol, siempre jalando.', en: 'Three buttons on the Sol row, only pulling.' },
    tips: { es: ['Usa los dedos índice, medio y anular, uno por botón.', 'Jala despacio y con el brazo relajado.'], en: ['Use index, middle and ring finger, one per button.', 'Pull slowly with a relaxed arm.'] },
    steps: [...run(up([pl(SOL, 2), pl(SOL, 3), pl(SOL, 4)]), 1)],
  },
  {
    slug: 'cinco-notas', free: true,
    title: { es: 'Cinco notas', en: 'Five notes' },
    goal: { es: 'Dos botones más: cinco notas seguidas, subiendo y bajando.', en: 'Two more buttons: five notes in a row, up and down.' },
    tips: { es: ['Mueve la mano completa, no solo el dedo.', 'Si te pierdes, vuelve al primer botón de la fila.'], en: ['Move the whole hand, not only the finger.', 'If you get lost, go back to the first button of the row.'] },
    steps: run(up([pl(SOL, 2), pl(SOL, 3), pl(SOL, 4), pl(SOL, 5), pl(SOL, 6)]), 1),
  },
  {
    slug: 'la-escala', free: true,
    title: { es: 'Tu primera escala, jalando', en: 'Your first scale, pulling' },
    goal: { es: 'Alterna entre la fila de Sol y la de Do sin cerrar el fuelle.', en: 'Alternate between the Sol and Do rows without closing the bellows.' },
    tips: { es: ['Dos filas, un solo sentido: es un buen ejercicio para la mano.'], en: ['Two rows, one direction: a good exercise for the hand.'] },
    steps: run([pl(SOL, 2), pl(DO, 2), pl(SOL, 3), pl(DO, 3), pl(SOL, 4), pl(SOL, 5), pl(SOL, 6)], 1),
  },
  {
    slug: 'estrellita', free: true,
    title: { es: 'Tu primera canción: Estrellita', en: 'Your first song: Twinkle Twinkle' },
    goal: { es: 'Una melodía conocida en la fila de Do, jalando y cerrando.', en: 'A well-known melody on the Do row, pulling and pushing.' },
    tips: { es: ['Azul es jalando, rojo es cerrando.', 'Cambia el fuelle justo antes de pulsar el botón.'], en: ['Blue is pulling, red is pushing.', 'Change the bellows just before you press.'] },
    steps: twinkle,
  },
  {
    slug: 'sube-y-baja', free: false,
    title: { es: 'Sube y baja la escala', en: 'Up and down the scale' },
    goal: { es: 'La escala de Do completa en la fila de en medio.', en: 'The full Do scale on the middle row.' },
    tips: { es: ['Cuenta en voz alta: 1, 2, 3, 4...'], en: ['Count out loud: 1, 2, 3, 4...'] },
    steps: run(up([C4, D4, E4, F4, G4, A4, B4, C5]), 1),
  },
  {
    slug: 'mas-arriba', free: false,
    title: { es: 'La escala, más arriba', en: 'The scale, higher up' },
    goal: { es: 'Sigue la escala una octava más.', en: 'Take the scale one octave higher.' },
    tips: { es: ['Mantén la muñeca recta aunque subas.'], en: ['Keep your wrist straight as you climb.'] },
    steps: run(up([C5, D5, E5, F5, G5]), 1).concat(run([B4, A4, G4], 1)),
  },
  {
    slug: 'oda-primera-parte', free: false,
    title: { es: 'Oda a la alegría, primera parte', en: 'Ode to Joy, first part' },
    goal: { es: 'La primera frase, ocho notas.', en: 'The first phrase, eight notes.' },
    tips: { es: ['Es la misma mano de Estrellita, con otro orden.'], en: ['The same hand position as Twinkle, in a different order.'] },
    steps: odePart1,
  },
  {
    slug: 'oda-completa', free: false,
    title: { es: 'Oda a la alegría, completa', en: 'Ode to Joy, complete' },
    goal: { es: 'La frase entera, con el final largo.', en: 'The whole phrase with the long ending.' },
    tips: { es: ['Respira en la nota larga del final.'], en: ['Breathe on the long note at the end.'] },
    steps: odeFull(rowDo),
  },
  {
    slug: 'terceras', free: false,
    title: { es: 'Terceras', en: 'Thirds' },
    goal: { es: 'Dos botones juntos de la misma fila, jalando y luego cerrando.', en: 'Two neighbouring buttons together on the same row, pulling then pushing.' },
    tips: { es: ['Pulsa los dos a la vez, no uno después del otro.'], en: ['Press both at once, not one after the other.'] },
    steps: [[2, 3], [3, 4], [4, 5], [3, 4], [2, 3]].map(([a, b]) => ({ at: [pl(DO, a), pl(DO, b)], beats: 1 })).concat([[3, 4], [4, 5], [6, 7], [7, 8], [6, 7]].map(([a, b]) => ({ at: [ph(DO, a), ph(DO, b)], beats: 1 }))),
  },
  {
    slug: 'sextas', free: false,
    title: { es: 'Sextas', en: 'Sixths' },
    goal: { es: 'Dos botones con uno en medio, en la fila de Sol, jalando.', en: 'Two buttons with one between them, on the Sol row, pulling.' },
    tips: { es: ['Abre la mano: el pulgar y el meñique casi no se mueven.'], en: ['Open the hand: thumb and little finger barely move.'] },
    steps: [[2, 5], [3, 6], [4, 7], [3, 6], [2, 5]].map(([a, b]) => ({ at: [pl(SOL, a), pl(SOL, b)], beats: 1 })),
  },
  {
    slug: 'cerrando-acorde', free: false,
    title: { es: 'Cerrando: tu primer acorde', en: 'Pushing: your first chord' },
    goal: { es: 'Tres botones juntos cerrando el fuelle.', en: 'Three buttons together while pushing.' },
    tips: { es: ['Cierra con calma: el sonido debe salir parejo.'], en: ['Push gently: the sound should stay even.'] },
    steps: [{ at: [ph(DO, 3), ph(DO, 4), ph(DO, 5)], beats: 2 }, { at: [pl(DO, 3), pl(DO, 4), pl(DO, 5)], beats: 2 }, { at: [ph(DO, 3), ph(DO, 4), ph(DO, 5)], beats: 2 }],
  },
  {
    slug: 'escala-sol', free: false,
    title: { es: 'La escala de la fila de Sol', en: 'The scale on the Sol row' },
    goal: { es: 'Una escala completa que alterna jalar y cerrar.', en: 'A full scale that alternates pulling and pushing.' },
    tips: { es: ['El fuelle cambia en cada nota. Tómalo con calma.'], en: ['The bellows changes on every note. Take it slowly.'] },
    steps: run(up([ph(SOL, 2), pl(SOL, 2), ph(SOL, 3), pl(SOL, 3), ph(SOL, 4), pl(SOL, 4), pl(SOL, 5), ph(SOL, 5)]), 1),
  },
  {
    slug: 'escala-fa', free: false,
    title: { es: 'La escala de la fila de Fa', en: 'The scale on the Fa row' },
    goal: { es: 'La misma idea en la fila de afuera.', en: 'The same idea on the outer row.' },
    tips: { es: ['Los botones de afuera se alcanzan estirando la mano, no el brazo.'], en: ['Reach the outer buttons with the hand, not the arm.'] },
    steps: run(up([ph(FA, 3), pl(FA, 3), ph(FA, 4), pl(FA, 4), ph(FA, 5), pl(FA, 5), pl(FA, 6), ph(FA, 6)]), 1),
  },
  {
    slug: 'tres-escalas', free: false,
    title: { es: 'Una canción en tres filas', en: 'One song on three rows' },
    goal: { es: 'Oda a la alegría tocada en la fila de Sol, de Do y de Fa.', en: 'Ode to Joy played on the Sol, Do and Fa rows.' },
    tips: { es: ['Es la misma canción con otros botones: eso es tocar en otro tono.'], en: ['The same tune on different buttons: that is playing in another key.'] },
    steps: [...odeFull(rowSol), ...odeFull(rowDo), ...odeFull(rowFa)],
  },
]

export const lessonBySlug = (slug: string) => LESSONS.find((l) => l.slug === slug)
export const FREE_LESSONS = LESSONS.filter((l) => l.free).length
