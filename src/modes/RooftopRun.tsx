import { ArrowLeft, ArrowRight, ArrowUp, Anchor, X } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Dialog } from '../components/ui'
import { places, type Place } from '../data/places'
import { gsap, travel, u } from '../fx/core'
import { sfx } from '../lib/audio'
import { isStill } from '../lib/state'

const KEYS: Record<string, string> = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'j', w: 'j', ' ': 'j', e: 'g' }
// Rooftops climb from the valley to the summit. Every wide gap has a hook above it.
const ROOFS: { x: number; y: number; w: number; place?: number }[] = []
const HOOKS: { x: number; y: number }[] = []
{
  let x = -200, y = 0
  for (let i = 0; i < 24; i++) {
    const place = i % 4 === 1 ? (i - 1) / 4 : undefined
    const w = place !== undefined ? 420 : 230 + ((i * 97) % 120)
    ROOFS.push({ x, y, w, place })
    const wide = i % 3 === 2, gap = wide ? 340 : 90 + ((i * 53) % 60)
    if (wide) HOOKS.push({ x: x + w + gap * 0.55, y: y - 250 })
    x += w + gap
    y -= wide ? 60 : ((i * 31) % 70) - 5
  }
}
const END = ROOFS.at(-1)!.x + ROOFS.at(-1)!.w
const lanternOf = (i: number) => { const r = ROOFS.find((q) => q.place === i)!; return { x: r.x + r.w * 0.5, y: r.y } }

