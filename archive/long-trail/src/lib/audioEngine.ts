// Everything is synthesised here: original melodies, no audio files to license or go missing.
import type { AudioState, Sfx } from './audio'
import type { Time } from './time'

// [midi note (0 = rest), beats]
const TRACKS: Record<Time, { bpm: number; notes: [number, number][] }> = {
  dawn: { bpm: 76, notes: [[43, 1], [55, 0.5], [59, 0.5], [62, 1], [59, 1], [45, 1], [57, 0.5], [60, 0.5], [64, 1.5], [62, 0.5], [40, 1], [52, 0.5], [59, 0.5], [64, 1], [67, 1], [48, 1], [60, 0.5], [64, 0.5], [62, 2], [43, 1], [59, 0.5], [62, 0.5], [67, 2], [38, 1], [57, 0.5], [62, 0.5], [66, 1], [62, 1], [43, 3], [0, 2]] },
  golden: { bpm: 88, notes: [[69, 2], [71, 0.5], [74, 1.5], [76, 2], [74, 1], [71, 1], [69, 1.5], [66, 0.5], [64, 2], [62, 1], [64, 1], [66, 1], [69, 1], [71, 3], [0, 1], [74, 1.5], [76, 0.5], [78, 2], [76, 1], [74, 1], [71, 2], [69, 1], [66, 1], [62, 3], [0, 3]] },
  night: { bpm: 60, notes: [[64, 2], [67, 1], [69, 3], [0, 1], [72, 1], [71, 1], [69, 1], [67, 3], [0, 1], [64, 1], [62, 1], [60, 2], [62, 1], [64, 3], [0, 2], [57, 1], [60, 1], [64, 2], [62, 1], [60, 1], [57, 3], [0, 4]] },
}
const COOLDOWN: Record<Sfx, number> = { paper: 150, stamp: 400, hoof: 180, key: 60 }
const AMBIENCE: Record<string, 'river' | 'wind' | 'fire'> = { opening: 'river', territory: 'wind', homestead: 'fire', forge: 'fire', depot: 'river', bounties: 'wind', schoolhouse: 'wind', telegraph: 'wind' }
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)

