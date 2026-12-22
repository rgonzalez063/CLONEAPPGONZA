// A small reed-organ synthesizer for the on-screen accordion. Plain Web Audio, no samples.
import { frequency } from './accordion'

export type Register = 'bassoon' | 'clarinet' | 'violin' | 'bandon' | 'master'
export const REGISTERS: Register[] = ['bassoon', 'clarinet', 'violin', 'bandon', 'master']

interface Layer { oct: number; detune: number; gain: number }
export const REGISTER_LAYERS: Record<Register, Layer[]> = {
  bassoon: [{ oct: -1, detune: 0, gain: 1 }],
  clarinet: [{ oct: 0, detune: 0, gain: 1 }],
  violin: [{ oct: 0, detune: -9, gain: 0.6 }, { oct: 0, detune: 9, gain: 0.6 }],
  bandon: [{ oct: 0, detune: 0, gain: 0.7 }, { oct: 1, detune: 0, gain: 0.45 }],
  master: [{ oct: -1, detune: 0, gain: 0.5 }, { oct: 0, detune: -8, gain: 0.55 }, { oct: 0, detune: 8, gain: 0.55 }, { oct: 1, detune: 0, gain: 0.3 }],
}

interface Voice { gain: GainNode; oscs: OscillatorNode[] }

export class Synth {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private voices = new Map<string, Voice>()
  registers = new Set<Register>(['clarinet', 'violin'])
  volume = 0.5

  private ensure(): AudioContext {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new Ctor()
      const comp = this.ctx.createDynamicsCompressor()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.volume
      this.master.connect(comp)
      comp.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  setVolume(v: number) { this.volume = v; if (this.master) this.master.gain.value = v }

  /** Start a note. `id` identifies the voice so it can be released (one voice per id). */
  on(id: string, midi: number, pressure = 1) {
    const ctx = this.ensure()
    this.off(id, true)
    const layers = [...this.registers].flatMap((r) => REGISTER_LAYERS[r])
    if (!layers.length) return
    const out = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 2600
    filter.Q.value = 0.7
    out.gain.setValueAtTime(0, ctx.currentTime)
    out.gain.linearRampToValueAtTime(0.32 * pressure / Math.sqrt(layers.length), ctx.currentTime + 0.03)
    filter.connect(out)
    out.connect(this.master!)
    const oscs: OscillatorNode[] = []
    for (const l of layers) {
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = frequency(midi) * 2 ** l.oct
      o.detune.value = l.detune
      const g = ctx.createGain()
      g.gain.value = l.gain
      o.connect(g)
      g.connect(filter)
      o.start()
      oscs.push(o)
    }
    this.voices.set(id, { gain: out, oscs })
  }

  off(id: string, immediate = false) {
    const v = this.voices.get(id)
    if (!v || !this.ctx) return
    this.voices.delete(id)
    const t = this.ctx.currentTime
    v.gain.gain.cancelScheduledValues(t)
    v.gain.gain.setValueAtTime(v.gain.gain.value, t)
    v.gain.gain.linearRampToValueAtTime(0, t + (immediate ? 0.01 : 0.09))
    for (const o of v.oscs) o.stop(t + (immediate ? 0.02 : 0.12))
  }

  /** A short metronome tick; the first beat of a bar is higher. */
  click(accent = false, pressure = 1) {
    const ctx = this.ensure()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'square'
    o.frequency.value = accent ? 1500 : 1000
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.25 * pressure, ctx.currentTime + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05)
    o.connect(g)
    g.connect(this.master!)
    o.start()
    o.stop(ctx.currentTime + 0.06)
  }

  allOff() { for (const id of [...this.voices.keys()]) this.off(id) }

  /** A short plain note, for lessons and previews. */
  blip(midi: number, seconds = 0.45) {
    const id = `blip-${midi}-${Math.random()}`
    this.on(id, midi)
    setTimeout(() => this.off(id), seconds * 1000)
  }
}

let shared: Synth | null = null
export const synth = () => (shared ??= new Synth())
