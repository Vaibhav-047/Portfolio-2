// Everything is synthesised here: original melodies, no audio files to license or go missing.
import type { AudioState, Sfx } from './audio'
import type { Time } from './time'

// [midi note (0 = rest), beats]. Original phrases on the miyako-bushi and hirajoshi scales.
const FLUTE: Record<Time, { bpm: number; notes: [number, number][] }> = {
  dawn: { bpm: 54, notes: [[62, 3], [63, 1], [67, 3], [0, 1], [69, 2], [67, 1], [63, 1], [62, 4], [0, 3], [57, 2], [62, 2], [63, 1], [62, 4], [0, 4]] },
  dusk: { bpm: 60, notes: [[69, 2], [70, 1], [69, 1], [65, 3], [0, 1], [64, 2], [65, 1], [69, 3], [0, 2], [74, 2], [70, 1], [69, 2], [65, 1], [64, 4], [0, 4]] },
  night: { bpm: 48, notes: [[57, 4], [0, 1], [58, 1], [62, 4], [0, 2], [64, 2], [62, 1], [58, 1], [57, 5], [0, 4], [53, 3], [57, 4], [0, 4]] },
  snow: { bpm: 44, notes: [[64, 4], [0, 2], [65, 2], [69, 4], [0, 3], [71, 2], [69, 3], [0, 2], [65, 2], [64, 5], [0, 5]] },
}
const KOTO: [number, number][] = [[50, 1], [57, 0.5], [62, 0.5], [63, 1], [0, 1], [67, 0.5], [63, 0.5], [62, 1], [57, 2], [0, 2], [51, 1], [55, 0.5], [62, 1.5], [0, 3]]
const TAIKO = [1, 0, 0, 0.5, 0, 0.6, 0, 0, 1, 0, 0.5, 0, 0.7, 0, 0.5, 0.5]
const COOLDOWN: Record<Sfx, number> = { draw: 160, clash: 90, paper: 150, stamp: 300, rope: 400, bell: 900, step: 140 }
const AMBIENCE: Record<string, 'wind' | 'rain' | 'fire'> = { opening: 'wind', territory: 'wind', dojo: 'wind', forge: 'fire', archive: 'wind', battlement: 'fire', temple: 'wind', tower: 'rain', finale: 'wind' }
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
  // shakuhachi: a sine with breath and a slow-opening vibrato
  function flute(midi: number, t: number, dur: number) {
    const g = env(t, 0.16, 0.25, dur, music), o = ctx.createOscillator(), o2 = ctx.createOscillator(), h = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain(), br = ctx.createBufferSource(), bg = ctx.createGain()
    o.frequency.setValueAtTime(hz(midi) * 0.97, t); o.frequency.linearRampToValueAtTime(hz(midi), t + 0.18)
    o2.type = 'triangle'; o2.frequency.value = hz(midi) * 2; h.gain.value = 0.16
    lfo.frequency.value = 4.6; depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(hz(midi) * 0.011, t + dur)
    lfo.connect(depth); depth.connect(o.frequency); o.connect(g); o2.connect(h); h.connect(g)
    br.buffer = noise; br.loop = true; bg.gain.value = 0.1; br.connect(filter('bandpass', hz(midi) * 2, 3, bg)); bg.connect(g)
    for (const n of [o, o2, lfo, br]) { n.start(t); n.stop(t + dur + 0.7) }
  }
  let track: Time = 'night', idx = 0, next = 0, k = 0, knext = 0, d = 0, dnext = 0
  setInterval(() => {
    if (!state?.on || ctx.state !== 'running') return
    const now = ctx.currentTime
    if (state.time !== track) { track = state.time; idx = 0; next = now + 1 }
    if (next < now) next = now + 0.1
    if (knext < now) knext = now + 0.4
    if (dnext < now) dnext = now + 0.1
    const T = FLUTE[track], beat = 60 / T.bpm
    while (next < now + 0.6) { const [m, len] = T.notes[idx++ % T.notes.length]; if (m && !state.duel) flute(m, next, len * beat); next += len * beat }
    // koto joins everywhere but the open night; taiko belongs to the duel
    while (knext < now + 0.6) { const [m, len] = KOTO[k++ % KOTO.length]; if (m && (track !== 'night' || state.section !== 'opening')) pluck(m, knext); knext += len * beat }
    while (dnext < now + 0.6) { const v = TAIKO[d++ % TAIKO.length]; if (v && state.duel) { drum(dnext, 78, v * 0.8, music); burst(dnext, 0.05, 240, v * 0.25, music, 'lowpass') } dnext += 0.21 }
  }, 200)

  // ambience beds
  const bed = (type: BiquadFilterType, f: number, q: number, rate: number, depth: number) => {
    const g = bus(amb), s = ctx.createBufferSource(), fl = filter(type, f, q, g), lfo = ctx.createOscillator(), d = ctx.createGain()
    s.buffer = noise; s.loop = true; s.connect(fl); s.start()
    lfo.frequency.value = rate; d.gain.value = depth; lfo.connect(d); d.connect(fl.frequency); lfo.start()
    return g
  }
  const beds = { rain: bed('highpass', 1800, 0.4, 0.2, 300), wind: bed('lowpass', 380, 2, 0.09, 220), fire: bed('lowpass', 220, 0.5, 0.5, 60) }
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
  function drum(t: number, f: number, vol: number, to: AudioNode = fx) {
    const o = ctx.createOscillator()
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(f / 3, t + 0.14)
    o.connect(env(t, vol, 0.004, 0.2, to)); o.start(t); o.stop(t + 0.6)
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
      ramp(beds.rain, a === 'rain' ? 0.05 : 0); ramp(beds.wind, a === 'wind' ? 0.3 : 0); ramp(beds.fire, a === 'fire' ? 0.3 : 0)
    },
    sfx(name: Sfx) {
      const now = performance.now()
      if (!state?.on || document.hidden || now - (lastAt[name] ?? -1e9) < COOLDOWN[name]) return
      lastAt[name] = now
      const t = ctx.currentTime + 0.01
      if (name === 'paper') burst(t, 0.16, 3200, 0.16)
      if (name === 'draw') { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(3600, t + 0.22); o.connect(env(t, 0.05, 0.02, 0.24, fx)); o.start(t); o.stop(t + 0.8); burst(t, 0.2, 5200, 0.1) }
      if (name === 'clash') { for (const [f, v] of [[2350, 0.09], [3470, 0.06], [5210, 0.04]]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f * (0.98 + Math.random() * 0.04); o.connect(env(t, v, 0.002, 0.16, fx)); o.start(t); o.stop(t + 0.8) } burst(t, 0.05, 4200, 0.3) }
      if (name === 'stamp') { drum(t, 130, 0.7); burst(t, 0.06, 700, 0.3) }
      if (name === 'rope') { burst(t, 0.22, 1500, 0.22); burst(t + 0.2, 0.04, 2600, 0.3) }
      if (name === 'step') { drum(t, 210, 0.14); burst(t, 0.03, 1900, 0.1) }
      if (name === 'bell') for (const [f, v, l] of [[196, 0.2, 3.5], [392.5, 0.09, 2.6], [587, 0.05, 1.8], [1046, 0.02, 1]]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(env(t, v, 0.004, l, fx)); o.start(t); o.stop(t + l + 0.8) }
    },
  }
}