export function createEngine() {
  const ctx = new AudioContext()
  const bus = (to: AudioNode) => { const g = ctx.createGain(); g.gain.value = 0; g.connect(to); return g }
  const master = bus(ctx.destination)
  const music = bus(master), amb = bus(master), fx = bus(master)
  let state: AudioState | null = null

  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  const ramp = (g: GainNode, v: number, s = 0.6) => g.gain.setTargetAtTime(v, ctx.currentTime, s)
  const env = (t: number, peak: number, attack: number, dur: number, to: AudioNode) => {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + attack)
    g.gain.setTargetAtTime(0, t + Math.max(attack, dur - 0.1), 0.12)
    g.connect(to)
    return g
  }
  const filter = (type: BiquadFilterType, f: number, q: number, to: AudioNode) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n }

  // guitar: Karplus–Strong plucked string
  const plucks = new Map<number, AudioBuffer>()
  function pluck(midi: number, t: number) {
    let b = plucks.get(midi)
    if (!b) {
      const N = Math.round(ctx.sampleRate / hz(midi)), len = ctx.sampleRate * 2.4
      b = ctx.createBuffer(1, len, ctx.sampleRate)
      const d = b.getChannelData(0)
      for (let i = 0; i < len; i++) d[i] = i < N ? Math.random() * 2 - 1 : 0.4975 * (d[i - N] + (d[i - N - 1] ?? 0))
      plucks.set(midi, b)
    }
    const s = ctx.createBufferSource()
    s.buffer = b
    s.connect(filter('lowpass', 2600, 0.4, env(t, 0.5, 0.004, 2.2, music)))
    s.start(t); s.stop(t + 2.4)
  }
  function reed(midi: number, t: number, dur: number, kind: 'fiddle' | 'harp') {
    const fid = kind === 'fiddle'
    const g = env(t, fid ? 0.11 : 0.09, fid ? 0.18 : 0.07, dur, music)
    const f = filter(fid ? 'lowpass' : 'bandpass', fid ? 2100 : 1300, fid ? 1.2 : 0.8, g)
    const lfo = ctx.createOscillator(), depth = ctx.createGain()
    lfo.frequency.value = fid ? 5.4 : 4.6
    depth.gain.value = hz(midi) * (fid ? 0.006 : 0.004)
    lfo.connect(depth); lfo.start(t); lfo.stop(t + dur + 0.6)
    for (const det of fid ? [-5, 5] : [-8, 0, 8]) {
      const o = ctx.createOscillator()
      o.type = fid ? 'sawtooth' : 'square'
      o.frequency.value = hz(midi); o.detune.value = det
      depth.connect(o.frequency); o.connect(f); o.start(t); o.stop(t + dur + 0.6)
    }
  }
  let track: Time = 'dawn', idx = 0, next = 0
  setInterval(() => {
    if (!state?.on || ctx.state !== 'running') return
    if (state.time !== track) { track = state.time; idx = 0; next = ctx.currentTime + 1 }
    if (next < ctx.currentTime) next = ctx.currentTime + 0.1
    const T = TRACKS[track], beat = 60 / T.bpm
    while (next < ctx.currentTime + 0.6) {
      const [m, len] = T.notes[idx++ % T.notes.length]
      if (m) track === 'dawn' ? pluck(m, next) : reed(m, next, len * beat, track === 'golden' ? 'fiddle' : 'harp')
      next += len * beat
    }
  }, 200)

  // ambience beds
  const bed = (type: BiquadFilterType, f: number, q: number, rate: number, depth: number) => {
    const g = bus(amb), s = ctx.createBufferSource(), fl = filter(type, f, q, g), lfo = ctx.createOscillator(), d = ctx.createGain()
    s.buffer = noise; s.loop = true; s.connect(fl); s.start()
    lfo.frequency.value = rate; d.gain.value = depth; lfo.connect(d); d.connect(fl.frequency); lfo.start()
    return g
  }
  const beds = { river: bed('bandpass', 900, 0.6, 0.35, 300), wind: bed('lowpass', 380, 2, 0.09, 220), fire: bed('lowpass', 220, 0.5, 0.5, 60) }
  setInterval(() => {
    if (!state?.on || AMBIENCE[state.section] !== 'fire' || ctx.state !== 'running') return
    for (let i = 0; i < 3; i++) if (Math.random() > 0.4) burst(ctx.currentTime + Math.random() * 0.4, 0.03, 1800 + Math.random() * 2500, 0.25, amb)
  }, 420)

  function burst(t: number, dur: number, f: number, vol: number, to: AudioNode = fx, type: BiquadFilterType = 'bandpass') {
    const s = ctx.createBufferSource()
    s.buffer = noise
    s.connect(filter(type, f, 0.9, env(t, vol, 0.005, dur, to)))
    s.start(t, Math.random() * 2); s.stop(t + dur + 0.5)
  }
  function thump(t: number, f: number, vol: number) {
    const o = ctx.createOscillator()
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(f / 3, t + 0.14)
    o.connect(env(t, vol, 0.004, 0.14, fx)); o.start(t); o.stop(t + 0.6)
  }
  const lastAt: Partial<Record<Sfx, number>> = {}
  document.addEventListener('visibilitychange', () => state && sync(state))
  function sync(s: AudioState) {
    const run = s.on && !document.hidden
    if (run) void ctx.resume().catch(() => {})
    else void ctx.suspend().catch(() => {})
  }
  return {
    update(s: AudioState) {
      state = s
      sync(s)
      ramp(master, s.on ? 0.8 : 0, 0.15); ramp(music, s.music, 0.2); ramp(amb, s.ambience, 0.2); ramp(fx, s.effects, 0.1)
      const a = AMBIENCE[s.section] ?? 'wind'
      ramp(beds.river, a === 'river' ? 0.09 : 0); ramp(beds.wind, a === 'wind' ? 0.3 : 0); ramp(beds.fire, a === 'fire' ? 0.3 : 0)
    },
    sfx(name: Sfx) {
      const now = performance.now()
      if (!state?.on || document.hidden || now - (lastAt[name] ?? -1e9) < COOLDOWN[name]) return
      lastAt[name] = now
      const t = ctx.currentTime + 0.01
      if (name === 'paper') burst(t, 0.16, 3200, 0.18)
      if (name === 'stamp') { thump(t, 130, 0.7); burst(t, 0.06, 700, 0.3) }
      if (name === 'hoof') { thump(t, 190, 0.28); thump(t + 0.09, 160, 0.2) }
      if (name === 'key') { const o = ctx.createOscillator(); o.frequency.value = 640; o.connect(env(t, 0.1, 0.003, 0.05 + Math.random() * 0.06, fx)); o.start(t); o.stop(t + 0.5) }
    },
  }
}
