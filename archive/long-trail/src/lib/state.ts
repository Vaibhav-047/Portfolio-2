import { useEffect, useState } from 'react'
import { places, type Place } from '../data/places'
import { createStore, load, useStore } from './store'
import { timeOfDay, type Time } from './time'
import { sfx } from './audio'

export type Settings = {
  time: 'auto' | Time; quality: 'auto' | 'high' | 'low'; reduceMotion: boolean; pauseBackground: boolean
  cursor: 'compass' | 'minimal' | 'native'; music: number; ambience: number; effects: number; hideContact: boolean
}
const defaults: Settings = { time: 'auto', quality: 'auto', reduceMotion: false, pauseBackground: false, cursor: 'compass', music: 0.5, ambience: 0.5, effects: 0.6, hideContact: false }
export const settings = createStore<Settings>({ ...defaults, ...load<Partial<Settings>>('lt.settings', {}) }, 'lt.settings')
export const setSetting = (patch: Partial<Settings>) => settings.set({ ...settings.get(), ...patch })
export const useSettings = () => useStore(settings)

/** Keeps only real place ids, so hand-edited or old storage cannot inflate the count. */
export const cleanVisited = (v: unknown) => places.map((p) => p.id).filter((id) => Array.isArray(v) && v.includes(id))
export const visited = createStore<string[]>(cleanVisited(load<unknown>('lt.visited', [])), 'lt.visited')
export const charted = createStore<boolean>(load('lt.charted', false), 'lt.charted')
export const markVisited = (id: string) => {
  const next = cleanVisited([...visited.get(), id])
  if (next.length !== visited.get().length) visited.set(next)
}
export const resetExploration = () => {
  visited.set([])
  charted.set(false)
}

export type DialogName = 'ride' | 'saddlebag' | 'settings' | 'postmaster' | 'menu'
type Ui = { dialog: DialogName | null; tour: boolean; card: Place | null; section: string; project: number; picked: boolean; sound: boolean; replay: number }
// Sound is deliberately not saved: every visit starts silent.
export const ui = createStore<Ui>({ dialog: null, tour: false, card: null, section: 'opening', project: 0, picked: false, sound: false, replay: 0 })
export const setUi = (patch: Partial<Ui>) => ui.set({ ...ui.get(), ...patch })
export const useUi = () => useStore(ui)

const mq = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)')
export const reduced = () => settings.get().reduceMotion || !!mq?.matches
export function useReduced() {
  const s = useSettings()
  const [m, setM] = useState(!!mq?.matches)
  useEffect(() => {
    const f = () => setM(!!mq?.matches)
    mq?.addEventListener('change', f)
    return () => mq?.removeEventListener('change', f)
  }, [])
  return s.reduceMotion || m
}
export function lowQuality(q: Settings['quality']) {
  if (q !== 'auto') return q === 'low'
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  return n.hardwareConcurrency <= 4 || (n.deviceMemory ?? 8) <= 4 || !!n.connection?.saveData
}
export function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000)
    return () => clearInterval(t)
  }, [])
  return now
}
export function useTime(): Time {
  const s = useSettings()
  const now = useClock()
  return s.time === 'auto' ? timeOfDay(now.getHours()) : s.time
}

// ---------- getting around ----------
export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' })
  document.getElementById(`${id}-title`)?.focus({ preventScroll: true })
  history.replaceState(null, '', id === 'opening' ? '/' : `#${id}`)
}
let timer = 0
export function travel(id: string) {
  const place = places.find((p) => p.id === id)
  clearTimeout(timer)
  setUi({ dialog: null })
  // The short delay lets a closing dialog release its scroll lock first.
  if (!place || reduced()) return void (timer = window.setTimeout(() => scrollToId(id), 60))
  sfx('stamp')
  setUi({ card: place })
  timer = window.setTimeout(() => {
    setUi({ card: null })
    scrollToId(id)
  }, 1500)
}

export const path = createStore(typeof location === 'undefined' ? '/' : location.pathname)
export function go(to: string) {
  history.pushState(null, '', to)
  path.set(location.pathname)
  window.scrollTo(0, 0)
}
