import gsap from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'
import { SCENES, places } from '../data/places'
import { sfx } from '../lib/audio'
import { makeRope, stepRope } from '../lib/rope'
import { isStill, setUi, ui } from '../lib/state'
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
  wind: 0.3, gust: 0, px: 0, py: 0, slash: 0, angle: 0.42, cutX: 0.5, cutY: 0.5, chroma: 0, shake: 0, shock: 0, shockAmp: 1, shockX: 0.5, shockY: 0.5,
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
  if (isStill()) return void mid?.()
  // Out of the caller's gsap.context: reverting that would restore the split, the fringe and the shake for good.
  queueMicrotask(() => strike(mid))
}
function strike(mid?: () => void) {
  sfx('clash')
  const tl = gsap.timeline()
  Object.assign(u, { angle: 0.42, cutX: 0.5, cutY: 0.5 })
  // Elements, not selectors: callers may be inside a scoped gsap.context.
  const box = document.getElementById('cut')!, line = box.firstElementChild
  tl.set(line, { clearProps: 'left,top,width' }).set(line, { rotation: -24.06 }).set(box, { visibility: 'visible' })
    .fromTo(line, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: D.strike, ease: 'strike' }, 0)
    .add(() => {
      mid?.()
      Object.assign(u, { chroma: 1, slash: 1, shake: 3 })
      for (let i = 0; i < 4; i++) burst(innerWidth * (0.2 + i * 0.2), innerHeight * (0.66 - i * 0.11), 'spark', 5)
    }, D.strike)
    .to(u, { slash: 0, chroma: 0, shake: 0, duration: 0.45, ease: 'settle' }, D.strike + D.hold)
    .to(line, { opacity: 0, duration: 0.4 }, D.strike + D.hold)
    .set(box, { visibility: 'hidden' })
}

