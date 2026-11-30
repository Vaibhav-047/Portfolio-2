import gsap from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'
import { SCENES, places } from '../data/places'
import { sfx } from '../lib/audio'
import { isStill, setUi } from '../lib/state'
import type { Engine } from './engine'

gsap.registerPlugin(ScrollTrigger, CustomEase, DrawSVGPlugin, MorphSVGPlugin, SplitText)
// The motion language: draw, strike, hold, settle.
CustomEase.create('draw', 'M0,0 C0.55,0 0.85,0.35 1,1')
CustomEase.create('strike', 'M0,0 C0.16,1 0.3,1 1,1')
CustomEase.create('settle', 'M0,0 C0.08,0.82 0.17,1 1,1')
export const D = { draw: 0.3, strike: 0.11, hold: 0.06, settle: 0.7 }
export { gsap, ScrollTrigger, SplitText }

/** Values every effect shares. GSAP tweens them; the engine reads them as uniforms. */
export const u = {
  wind: 0.3, gust: 0, px: 0, py: 0, slash: 0, angle: 0.42, chroma: 0, shake: 0, shock: 0, shockX: 0.5, shockY: 0.5,
  paper: 1, ink: 2, reveal: 1, push: 0, whip: 0, dim: 1, cloud: 0, sit: 0, flash: 0, vel: 0, scarf: 1,
}
export let engine: Engine | null = null

/** Loads WebGL only when it can run well; everything has an image and CSS fallback. */
export async function startEngine(canvas: HTMLCanvasElement, alive: () => boolean) {
  try {
    const probe = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    if (!probe) return false
    probe.getExtension('WEBGL_lose_context')?.loseContext()
    const { createEngine } = await import('./engine')
    if (!alive()) return false
    engine = await createEngine(canvas)
    return true
  } catch {
    return false
  }
}
export function stopEngine() {
  engine?.destroy()
  engine = null
}

// ---------- one loop ----------
export let lenis: Lenis | null = null
let gustAt = 4
function tick(time: number, dt: number) {
  lenis?.raf(time * 1000)
  if (time > gustAt) {
    gustAt = time + 8 + Math.random() * 6
    if (!isStill()) gsap.timeline().to(u, { gust: 1, duration: 1.1, ease: 'sine.in' }).to(u, { gust: 0, duration: 2.6, ease: 'sine.out' })
  }
  u.wind = 0.3 + Math.sin(time * 0.6) * 0.1 + u.gust * 0.9
  engine?.frame(time, dt / 1000)
}
export function startLoop() {
  if (!isStill()) {
    lenis = new Lenis({ lerp: 0.12, prevent: (n) => !!n.closest?.('dialog,[data-lenis-prevent]') })
    lenis.on('scroll', () => {
      ScrollTrigger.update()
      u.vel = gsap.utils.clamp(-1, 1, (lenis?.velocity ?? 0) / 60)
    })
  }
  gsap.ticker.lagSmoothing(500, 33)
  gsap.ticker.add(tick)
  return () => {
    gsap.ticker.remove(tick)
    lenis?.destroy()
    lenis = null
  }
}
export function scrollToEl(el: Element, now = false) {
  if (lenis) lenis.scrollTo(el as HTMLElement, now ? { immediate: true, force: true } : { duration: 1.1 })
  else el.scrollIntoView()
}
export function scrollToId(id: string, now = false) {
  const el = document.getElementById(id)
  if (!el) return
  scrollToEl(el, now)
  document.getElementById(`${id}-title`)?.focus({ preventScroll: true })
  history.replaceState(null, '', id === 'opening' ? location.pathname : `#${id}`)
}

