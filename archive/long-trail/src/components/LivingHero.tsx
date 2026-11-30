import { useEffect, useRef, useState } from 'react'
import { CHIMNEYS, RIVER, TRESTLE } from '../data/heroGeometry'
import { lowQuality, useReduced, useSettings, useTime } from '../lib/state'
import type { Time } from '../lib/time'

const GLINT: Record<Time, string> = { dawn: '255,236,214', golden: '255,226,160', night: '205,225,240' }
const rnd = (a: number, b: number) => a + Math.random() * (b - a)

/** One canvas for everything that lives on the painting, in its 1600×900 space. Capped near 30fps. */
function startCanvas(cv: HTMLCanvasElement, time: Time, low: boolean, still: boolean) {
  const c = cv.getContext('2d')
  if (!c) return () => {}
  const k = low ? 0.5 : 1
  cv.width = 1600 * k; cv.height = 900 * k
  c.scale(k, k)
  const river = new Path2D(RIVER), n = low ? 0.5 : 1, night = time === 'night'
  const make = <X,>(count: number, f: () => X) => Array.from({ length: Math.round(count * n) }, f)
  const glints = make(130, () => ({ x: rnd(740, 1280), y: 490 + Math.random() ** 0.8 * 405, p: rnd(0, 6.3), s: rnd(0.7, 1.8) }))
  const dust = make(night ? 0 : 46, () => ({ x: rnd(300, 1600), y: rnd(430, 880), p: rnd(0, 6.3), v: rnd(6, 18), r: rnd(0.8, 2.2) }))
  const birds = make(night ? 0 : 6, () => ({ x: rnd(500, 1100), y: rnd(150, 280), p: rnd(0, 6.3), v: rnd(14, 22), s: rnd(5, 9) }))
  const stars = make(night ? 120 : 0, () => ({ x: rnd(0, 1600), y: rnd(0, 290), p: rnd(0, 6.3), r: rnd(0.7, 1.7) }))
  const flies = make(night ? 30 : 0, () => ({ x: rnd(420, 1500), y: rnd(600, 870), p: rnd(0, 6.3) }))
  const draw = (t: number) => {
    c.clearRect(0, 0, 1600, 900)
    c.save(); c.clip(river); c.lineCap = 'round'
    for (const g of glints) {
      const depth = (g.y - 480) / 420, a = Math.sin(t * g.s + g.p)
      if (a < 0) continue
      const w = 8 + depth * 46, x = g.x + Math.sin(t * 0.3 + g.p) * 12
      c.strokeStyle = `rgba(${GLINT[time]},${a * 0.5})`; c.lineWidth = 1 + depth * 2.6
      c.beginPath(); c.moveTo(x - w / 2, g.y); c.lineTo(x + w / 2, g.y); c.stroke()
    }
    c.restore()
    for (const [x, y] of CHIMNEYS) for (let i = 0; i < 7; i++) {
      const q = (t * 0.09 + i / 7) % 1
      c.fillStyle = `rgba(${night ? '150,165,180' : '245,235,215'},${(1 - q) * 0.3})`
      c.beginPath(); c.arc(x + q * 46 + Math.sin(t + i) * 3, y - q * 88, 3 + q * 13, 0, 7); c.fill()
    }
    for (const d of dust) {
      c.fillStyle = `rgba(255,232,190,${0.25 + Math.sin(t + d.p) * 0.2})`
      c.beginPath(); c.arc(300 + ((d.x + t * d.v) % 1300), d.y + Math.sin(t * 0.6 + d.p) * 12, d.r, 0, 7); c.fill()
    }
    c.strokeStyle = 'rgba(40,28,22,.75)'; c.lineWidth = 2
    for (const b of birds) {
      const x = (b.x + t * b.v) % 1700, y = b.y + Math.sin(t * 0.4 + b.p) * 10, f = Math.sin(t * 5 + b.p) * b.s * 0.6
      c.beginPath(); c.moveTo(x - b.s, y - f); c.quadraticCurveTo(x - b.s * 0.3, y - 2, x, y); c.quadraticCurveTo(x + b.s * 0.3, y - 2, x + b.s, y - f); c.stroke()
    }
    for (const s of stars) { c.fillStyle = `rgba(241,228,200,${0.45 + Math.sin(t * 1.4 + s.p) * 0.4})`; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill() }
    for (const f of flies) {
      const a = Math.max(0, Math.sin(t * 1.1 + f.p)), x = f.x + Math.sin(t * 0.35 + f.p * 2) * 40, y = f.y + Math.cos(t * 0.5 + f.p) * 22
      c.fillStyle = `rgba(246,200,90,${a * 0.22})`; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill()
      c.fillStyle = `rgba(255,232,150,${a})`; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill()
    }
  }
  draw(1.2)
  if (still) return () => {}
  let raf = 0, prev = 0, t = 1.2
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop)
    if (now - prev < 32) return
    t += Math.min(0.1, (now - prev) / 1000); prev = now
    draw(t)
  }
  raf = requestAnimationFrame(loop)
  return () => cancelAnimationFrame(raf)
}

