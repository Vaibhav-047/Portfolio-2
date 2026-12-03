import { useEffect, useState } from 'react'
import { places, type Place } from '../data/places'
import { createStore, load, useStore } from './store'
import { timeOfDay, type Time } from './time'

export type Weather = 'auto' | 'leaves' | 'rain' | 'snow' | 'clear'
export type Settings = {
  effects: 'cinematic' | 'balanced' | 'still'; time: 'auto' | Time; weather: Weather; reduceMotion: boolean
  cursor: 'blade' | 'minimal' | 'native'; music: number; ambience: number; effectsVol: number; hideContact: boolean
}
const defaults: Settings = { effects: 'cinematic', time: 'auto', weather: 'auto', reduceMotion: false, cursor: 'blade', music: 0.5, ambience: 0.5, effectsVol: 0.6, hideContact: false }
export const settings = createStore<Settings>({ ...defaults, ...load<Partial<Settings>>('qb.settings', {}) }, 'qb.settings')
export const setSetting = (patch: Partial<Settings>) => settings.set({ ...settings.get(), ...patch })
export const useSettings = () => useStore(settings)

/** Keeps only real place ids, so hand-edited or old storage cannot inflate the count. */
export const cleanVisited = (v: unknown) => places.map((p) => p.id).filter((id) => Array.isArray(v) && v.includes(id))
export const visited = createStore<string[]>(cleanVisited(load<unknown>('qb.visited', [])), 'qb.visited')
export const healed = createStore<boolean>(load('qb.healed', false), 'qb.healed')
export const markVisited = (id: string) => {
  const next = cleanVisited([...visited.get(), id])
  if (next.length !== visited.get().length) visited.set(next)
}
export const resetExploration = () => {
  visited.set([])
  healed.set(false)
}

export type DialogName = 'duel' | 'run' | 'bridge' | 'ridges' | 'settings' | 'archivist' | 'menu'
type Ui = { dialog: DialogName | null; tour: boolean; travel: Place | null; section: string; project: number; sound: boolean; replay: number; beacon: boolean; duelWon: boolean; grove: boolean }
// Sound is deliberately not saved: every visit starts silent.
export const ui = createStore<Ui>({ dialog: null, tour: false, travel: null, section: 'opening', project: -1, sound: false, replay: 0, beacon: false, duelWon: false, grove: false })
export const setUi = (patch: Partial<Ui>) => ui.set({ ...ui.get(), ...patch })
export const useUi = () => useStore(ui)

const mq = typeof matchMedia === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)')
/** Still: the visitor's system, the reduce-motion switch, or the Still effects level. */
export const isStill = () => settings.get().reduceMotion || settings.get().effects === 'still' || !!mq?.matches
export function useStill() {
  const s = useSettings()
  const [m, setM] = useState(!!mq?.matches)
  useEffect(() => {
    const f = () => setM(!!mq?.matches)
    mq?.addEventListener('change', f)
    return () => mq?.removeEventListener('change', f)
  }, [])
  return s.reduceMotion || s.effects === 'still' || m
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

export const path = createStore(typeof location === 'undefined' ? '/' : location.pathname)
export function go(to: string) {
  history.pushState(null, '', to)
  path.set(location.pathname)
  window.scrollTo(0, 0)
}