export default function RooftopRun({ onClose }: { onClose: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null), held = useRef(new Set<string>())
  const me = useRef({ x: 60, y: -10, vx: 0, vy: 0, face: 1, ground: 0, last: 0, hook: null as null | { x: number; y: number } })
  const [at, setAt] = useState<Place | null>(null)
  useEffect(() => {
    const c = cv.current!.getContext('2d')!, still = isStill()
    let W = 1, H = 1
    const size = () => { const d = Math.min(devicePixelRatio, 1.5); W = cv.current!.clientWidth; H = cv.current!.clientHeight; cv.current!.width = W * d; cv.current!.height = H * d; c.setTransform(d, 0, 0, d, 0, 0) }
    const ro = new ResizeObserver(size)
    ro.observe(cv.current!)
    size()
    const imgs = ['sky', 'far', 'mid'].map((l) => { const i = new Image(); i.src = `/art/hero-night-${l}-800.webp`; return i })
    let t = 0, camX = me.current.x, camY = me.current.y, cur: Place | null = null, jumpHeld = false, stepAt = 0
    const ghosts: { p: string; x: number; y: number; f: number; l: number }[] = [], bits: { x: number; y: number; vx: number; vy: number; l: number; tile: boolean }[] = []
    const puff = (x: number, y: number, n: number, tile: boolean) => { if (!still) for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 110, l: 0.6, tile }) }
    const load = (src: string) => { const i = new Image(); i.src = src; return i }
    const runner = Object.fromEntries(['stand', 'jump', 'grapple', ...Array.from({ length: 8 }, (_, i) => `run${i}`)].map((p) => [p, load(`/sprites/hero-${p}.webp`)]))
    const roofTex = load('/sprites/roof.webp'), wallTex = load('/sprites/wall.webp')
    const poseOf = () => { const p = me.current; return p.hook ? 'grapple' : p.ground <= 0 ? 'jump' : Math.abs(p.vx) > 40 ? `run${Math.floor(t * 14) % 8}` : 'stand' }
    const body = (pose: string, x: number, y: number, f: number, a: number) => { const i = runner[pose]; if (!i.complete || !i.naturalWidth) return; c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(f, 1); c.drawImage(i, -84, -147 + 2, 168, 168); c.restore() }
    const tick = (_: number, ms: number) => {
      if (document.hidden) return
      const dt = Math.min(0.033, ms / 1000), p = me.current, k = held.current
      t += dt
      const ix = +k.has('r') - +k.has('l')
      if (ix) p.face = ix
      if (k.has('g') && !p.hook) {
        const h = HOOKS.filter((q) => Math.hypot(q.x - p.x, q.y - p.y) < 400 && q.y < p.y - 40).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]
        if (h) { p.hook = h; sfx('rope') }
        k.delete('g')
      }
      const oy = p.y
      if (p.hook) {
        const dx = p.hook.x - p.x, dy = p.hook.y + 30 - p.y, d = Math.hypot(dx, dy)
        p.vx = (dx / d) * 760; p.vy = (dy / d) * 760
        if (d < 34) { p.hook = null; p.vx = 400 * p.face; p.vy = -330 }
      } else {
        p.vx += ix * 1500 * dt; p.vx *= Math.exp(-(ix ? 2.4 : 7) * dt); p.vx = Math.max(-330, Math.min(p.vx, p.ground > 0 ? 330 : 420)); p.vy += 1700 * dt
        if (k.has('j') && !jumpHeld && p.ground > 0) { p.vy = -660; p.ground = 0; puff(p.x, p.y, 4, false) }
        jumpHeld = k.has('j')
      }
      p.x += p.vx * dt; p.y += p.vy * dt; p.ground -= dt
      p.x = Math.max(-190, Math.min(END - 20, p.x))
      for (const r of ROOFS) if (!p.hook && p.vy >= 0 && p.x > r.x - 6 && p.x < r.x + r.w + 6 && oy <= r.y + 2 && p.y >= r.y) { if (p.vy > 260) { puff(p.x, r.y, 8, true); sfx('step') } p.y = r.y; p.vy = 0; p.ground = 0.1 }
      // no fail state: a fall returns you to the last lantern
      if (p.y > ROOFS.reduce((m, r) => (Math.abs(r.x - p.x) < 900 ? Math.max(m, r.y) : m), -1e9) + 560) { const l = lanternOf(p.last); Object.assign(p, { x: l.x - 40, y: l.y - 4, vx: 0, vy: 0, hook: null }) }
      if (p.ground > 0 && Math.abs(p.vx) > 120 && t > stepAt) { stepAt = t + 0.24; sfx('step') }
      let near: Place | null = null
      places.forEach((q, i) => { const l = lanternOf(i); if (Math.abs(l.x - p.x) < 90 && Math.abs(l.y - p.y) < 120) { near = q; p.last = i } })
      if (near !== cur) { cur = near; setAt(near); if (near) sfx('bell') }
      if (!still && Math.abs(p.vx) > 250) ghosts.push({ p: poseOf(), x: p.x, y: p.y, f: p.face, l: 0.25 })
      const follow = 1 - Math.exp(-5 * dt)
      camX += (p.x + p.face * 60 - camX) * follow; camY += (p.y - 40 - camY) * follow
      // ---------- draw ----------
      c.fillStyle = '#0B1020'; c.fillRect(0, 0, W, H)
      const s = Math.max(W / 1600, H / 900) * 1.15
      imgs.forEach((im, i) => { if (im.complete && im.naturalWidth) c.drawImage(im, (W - 1600 * s) / 2 - ((camX / END) * [10, 60, 130][i]), (H - 900 * s) / 2 + (camY / -900) * [0, 20, 46][i], 1600 * s, 900 * s) })
      c.save(); c.translate(W / 2 - camX, H * (H < 520 ? 0.8 : 0.62) - camY)
      for (const r of ROOFS) {
        if (r.x > camX + W || r.x + r.w < camX - W) continue
        c.fillStyle = '#070b14'; c.fillRect(r.x + 26, r.y + 30, r.w - 52, 900)
        if (wallTex.complete && wallTex.naturalWidth) { c.save(); c.beginPath(); c.rect(r.x + 26, r.y + 40, r.w - 52, 150); c.clip(); for (let x = r.x + 26; x < r.x + r.w; x += 150) c.drawImage(wallTex, x, r.y + 40, 150, 150); c.restore(); const sh = c.createLinearGradient(0, r.y + 40, 0, r.y + 190); sh.addColorStop(0, 'rgba(4,7,14,.75)'); sh.addColorStop(0.35, 'rgba(4,7,14,.05)'); sh.addColorStop(1, '#070b14'); c.fillStyle = sh; c.fillRect(r.x + 26, r.y + 40, r.w - 52, 151) }
        c.save(); c.beginPath(); c.moveTo(r.x - 26, r.y + 62); c.quadraticCurveTo(r.x + 2, r.y + 40, r.x, r.y - 4); c.lineTo(r.x + r.w, r.y - 4); c.quadraticCurveTo(r.x + r.w - 2, r.y + 40, r.x + r.w + 26, r.y + 62); c.closePath(); c.clip(); c.fillStyle = '#10192b'; c.fillRect(r.x - 30, r.y - 5, r.w + 60, 70)
        if (roofTex.complete && roofTex.naturalWidth) for (let x = r.x - 30, i = 0; x < r.x + r.w + 30; x += 100, i++) { c.save(); c.translate(x + (i % 2 ? 100 : 0), 0); c.scale(i % 2 ? -1 : 1, 1); c.drawImage(roofTex, 0, r.y - 5, 100.5, 70); c.restore() }
        c.restore(); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(r.x - 10, r.y + 62, r.w + 20, 7)
        if (r.place !== undefined) {
          const l = lanternOf(r.place), on = r.place === p.last, g = c.createRadialGradient(l.x, l.y - 66, 4, l.x, l.y - 66, 90); g.addColorStop(0, `rgba(255,190,90,${on ? 0.75 : 0.4})`); g.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = g; c.fillRect(l.x - 90, l.y - 156, 180, 180)
          c.fillStyle = '#04060c'; c.fillRect(l.x - 3, l.y - 50, 6, 50); c.fillStyle = '#ffcf83'; c.beginPath(); c.ellipse(l.x, l.y - 66, 13, 18, 0, 0, 7); c.fill()
          c.font = '700 17px "Zen Kaku Gothic New", sans-serif'; c.textAlign = 'center'; const tw = c.measureText(places[r.place].name).width; c.fillStyle = '#0B1020'; c.fillRect(l.x - tw / 2 - 8, l.y - 120, tw + 16, 27); c.fillStyle = '#F2EAD9'; c.fillText(places[r.place].name, l.x, l.y - 101)
        }
      }
      for (const h of HOOKS) { const near2 = Math.hypot(h.x - p.x, h.y - p.y) < 400, q = 8 + Math.sin(t * 4) * 2; c.strokeStyle = near2 ? '#ffe9b0' : '#D8B15A'; c.lineWidth = near2 ? 4 : 2.5; c.beginPath(); c.arc(h.x, h.y, q + 6, 0.6, 5.4); c.stroke(); c.fillStyle = `rgba(216,177,90,${near2 ? 0.4 : 0.18})`; c.beginPath(); c.arc(h.x, h.y, 28 + q, 0, 7); c.fill() }
      if (p.hook) { c.strokeStyle = '#d9c9a4'; c.lineWidth = 3; c.beginPath(); c.moveTo(p.x + 10 * p.face, p.y - 96); c.lineTo(p.hook.x, p.hook.y); c.stroke() }
      for (let i = ghosts.length; i--;) { const g = ghosts[i]; g.l -= dt; if (g.l <= 0) ghosts.splice(i, 1); else body(g.p, g.x, g.y, g.f, g.l * 0.6) }
      body(poseOf(), p.x, p.y, p.face, 1)
      for (let i = bits.length; i--;) { const b = bits[i]; b.l -= dt; if (b.l <= 0) { bits.splice(i, 1); continue } b.vy += 500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; c.fillStyle = b.tile ? '#4a5f8c' : 'rgba(169,184,196,.6)'; c.fillRect(b.x, b.y, b.tile ? 6 : 4, b.tile ? 4 : 4) }
      c.restore()
      c.fillStyle = 'rgba(169,184,196,.35)'
      for (let i = 0; i < 24; i++) { const x = ((i * 173 + t * (40 + i * 3) * (1 + u.wind)) % (W + 80)) - 40; c.fillRect(x, (i * 97) % H, 18 * u.wind + 4, 1) }
    }
    gsap.ticker.add(tick)
    const down = (e: KeyboardEvent) => {
      const k = KEYS[e.key.toLowerCase()]
      if (!k || e.metaKey || e.ctrlKey || e.altKey) return
      // Space must still press a focused button.
      if (e.key === ' ' && (e.target as Element).closest('button')) return
      e.preventDefault()
      if (!(k === 'g' && e.repeat)) held.current.add(k)
    }
    const up = (e: KeyboardEvent) => void held.current.delete(KEYS[e.key.toLowerCase()])
    const clear = () => held.current.clear()
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', clear)
    return () => { gsap.ticker.remove(tick); ro.disconnect(); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', clear) }
  }, [])
  const hold = (k: string) => ({ onPointerDown: (e: PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); held.current.add(k) }, onPointerUp: () => held.current.delete(k), onPointerCancel: () => held.current.delete(k), onLostPointerCapture: () => held.current.delete(k) })
  const pad = 'icon-btn !min-h-13 !min-w-13 border border-[#52648c] bg-indigo touch-none select-none'
  const warp = (i: number) => { const l = lanternOf(i); Object.assign(me.current, { x: l.x - 40, y: l.y - 4, vx: 0, vy: 0, hook: null, last: i }) }
  return (
    <Dialog title="Rooftop run" hideTitle kind="" onClose={onClose} className="h-dvh w-screen bg-night">
      <div className="flex flex-wrap items-center gap-x-4 border-b border-gold/40 bg-night px-3">
        <h2 className="display text-xl">Rooftop run</h2>
        <p className="hidden text-mist md:block">Arrows or WASD to run and jump. E to grapple. Escape to leave.</p>
        <button className="icon-btn ml-auto" aria-label="Leave the run" onClick={onClose}><X aria-hidden /></button>
      </div>
      <div className="relative min-h-0 flex-1">
        <canvas ref={cv} className="absolute inset-0 h-full w-full" role="img" aria-label="A cloaked runner on moonlit rooftops" />
        <div role="status" className="pointer-events-none absolute inset-x-0 top-4 flex justify-center px-3">{at && <div className="paper pointer-events-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-5 py-2"><p className="head text-lg">Arrived at {at.name}</p><button className="btn btn-dark" onClick={() => travel(at.id)}>Open {at.section}</button></div>}</div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-gold/40 bg-night p-2">
        <div className="min-w-0 flex-1 basis-64"><p className="data text-mist">Instant warp</p><ul className="grid grid-cols-2 gap-x-2 sm:grid-cols-3 lg:grid-cols-6">{places.map((p, i) => <li key={p.id}><button className="min-h-11 w-full px-1 text-left text-[.9rem] leading-tight underline underline-offset-4 hover:bg-indigo" onClick={() => warp(i)}>{p.name}</button></li>)}</ul></div>
        <div role="group" aria-label="Run controls" className="mx-auto flex shrink-0 gap-1">
          <button aria-label="Run left" className={pad} {...hold('l')}><ArrowLeft aria-hidden /></button><button aria-label="Run right" className={pad} {...hold('r')}><ArrowRight aria-hidden /></button><button aria-label="Jump" className={pad} {...hold('j')}><ArrowUp aria-hidden /></button><button aria-label="Grapple" className={pad} {...hold('g')}><Anchor aria-hidden /></button>
        </div>
      </div>
    </Dialog>
  )
}
