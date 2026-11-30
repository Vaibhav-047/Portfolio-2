import type { Time } from './time'
export type Sfx = 'draw' | 'clash' | 'paper' | 'stamp' | 'rope' | 'bell' | 'step'
export type AudioState = { on: boolean; time: Time; section: string; duel: boolean; music: number; ambience: number; effects: number }
type Engine = { update: (s: AudioState) => void; sfx: (n: Sfx) => void }

let engine: Engine | null = null
let loading = false
let last: AudioState | null = null
export const sfx = (n: Sfx) => engine?.sfx(n)

/** Nothing is downloaded or created until the visitor turns sound on. A failure leaves the site silent, never broken. */
export function syncAudio(s: AudioState) {
  last = s
  if (engine) return engine.update(s)
  if (!s.on || loading) return
  loading = true
  import('./audioEngine')
    .then((m) => {
      engine = m.createEngine()
      if (last) engine.update(last)
    })
    .catch(() => {})
    .finally(() => (loading = false))
}