export default function LivingHero() {
  const time = useTime(), motionOff = useReduced(), s = useSettings(), low = lowQuality(s.quality)
  const root = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), near = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  // Paintings stay mounted once used, so switching back crossfades instantly.
  const [seen, setSeen] = useState<Time[]>([time])
  if (!seen.includes(time)) setSeen([...seen, time])
  const still = motionOff || s.pauseBackground
  useEffect(() => {
    let on = true
    const f = () => setVisible(on && !document.hidden)
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; f() })
    io.observe(root.current!)
    document.addEventListener('visibilitychange', f)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', f) }
  }, [])
  useEffect(() => startCanvas(cv.current!, time, low, still || !visible), [time, low, still, visible])
  useEffect(() => {
    if (still || low || !matchMedia('(pointer: fine)').matches) return
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0
    const step = () => {
      x += (tx - x) * 0.12; y += (ty - y) * 0.12
      if (near.current) near.current.style.transform = `translate3d(${x}px,${y}px,0)`
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(step) : 0
    }
    const move = (e: PointerEvent) => { tx = (0.5 - e.clientX / innerWidth) * 24; ty = (0.5 - e.clientY / innerHeight) * 24; if (!raf) raf = requestAnimationFrame(step) }
    const el = root.current!
    el.parentElement!.addEventListener('pointermove', move)
    return () => { cancelAnimationFrame(raf); el.parentElement?.removeEventListener('pointermove', move) }
  }, [still, low])
  return (
    <div ref={root} data-land aria-hidden className={`absolute inset-0 overflow-hidden ${still || !visible ? 'paused' : ''}`}>
      <div ref={near} className="land-frame">
        <div className="land">
          {seen.map((t) => (
            <img key={t} src={`/art/hero-${t}-1600.webp`} srcSet={`/art/hero-${t}-800.webp 800w, /art/hero-${t}-1600.webp 1600w`} sizes="max(100vw, 178vh)" alt="" fetchPriority={t === seen[0] ? 'high' : 'auto'} className="transition-opacity duration-1500" style={{ opacity: t === time ? 1 : 0 }} draggable={false} />
          ))}
          <div data-atmos>
            {!low && [['14%', '38%', 0], ['26%', '30%', -60], ['7%', '26%', -110]].map(([top, w, d]) => (
              <div key={d} className="cloud absolute w-full" style={{ top: top as string, animationDelay: `${d}s`, opacity: time === 'night' ? 0.16 : 0.45 }}>
                <svg viewBox="0 0 400 60" style={{ width: w as string }}><g fill={time === 'night' ? '#6C8CA3' : '#F1E4C8'}><ellipse cx="200" cy="38" rx="190" ry="9" opacity=".5" /><ellipse cx="150" cy="30" rx="95" ry="12" opacity=".5" /><ellipse cx="255" cy="26" rx="80" ry="10" opacity=".55" /><ellipse cx="210" cy="20" rx="46" ry="9" opacity=".5" /></g></svg>
              </div>
            ))}
            <svg viewBox="0 0 1600 900" className="absolute inset-0 h-full w-full">
              <defs>
                <linearGradient id="trainfade"><stop offset="0" stopColor="#000" /><stop offset=".1" stopColor="#fff" /><stop offset=".9" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient>
                <mask id="trainmask" maskUnits="userSpaceOnUse" x={TRESTLE.x1} y="330" width={TRESTLE.x2 - TRESTLE.x1} height="90"><rect x={TRESTLE.x1} y="330" width={TRESTLE.x2 - TRESTLE.x1} height="90" fill="url(#trainfade)" /></mask>
              </defs>
              <g mask="url(#trainmask)">
                <g className="train" fill={time === 'night' ? '#0b1016' : '#2a1b14'}>
                  <path d="M226 404h30v-6h5v-6h5v6h8l5 6v9h-53zM222 396h14v17h-14z" />
                  {[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={184 - i * 38} y="399" width="34" height="14" /><rect x={188 - i * 38} y="402" width="26" height="5" fill="#f0b85a" opacity={time === 'night' ? 1 : 0.55} /></g>)}
                  {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={258 - i * 18} cy={386 - i * 7} rx={7 + i * 3} ry={5 + i * 2} fill="#efe6d2" opacity={0.5 - i * 0.1} />)}
                  {[6, 40, 78, 116, 154, 192, 228, 244, 262, 272].map((x) => <circle key={x} cx={x + 26} cy="414" r="4" />)}
                </g>
              </g>
            </svg>
            <canvas ref={cv} className="absolute inset-0 h-full w-full" />
          </div>
        </div>
      </div>
    </div>
  )
}
