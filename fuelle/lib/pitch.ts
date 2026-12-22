// Finds the melody in a recording: one pitch every few milliseconds (YIN), then notes.
// This is signal processing, not a trained model: it follows ONE clear melodic line. A busy mix, a choir or chords
// will confuse it, which is why the result screens say it can be wrong.

export interface Frame { t: number; midi: number | null; clarity: number; rms: number }
export interface MelodyNote { start: number; dur: number; midi: number }

export function toMono(channels: Float32Array[]): Float32Array {
  if (channels.length === 1) return channels[0]
  const out = new Float32Array(channels[0].length)
  for (const c of channels) for (let i = 0; i < out.length; i++) out[i] += c[i] / channels.length
  return out
}

/** Average groups of samples to cut the rate (about 11 kHz is plenty for melodies and makes analysis fast). */
export function decimate(x: Float32Array, rate: number, target = 11025): { data: Float32Array; rate: number } {
  const k = Math.max(1, Math.floor(rate / target))
  if (k === 1) return { data: x, rate }
  const n = Math.floor(x.length / k)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < k; j++) s += x[i * k + j]; out[i] = s / k }
  return { data: out, rate: rate / k }
}

/** YIN (de Cheveigne and Kawahara, 2002) on one window. Returns the frequency and how clean the pitch is (1 = perfectly periodic). */
export function yin(buf: Float32Array, start: number, size: number, rate: number, fMin = 150, fMax = 1500, threshold = 0.15): { f: number; clarity: number } | null {
  const maxLag = Math.min(Math.floor(rate / fMin), Math.floor(size / 2))
  const minLag = Math.max(2, Math.floor(rate / fMax))
  const half = Math.floor(size / 2)
  const d = new Float32Array(maxLag + 1)
  for (let tau = 1; tau <= maxLag; tau++) {
    let sum = 0
    for (let i = 0; i < half; i++) { const diff = buf[start + i] - buf[start + i + tau]; sum += diff * diff }
    d[tau] = sum
  }
  // cumulative mean normalized difference
  const cm = new Float32Array(maxLag + 1)
  cm[0] = 1
  let run = 0
  for (let tau = 1; tau <= maxLag; tau++) { run += d[tau]; cm[tau] = run === 0 ? 1 : (d[tau] * tau) / run }
  let tau = -1
  for (let t = minLag; t <= maxLag; t++) {
    if (cm[t] < threshold) { while (t + 1 <= maxLag && cm[t + 1] < cm[t]) t++; tau = t; break }
  }
  if (tau === -1) {
    let best = minLag
    for (let t = minLag; t <= maxLag; t++) if (cm[t] < cm[best]) best = t
    if (cm[best] > 0.35) return null
    tau = best
  }
  // parabolic interpolation for a finer lag
  const a = cm[tau - 1] ?? cm[tau]
  const c = cm[tau + 1] ?? cm[tau]
  const b = cm[tau]
  const denom = a - 2 * b + c
  const shift = denom === 0 ? 0 : (a - c) / (2 * denom)
  return { f: rate / (tau + shift), clarity: Math.max(0, Math.min(1, 1 - b)) }
}

export const hzToMidi = (f: number) => 69 + 12 * Math.log2(f / 440)

interface Prepared { data: Float32Array; r: number; win: number; hop: number; peak: number; count: number; fMin: number; fMax: number }
export interface TrackOpts { maxSeconds?: number; hop?: number; win?: number; fMin?: number; fMax?: number }
function prepare(samples: Float32Array, rate: number, opts: TrackOpts): Prepared {
  const { data, rate: r } = decimate(opts.maxSeconds ? samples.subarray(0, Math.floor(opts.maxSeconds * rate)) : samples, rate)
  const win = opts.win ?? 1024
  const hop = opts.hop ?? Math.round(r * 0.016)
  let peak = 0
  for (let i = 0; i < data.length; i += 256) peak = Math.max(peak, Math.abs(data[i]))
  return { data, r, win, hop, peak, count: data.length >= win ? Math.floor((data.length - win) / hop) + 1 : 0, fMin: opts.fMin ?? 150, fMax: opts.fMax ?? 1500 }
}
function frameAt(p: Prepared, k: number): Frame {
  const s = k * p.hop
  let e = 0
  for (let i = 0; i < p.win; i++) e += p.data[s + i] * p.data[s + i]
  const rms = Math.sqrt(e / p.win)
  const t = (s + p.win / 2) / p.r
  if (rms < p.peak * 0.04) return { t, midi: null, clarity: 0, rms }
  const f = yin(p.data, s, p.win, p.r, p.fMin, p.fMax)
  return { t, midi: f && f.clarity >= 0.65 ? hzToMidi(f.f) : null, clarity: f?.clarity ?? 0, rms }
}

