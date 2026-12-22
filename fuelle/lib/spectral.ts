// Finds the accordion's melody when it is played in thirds or buried in a band: looks at the spectrum, not at one repeating wave.
// For every slice of audio it scores each note of the accordion's upper range by how much sound sits at the note and its overtones,
// takes the two strongest, and then cuts the upper line into notes. Works on the original mix or, better, on an isolated "other" stem.
import { decimate, segmentNotes, type Frame, type MelodyNote } from './pitch'

export interface SpectralFrame { t: number; voices: { midi: number; strength: number }[]; level: number }
export interface SpectralOpts {
  lo?: number // lowest note searched (MIDI). 67 = G4
  hi?: number // highest note searched. 91 = G6
  hop?: number // seconds between slices
  maxSeconds?: number
  voices?: number // how many simultaneous notes to report (1 or 2)
}

const N = 2048

/** In-place radix-2 FFT. */
export function fft(re: Float64Array, im: Float64Array) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) { const a = re[i]; re[i] = re[j]; re[j] = a; const b = im[i]; im[i] = im[j]; im[j] = b }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len
    const wr0 = Math.cos(ang), wi0 = Math.sin(ang)
    for (let i = 0; i < n; i += len) {
      let wr = 1, wi = 0
      for (let k = 0; k < len / 2; k++) {
        const u = i + k, v = i + k + len / 2
        const xr = re[v] * wr - im[v] * wi, xi = re[v] * wi + im[v] * wr
        re[v] = re[u] - xr; im[v] = im[u] - xi
        re[u] += xr; im[u] += xi
        const t = wr * wr0 - wi * wi0
        wi = wr * wi0 + wi * wr0
        wr = t
      }
    }
  }
}

const HANN = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)))

/** One slice of audio: the strongest notes (at least two semitones apart), strongest first. */
export function analyzeSlice(x: Float32Array, start: number, rate: number, lo: number, hi: number, voices: number, localLen = 512): { voices: SpectralFrame['voices']; level: number } {
  const re = new Float64Array(N)
  const im = new Float64Array(N)
  for (let i = 0; i < N; i++) re[i] = (x[start + i] ?? 0) * HANN[i]
  fft(re, im)
  const mag = new Float64Array(N / 2)
  for (let i = 0; i < N / 2; i++) mag[i] = Math.hypot(re[i], im[i])
  // how loud it is right now: the middle of the slice only, so a short gap between two notes shows up as a dip
  let e = 0
  const mid = start + N / 2 - Math.floor(localLen / 2)
  // second difference: tilts toward the high notes so a steady bass or chord does not hide a gap between two melody notes
  for (let i = 0; i < localLen; i++) { const v = (x[mid + i + 2] ?? 0) - 2 * (x[mid + i + 1] ?? 0) + (x[mid + i] ?? 0); e += v * v }
  const level = Math.sqrt(e / localLen)
  const at = (f: number) => mag[Math.round((f * N) / rate)] ?? 0
  const cand: { m: number; v: number }[] = []
  for (let m = lo - 0.5; m <= hi + 0.5; m += 0.25) {
    const f = 440 * 2 ** ((m - 69) / 12)
    cand.push({ m, v: at(f) + 0.7 * at(2 * f) + 0.5 * at(3 * f) + 0.3 * at(4 * f) })
  }
  const peaks = cand.filter((p, i) => i > 0 && i < cand.length - 1 && p.m >= lo - 0.25 && p.m <= hi + 0.25 && p.v >= cand[i - 1].v && p.v >= cand[i + 1].v).sort((a, b) => b.v - a.v)
  const chosen: { midi: number; strength: number }[] = []
  for (const p of peaks) {
    if (chosen.length >= voices) break
    // a second note an octave, an octave and a fifth, or two octaves above the first is that note's own overtone, not a new note
    const overtone = chosen.length > 0 && [12, 19, 24, 28].some((d) => Math.abs(p.m - chosen[0].midi - d) < 0.7)
    if (!overtone && chosen.every((c) => Math.abs(c.midi - p.m) >= 2)) chosen.push({ midi: p.m, strength: p.v })
  }
  return { voices: chosen, level }
}

/** Slice-by-slice analysis. `onProgress` lets a page stay alive while a long song is read. */
export async function trackSpectral(samples: Float32Array, rate: number, opts: SpectralOpts = {}, onProgress?: (v: number) => void): Promise<SpectralFrame[]> {
  const lo = opts.lo ?? 67, hi = opts.hi ?? 91, voices = opts.voices ?? 2
  const { data, rate: r } = decimate(opts.maxSeconds ? samples.subarray(0, Math.floor(opts.maxSeconds * rate)) : samples, rate, 11025)
  const hop = Math.round(r * (opts.hop ?? 0.05))
  const out: SpectralFrame[] = []
  const total = Math.max(1, Math.floor((data.length - N) / hop))
  for (let k = 0, s = 0; s + N <= data.length; k++, s += hop) {
    const a = analyzeSlice(data, s, r, lo, hi, voices, hop)
    out.push({ t: (s + N / 2) / r, voices: a.voices, level: a.level })
    if (onProgress && k % 120 === 119) { onProgress(Math.min(1, k / total)); await new Promise((res) => setTimeout(res, 0)) }
  }
  onProgress?.(1)
  return out
}

/** The tune: per slice, the higher of the two strong voices (melody sits on top in thirds), else the single strong one. */
export function melodyLine(frames: SpectralFrame[], which: 'upper' | 'lower' = 'upper'): Frame[] {
  const peak = frames.reduce((m, f) => Math.max(m, f.level), 0) || 1
  return frames.map((f) => {
    const v = f.voices.filter((x) => x.strength >= 0.35 * (f.voices[0]?.strength ?? 0))
    const strong = f.level >= 0.04 * peak && v.length > 0 && (f.voices[0]?.strength ?? 0) > 0
    if (!strong) return { t: f.t, midi: null, clarity: 0, rms: f.level }
    const pick = which === 'upper' ? v.reduce((a, b) => (b.midi > a.midi ? b : a)) : v.reduce((a, b) => (b.midi < a.midi ? b : a))
    return { t: f.t, midi: pick.midi, clarity: 1, rms: f.level }
  })
}

export async function spectralMelody(samples: Float32Array, rate: number, opts: SpectralOpts & { which?: 'upper' | 'lower' } = {}, onProgress?: (v: number) => void): Promise<MelodyNote[]> {
  const frames = await trackSpectral(samples, rate, opts, onProgress)
  return segmentNotes(melodyLine(frames, opts.which ?? 'upper'), { minDur: 0.12, maxGap: 0.08, smoothFrames: 3 })
}
