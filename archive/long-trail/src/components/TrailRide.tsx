import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, X } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { MAP, places, TRAILS, type Place } from '../data/places'
import { sfx } from '../lib/audio'
import { reduced, travel } from '../lib/state'
import { Dialog, Pic } from './ui'

const KEYS: Record<string, string> = { arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd', arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r' }
const REACH = 46, ACCEL = 420, MAX = 190, DRAG = 2.6

export default function TrailRide({ onClose }: { onClose: () => void }) {
  const stage = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), horse = useRef<SVGGElement>(null), dust = useRef<SVGGElement>(null)
  const held = useRef(new Set<string>())
  const pos = useRef({ x: 330, y: 430, vx: 0, vy: 0, a: 0 })
  const [at, setAt] = useState<Place | null>(null)
  useEffect(() => {
    let raf = 0, prev = performance.now(), puff = 0, last = 0, cur: Place | null = null
    const puffs = [...dust.current!.children] as SVGCircleElement[]
    const life = puffs.map(() => 0)
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - prev) / 1000), k = held.current, p = pos.current
      prev = now
      const ix = +k.has('r') - +k.has('l'), iy = +k.has('d') - +k.has('u'), m = Math.hypot(ix, iy) || 1
      p.vx += (ix / m) * ACCEL * dt; p.vy += (iy / m) * ACCEL * dt
      const drag = Math.exp(-DRAG * dt); p.vx *= drag; p.vy *= drag
      const sp = Math.hypot(p.vx, p.vy)
      if (sp > MAX) { p.vx *= MAX / sp; p.vy *= MAX / sp }
      p.x = Math.max(34, Math.min(MAP.w - 34, p.x + p.vx * dt)); p.y = Math.max(34, Math.min(MAP.h - 34, p.y + p.vy * dt))
      if (sp > 12) p.a = (Math.atan2(p.vy, p.vx) * 180) / Math.PI
      horse.current!.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${p.a})`)
      if (sp > 40) {
        sfx('hoof')
        if (!reduced() && now - last > 70) { const c = puffs[puff]; c.setAttribute('cx', String(p.x - p.vx * 0.1 + Math.random() * 8 - 4)); c.setAttribute('cy', String(p.y - p.vy * 0.1 + Math.random() * 8 - 4)); life[puff] = 1; puff = (puff + 1) % puffs.length; last = now }
      }
      puffs.forEach((c, i) => { if (life[i] <= 0) return; life[i] -= dt * 1.1; c.setAttribute('opacity', String(Math.max(0, life[i]) * 0.6)); c.setAttribute('r', String(4 + (1 - life[i]) * 12)) })
      // The map always covers the screen; the camera follows the horse on whatever does not fit.
      const vw = view.current!.clientWidth, vh = view.current!.clientHeight, s = Math.max(vw / MAP.w, vh / MAP.h, 0.8)
      const cx = Math.min(0, Math.max(vw - MAP.w * s, vw / 2 - p.x * s)), cy = Math.min(0, Math.max(vh - MAP.h * s, vh / 2 - p.y * s))
      stage.current!.style.transform = `translate3d(${cx}px,${cy}px,0) scale(${s})`
      const near = places.find((q) => Math.hypot(q.x - p.x, q.y - p.y) <= REACH) ?? null
      if (near !== cur) { cur = near; setAt(near); if (near) sfx('stamp') }
    }
    raf = requestAnimationFrame(loop)
    const down = (e: KeyboardEvent) => { const k = KEYS[e.key.toLowerCase()]; if (!k || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); held.current.add(k) }
    const up = (e: KeyboardEvent) => void held.current.delete(KEYS[e.key.toLowerCase()])
    const clear = () => held.current.clear()
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', clear)
    return () => { cancelAnimationFrame(raf); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', clear) }
  }, [])
  const hold = (k: string) => ({ onPointerDown: (e: PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); held.current.add(k) }, onPointerUp: () => held.current.delete(k), onPointerCancel: () => held.current.delete(k), onLostPointerCapture: () => held.current.delete(k) })
  const pad = 'icon-btn !min-h-12 !min-w-12 border border-[#7d6450] bg-ink touch-none select-none'
  const jump = (p: Place) => Object.assign(pos.current, { x: p.x, y: p.y + 20, vx: 0, vy: 0 })
  return (
    <Dialog title="Ride the trail" hideTitle onClose={onClose} className="h-dvh w-screen bg-ink">
      <div className="flex flex-wrap items-center gap-x-4 border-b border-[#5d4636] bg-ink px-3">
        <h2 className="slab text-lg">Ride the trail</h2>
        <p className="hidden text-muted md:block">Arrow keys or WASD. Escape to leave.</p>
        <button className="icon-btn ml-auto" aria-label="Leave the ride" onClick={onClose}><X aria-hidden /></button>
      </div>
      <div ref={view} className="relative min-h-0 flex-1 overflow-hidden">
        <div ref={stage} className="absolute left-0 top-0 origin-top-left" style={{ width: MAP.w, height: MAP.h }}>
          <Pic name="map" eager className="absolute inset-0 h-full w-full" sizes="1200px" />
          <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} className="absolute inset-0 h-full w-full" role="img" aria-label="Territory map with your horse on it">
            {TRAILS.map((d) => <path key={d} d={d} fill="none" stroke="#7a2f18" strokeWidth={3.5} strokeDasharray="9 8" />)}
            {places.map((p) => <g key={p.id}><circle cx={p.x} cy={p.y} r={REACH} fill={at?.id === p.id ? 'rgb(217 151 59 / .4)' : 'none'} stroke="#33241B" strokeDasharray="3 5" /><text x={p.x} y={p.y + 40} textAnchor="middle" fontFamily="Roboto Slab Variable" fontWeight="700" fontSize="17" fill="#1C1512" stroke="#f1e4c8" strokeWidth="5" paintOrder="stroke">{p.name}</text></g>)}
            <g ref={dust} fill="#b98e5a">{Array.from({ length: 22 }, (_, i) => <circle key={i} r="0" opacity="0" />)}</g>
            <g ref={horse}>
              <ellipse cx="0" cy="3" rx="22" ry="9" fill="#1C1512" opacity=".25" /><path d="M-20 0Q-30-3-33 3" stroke="#1C1512" strokeWidth="4" fill="none" /><ellipse rx="20" ry="8" fill="#5a3320" /><path d="M14-4 30-3 34 0 30 3 14 4Z" fill="#6f4229" /><ellipse cx="-1" rx="8" ry="10" fill="#B5583A" /><circle cx="-1" r="7" fill="#D9973B" stroke="#33241B" strokeWidth="1.5" /><circle cx="-1" r="3.2" fill="#b87a2a" />
            </g>
          </svg>
        </div>
        <div role="status" className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3">
          {at && <div className="paper pointer-events-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-2"><p className="slab text-lg">Arrived at {at.name}</p><button className="btn btn-dark" onClick={() => travel(at.id)}>Open {at.section}</button></div>}
        </div>
      </div>
      <div className="flex items-center gap-4 border-t border-[#5d4636] bg-ink p-2">
        <div className="min-w-0 flex-1">
          <p className="mono text-muted">Instant travel</p>
          <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-6">{places.map((p) => <li key={p.id}><button className="min-h-11 w-full px-2 text-left text-[.9rem] leading-tight underline underline-offset-4 hover:bg-saddle" onClick={() => jump(p)}>{p.name}</button></li>)}</ul>
        </div>
        <div role="group" aria-label="Riding pad" className="grid shrink-0 grid-cols-3">
          <span /><button aria-label="Ride up" className={pad} {...hold('u')}><ArrowUp aria-hidden /></button><span />
          <button aria-label="Ride left" className={pad} {...hold('l')}><ArrowLeft aria-hidden /></button><button aria-label="Ride down" className={pad} {...hold('d')}><ArrowDown aria-hidden /></button><button aria-label="Ride right" className={pad} {...hold('r')}><ArrowRight aria-hidden /></button>
        </div>
      </div>
    </Dialog>
  )
}