/** The visitor's own stroke: the world splits along the line they drew, and each place answers it. */
let slashing: gsap.core.Timeline | null = null
export function slash(x0: number, y0: number, x1: number, y1: number) {
  // One at a time, and never over a full-screen cut.
  if (isStill() || slashing?.isActive() || u.slash > 0 || journey) return
  const box = document.getElementById('cut')!, line = box.firstElementChild!, a = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0), reach = Math.max(innerWidth, innerHeight)
  Object.assign(u, { angle: -a, cutX: (x0 + x1) / 2 / innerWidth, cutY: 1 - (y0 + y1) / 2 / innerHeight })
  sfx('draw')
  const sec = ui.get().section, kind: BurstKind = sec === 'temple' ? 'snow' : sec === 'dojo' || sec === 'opening' || sec === 'battlement' ? 'leaf' : 'spark'
  slashing = gsap.timeline({ onComplete: () => void gsap.set(line, { clearProps: 'left,top,width' }) })
  slashing.set(line, { left: x0 - Math.cos(a) * reach * 0.25, top: y0 - Math.sin(a) * reach * 0.25, width: len + reach * 0.5, rotation: (a * 180) / Math.PI }).set(box, { visibility: 'visible' })
    .fromTo(line, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.09, ease: 'strike' }, 0)
    .add(() => {
      sfx('clash')
      Object.assign(u, { chroma: 0.9, slash: 1.5, shake: 2.5 })
      for (let i = 0; i < 6; i++) burst(x0 + ((x1 - x0) * i) / 5, y0 + ((y1 - y0) * i) / 5, i % 2 ? kind : 'spark', 4)
      engine?.emit(kind === 'leaf' ? 0 : kind === 'snow' ? 11 : 9, (x0 + x1) / 2, (y0 + y1) / 2, 26, 340, 1.3, 260, 9)
      if (sec === 'tower') gsap.timeline().to(u, { flash: 0.14, duration: 0.12 }).to(u, { flash: 0, duration: 1.1 })
    }, 0.1)
    .to(u, { slash: 0, chroma: 0, shake: 0, duration: 0.6, ease: 'settle' }, 0.24)
    .to(line, { opacity: 0, duration: 0.35 }, 0.2)
    .set(box, { visibility: 'hidden' })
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
/** Paper ripples out from under a stamp. */
export function ripple(x: number, y: number) {
  if (isStill()) return
  Object.assign(u, { shockX: x / innerWidth, shockY: 1 - y / innerHeight, shockAmp: 0.42 })
  gsap.fromTo(u, { shock: 0.02 }, { shock: 0.75, duration: 0.95, ease: 'power2.out', overwrite: 'auto', onComplete: () => Object.assign(u, { shock: 0, shockAmp: 1 }) })
}
/** Hanging things share the wind: damped pendulums that run only while on screen. `each` also gets every angle. */
export function sway(root: Element, selector: string, each?: (el: HTMLElement, angle: number, i: number) => void) {
  const items = [...root.querySelectorAll<HTMLElement>(selector)].map((el) => ({ el, a: 0, v: 0 }))
  let on = false
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting })
  io.observe(root)
  const step = (time: number, ms: number) => {
    if (!on) return
    const dt = Math.min(0.04, ms / 1000)
    items.forEach((s, i) => {
      s.v += (-30 * s.a - 2 * s.v + u.vel * 40 + (u.wind * (0.8 + 0.35 * Math.sin(time * 1.9 + i * 1.4)) - 0.2) * 130) * dt
      s.a = Math.max(-11, Math.min(11, s.a + s.v * dt))
      s.el.style.transform = `rotate(${s.a.toFixed(2)}deg)`
      each?.(s.el, s.a, i)
    })
  }
  gsap.ticker.add(step)
  return {
    push: (el: Element, v: number) => { const s = items.find((x) => x.el === el); if (s) s.v += v },
    stop: () => { gsap.ticker.remove(step); io.disconnect(); items.forEach((s) => { s.el.style.transform = '' }) },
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
  // A thrown line: slack in the air, then snapped taut, then cut loose.
  const head = { x: innerWidth / 2, y: innerHeight + 20 }, end = { x: (innerWidth * place.x) / 100, y: (innerHeight * Math.min(place.y, 70)) / 100 }
  const span = Math.hypot(end.x - head.x, end.y - head.y), line = { x: head.x, y: head.y, length: 10, held: true }, rope = makeRope(22, head.x, head.y)
  const pull = () => {
    for (let i = 0; i < 2; i++) stepRope(rope, head, line.held ? line : null, line.length, 2600, 1 / 120)
    const p = document.querySelector('#rope path')
    p?.setAttribute('d', 'M' + rope.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L'))
    document.querySelector('#rope circle')?.setAttribute('transform', `translate(${rope[21].x},${rope[21].y})`)
  }
  journey = gsap.timeline({ paused: true, onComplete: () => { land(); gsap.ticker.remove(pull); engine?.endTravel(); u.whip = 0; setUi({ travel: null }); journey = null } })
  const tl = journey
  requestAnimationFrame(() => {
    if (journey !== tl) return
    tl.add(() => engine?.beginTravel(scene.id, scene.art), 0.02)
      .add(() => gsap.ticker.add(pull), 0)
      .fromTo('#letterbox', { '--lb': 0 }, { '--lb': 1, duration: 0.2, ease: 'power2.out' }, 0)
      .to(line, { x: end.x, y: end.y, duration: 0.2, ease: 'power2.out' }, 0.05)
      .to(line, { length: span * 1.22, duration: 0.2, ease: 'power1.out' }, 0.05)
      .to(line, { length: span * 0.98, duration: 0.1, ease: 'power3.in' }, 0.26)
      .add(() => { const m = rope[11]; m.px = m.x + 14 }, 0.36)
      .to(u, { whip: 1, duration: 0.32, ease: 'draw' }, 0.22)
      .add(() => { line.held = false; void cut(() => { engine?.midTravel(); land() }) }, 0.46)
      .to(u, { whip: 0, duration: 0.3, ease: 'settle' }, 0.62)
      .to('#rope', { opacity: 0, duration: 0.15 }, 0.56)
      .set('#travel-title', { opacity: 0 }, 0).to('#travel-title', { opacity: 1, duration: 0.12 }, 0.56)
      .fromTo('#travel-title', { '--p': 0 }, { '--p': 1, duration: 0.3, ease: 'power2.out' }, 0.58)
      .to('#letterbox', { '--lb': 0, duration: 0.2, ease: 'power2.in' }, 0.88)
      .to('#travel', { opacity: 0, duration: 0.14 }, 0.96)
      .play()
  })
}
