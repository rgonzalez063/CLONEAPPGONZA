// Finds the tempo of a recording and where the beats fall, so the lane view can draw bars and the metronome can click in time.
import { decimate } from './pitch'

export interface Tempo { bpm: number; offset: number; confidence: number }

/** How suddenly the sound gets louder, 100 times a second: the "onsets" of notes and strums. */
export function onsetEnvelope(samples: Float32Array, rate: number): { env: Float32Array; fps: number } {
  const { data, rate: r } = decimate(samples, rate, 11025)
  const hop = Math.round(r / 100)
  const n = Math.floor(data.length / hop)
  const rms = new Float32Array(n)
  for (let i = 0; i < n; i++) { let e = 0; for (let j = 0; j < hop; j++) { const v = data[i * hop + j]; e += v * v }; rms[i] = Math.sqrt(e / hop) }
  const env = new Float32Array(n)
  for (let i = 1; i < n; i++) env[i] = Math.max(0, rms[i] - rms[i - 1])
  return { env, fps: r / hop }
}

/** Tempo by autocorrelation of the onsets, 60 to 200 beats a minute, favouring the 80 to 160 range where dance music lives. */
export function estimateTempo(samples: Float32Array, rate: number): Tempo | null {
  const { env, fps } = onsetEnvelope(samples, rate)
  if (env.length < fps * 4) return null
  const mean = env.reduce((a, b) => a + b, 0) / env.length
  const x = env.map((v) => v - mean)
  const minLag = Math.round((fps * 60) / 200), maxLag = Math.round((fps * 60) / 60)
  const ac: number[] = []
  let best = -Infinity, bestLag = 0
  for (let lag = minLag; lag <= maxLag; lag++) {
    let s = 0
    for (let i = lag; i < x.length; i++) s += x[i] * x[i - lag]
    const bpm = (60 * fps) / lag
    const prior = bpm >= 80 && bpm <= 160 ? 1 : 0.8 // gentle push away from half and double speed
    const v = (s / (x.length - lag)) * prior
    ac.push(v)
    if (v > best) { best = v; bestLag = lag }
  }
  if (best <= 0) return null
  // refine the peak by parabola for a non-integer lag
  const k = bestLag - minLag
  const a = ac[k - 1] ?? ac[k], b = ac[k], c = ac[k + 1] ?? ac[k]
  const d = a - 2 * b + c
  const lag = bestLag + (d === 0 ? 0 : (0.5 * (a - c)) / d)
  const bpm = (60 * fps) / lag
  // where the beats fall: the phase that collects the most onset energy
  const spb = (60 * fps) / bpm
  let bestPhase = 0, bestSum = -1
  for (let ph = 0; ph < spb; ph += 0.5) {
    let s = 0
    for (let t = ph; t < env.length; t += spb) s += env[Math.round(t)] ?? 0
    if (s > bestSum) { bestSum = s; bestPhase = ph }
  }
  const total = env.reduce((p, q) => p + q, 0) || 1
  return { bpm, offset: bestPhase / fps, confidence: Math.min(1, (bestSum * spb) / total) }
}

/** Beat times between two moments, for clicks and bar lines. */
export function beatsBetween(from: number, to: number, bpm: number, offset: number): number[] {
  const spb = 60 / bpm
  const out: number[] = []
  for (let k = Math.ceil((from - offset) / spb); offset + k * spb < to; k++) out.push(offset + k * spb)
  return out
}
/** Bar number (1-based, can be 0 or negative before the first beat) and the beat inside it (0-based). */
export function barOf(t: number, bpm: number, offset: number, beatsPerBar: number): { bar: number; beat: number } {
  const beats = Math.floor((t - offset) / (60 / bpm) + 1e-9)
  return { bar: Math.floor(beats / beatsPerBar) + 1, beat: ((beats % beatsPerBar) + beatsPerBar) % beatsPerBar }
}

/** Waveform peaks: the loudest value of each slice, 0 to 1, for drawing. */
export function peaksOf(samples: Float32Array, buckets: number): number[] {
  const out = new Array<number>(buckets).fill(0)
  const size = Math.max(1, Math.floor(samples.length / buckets))
  let max = 0
  for (let b = 0; b < buckets; b++) {
    let m = 0
    for (let i = b * size; i < Math.min(samples.length, (b + 1) * size); i += 8) m = Math.max(m, Math.abs(samples[i]))
    out[b] = m
    max = Math.max(max, m)
  }
  return max > 0 ? out.map((v) => v / max) : out
}