export function trackPitch(samples: Float32Array, rate: number, opts: TrackOpts = {}): Frame[] {
  const p = prepare(samples, rate, opts)
  return Array.from({ length: p.count }, (_, k) => frameAt(p, k))
}

/** The same, in slices that let the page breathe, with progress from 0 to 1. */
export async function trackPitchAsync(samples: Float32Array, rate: number, opts: TrackOpts = {}, onProgress?: (v: number) => void): Promise<Frame[]> {
  const p = prepare(samples, rate, opts)
  const out: Frame[] = []
  for (let k = 0; k < p.count; k++) {
    out.push(frameAt(p, k))
    if (k % 300 === 299) { onProgress?.(k / p.count); await new Promise((res) => setTimeout(res, 0)) }
  }
  onProgress?.(1)
  return out
}

/** Turn the frame-by-frame pitch into notes: steady stretches of the same rounded pitch. */
export function segmentNotes(frames: Frame[], opts: { minDur?: number; maxGap?: number; smoothFrames?: number } = {}): MelodyNote[] {
  const minDur = opts.minDur ?? 0.09
  const maxGap = opts.maxGap ?? 0.06
  if (frames.length < 2) return []
  const dt = frames[1].t - frames[0].t
  // median smoothing of the rounded pitch over 5 frames
  const rounded = frames.map((f) => (f.midi === null ? null : Math.round(f.midi)))
  const half = Math.floor((opts.smoothFrames ?? 5) / 2)
  const smooth = rounded.map((_, i) => {
    const w = rounded.slice(Math.max(0, i - half), i + half + 1).filter((x): x is number => x !== null)
    if (w.length < Math.min(3, half * 2 + 1) || rounded[i] === null) return null
    w.sort((a, b) => a - b)
    return w[Math.floor(w.length / 2)]
  })
  interface Raw extends MelodyNote { a: number; b: number; split?: boolean } // a..b = first and last frame
  const raw: Raw[] = []
  const push = (from: number, to: number, midi: number, split: boolean) =>
    raw.push({ start: frames[from].t - dt / 2, dur: (to - from + 1) * dt, midi, a: from, b: to, ...(split ? { split: true } : {}) })
  let i = 0
  while (i < smooth.length) {
    if (smooth[i] === null) { i++; continue }
    let j = i
    while (j + 1 < smooth.length && smooth[j + 1] === smooth[i]) j++
    // a note that gets quiet and then loud again is two notes of the same pitch (a repeated note)
    let from = i
    for (let k = i + 3; k <= j - 3; k++) {
      const left = Math.max(...frames.slice(Math.max(from, k - 12), k).map((f) => f.rms))
      const right = Math.max(...frames.slice(k, Math.min(j, k + 12) + 1).map((f) => f.rms))
      const isMin = frames[k].rms <= Math.min(...frames.slice(k - 2, k + 3).map((f) => f.rms))
      if (isMin && frames[k].rms < 0.5 * Math.min(left, right) && k - from >= 3) { push(from, k - 1, smooth[i] as number, from > i); from = k }
    }
    push(from, j, smooth[i] as number, from > i)
    i = j + 1
  }
  // join the same pitch split by a tiny gap, unless the volume dipped between them (then it was played twice)
  const rmsAt = (x: number, y: number) => frames.slice(Math.max(0, x), Math.min(frames.length, y + 1)).map((f) => f.rms)
  const joined: Raw[] = []
  for (const n of raw) {
    const last = joined[joined.length - 1]
    const gapOk = last && last.midi === n.midi && !n.split && n.start - (last.start + last.dur) <= maxGap
    let dip = false
    if (gapOk) {
      const between = Math.min(...rmsAt(last.b - 1, n.a + 1))
      const side = Math.min(Math.max(...rmsAt(last.b - 12, last.b)), Math.max(...rmsAt(n.a, n.a + 12)))
      dip = between < 0.5 * side
    }
    if (gapOk && !dip) { last.dur = n.start + n.dur - last.start; last.b = n.b }
    else joined.push({ ...n })
  }
  return joined.filter((n) => n.dur >= minDur).map((n) => ({ start: n.start, dur: n.dur, midi: n.midi }))
}

export function melodyFrom(samples: Float32Array, rate: number, maxSeconds?: number): MelodyNote[] {
  return segmentNotes(trackPitch(samples, rate, { maxSeconds }))
}
export async function melodyFromAsync(samples: Float32Array, rate: number, maxSeconds?: number, onProgress?: (v: number) => void): Promise<MelodyNote[]> {
  return segmentNotes(await trackPitchAsync(samples, rate, { maxSeconds }, onProgress))
}