// ---------- the cut ----------
/** One thin diagonal slash. Full-screen use is kept for five moments: intro, travel, project change, duel win, finale. */
export function cut(mid?: () => void) {
  const tl = gsap.timeline()
  if (isStill()) { mid?.(); return tl }
  sfx('clash')
  // Elements, not selectors: callers may be inside a scoped gsap.context.
  const box = document.getElementById('cut')!, line = box.firstElementChild
  tl.set(box, { visibility: 'visible' })
    .fromTo(line, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: D.strike, ease: 'strike' }, 0)
    .add(() => {
      mid?.()
      Object.assign(u, { chroma: 1, slash: 1, shake: 3 })
      for (let i = 0; i < 4; i++) burst(innerWidth * (0.2 + i * 0.2), innerHeight * (0.66 - i * 0.11), 'spark', 5)
    }, D.strike)
    .to(u, { slash: 0, chroma: 0, shake: 0, duration: 0.45, ease: 'settle' }, D.strike + D.hold)
    .to(line, { opacity: 0, duration: 0.4 }, D.strike + D.hold)
    .set(box, { visibility: 'hidden' })
  return tl
}

// ---------- pooled DOM bursts (sparks over panels, where the canvas cannot reach) ----------
export type BurstKind = 'spark' | 'ink' | 'snow' | 'leaf' | 'steam'
let pool: HTMLElement[] = []
let next = 0
export function burst(x: number, y: number, kind: BurstKind, count = 8) {
  const host = document.getElementById('bursts')
  if (!host || isStill()) return
  // A remount replaces the host; drop elements that belonged to the old one.
  if (pool[0]?.parentElement !== host) pool = []
  while (pool.length < 56) pool.push(host.appendChild(document.createElement('b')))
  for (let i = 0; i < count; i++) {
    const el = pool[next++ % pool.length], a = Math.random() * Math.PI * 2, d = 20 + Math.random() * (kind === 'spark' ? 80 : 44)
    el.className = kind
    gsap.killTweensOf(el)
    gsap.set(el, { x, y, opacity: 1, scale: 0.5 + Math.random(), rotation: (a * 180) / Math.PI })
    gsap.to(el, { x: x + Math.cos(a) * d, duration: 0.7, ease: 'power3.out' })
    gsap.to(el, { y: y + Math.sin(a) * d * 0.7 + (kind === 'spark' ? 60 : kind === 'steam' ? -60 : 34), duration: 0.7, ease: kind === 'steam' ? 'power1.out' : 'power2.in' })
    gsap.to(el, { opacity: 0, duration: 0.25, delay: 0.45 })
  }
}
export function shockwave(x: number, y: number) {
  sfx('clash')
  if (isStill()) return
  u.shockX = x / innerWidth
  u.shockY = 1 - y / innerHeight
  gsap.fromTo(u, { shock: 0.001 }, { shock: 1.2, duration: 1.1, ease: 'power2.out', onComplete: () => { u.shock = 0 } })
  burst(x, y, 'spark', 18)
}

// ---------- travel ----------
let journey: gsap.core.Timeline | null = null
export const skipTravel = () => journey?.progress(1)
export function travel(id: string) {
  const place = places.find((p) => p.id === id)
  journey?.progress(1)
  setUi({ dialog: null })
  // A short delay lets a closing dialog release its scroll lock first.
  if (!place || isStill()) return void setTimeout(() => scrollToId(id, isStill()), 60)
  sfx('rope')
  setUi({ travel: place })
  const scene = SCENES.find((s) => s.id === id)!
  let landed = false
  const land = () => { if (!landed) { landed = true; scrollToId(id, true) } }
  // The rope and title mount with the state change above, so build on the next tick.
  journey = gsap.timeline({ paused: true, onComplete: () => { land(); engine?.endTravel(); u.whip = 0; setUi({ travel: null }); journey = null } })
  const tl = journey
  requestAnimationFrame(() => {
    if (journey !== tl) return
    tl.add(() => engine?.beginTravel(scene.id, scene.art), 0.02)
      .fromTo('#rope path', { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.2, ease: 'strike' }, 0.05)
      .to(u, { whip: 1, duration: 0.32, ease: 'draw' }, 0.22)
      .add(() => void cut(() => { engine?.midTravel(); land() }), 0.46)
      .to(u, { whip: 0, duration: 0.3, ease: 'settle' }, 0.62)
      .to('#rope', { opacity: 0, duration: 0.15 }, 0.56)
      .fromTo('#travel-title', { '--p': 0 }, { '--p': 1, duration: 0.3, ease: 'power2.out' }, 0.58)
      .to('#travel', { opacity: 0, duration: 0.14 }, 0.96)
      .play()
  })
}
