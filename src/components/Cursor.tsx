import { useEffect, useRef } from 'react'
import { burst, gsap } from '../fx/core'
import { useSettings, useStill } from '../lib/state'

/** A steel point with an ink tail. The system pointer and the text caret always stay visible. */
export default function Cursor() {
  const { cursor } = useSettings(), still = useStill()
  const ref = useRef<HTMLDivElement>(null), tail = useRef<SVGPolylineElement>(null), arc = useRef<SVGPathElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !matchMedia('(pointer: fine)').matches) return
    const pts: number[][] = []
    let x = -99, y = -99, a = 0, lx = 0, ly = 0
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      x = e.clientX; y = e.clientY
      if (Math.hypot(x - lx, y - ly) > 6) { a = (Math.atan2(y - ly, x - lx) * 180) / Math.PI; lx = x; ly = y }
      const t = e.target as Element
      el.style.opacity = t.closest?.('input, textarea, select, dialog') ? '0' : '1'
      el.dataset.ctx = t.closest?.('[data-cursor]')?.getAttribute('data-cursor') ?? ''
    }
    const leave = () => (el.style.opacity = '0')
    // press: a short slash and sparks, over panels as well as paintings
    const down = (e: PointerEvent) => {
      if (still || !(e.target as Element).closest?.('a, button')) return
      burst(e.clientX, e.clientY, 'spark', 6)
      gsap.set(arc.current, { attr: { transform: `translate(${e.clientX} ${e.clientY}) rotate(${-25 + Math.random() * 20})` }, opacity: 1 })
      gsap.fromTo(arc.current, { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: 0.11, ease: 'strike' })
      gsap.to(arc.current, { drawSVG: '100% 100%', opacity: 0, duration: 0.3, delay: 0.15 })
    }
    const step = () => {
      el.style.transform = `translate3d(${x}px,${y}px,0) rotate(${a}deg)`
      if (cursor !== 'blade' || still) return
      pts.unshift([x, y])
      if (pts.length > 14) pts.pop()
      const moved = pts.length > 2 && Math.hypot(pts[0][0] - pts.at(-1)![0], pts[0][1] - pts.at(-1)![1]) > 3
      tail.current?.setAttribute('points', moved && el.style.opacity === '1' ? pts.map((p) => p.join()).join(' ') : '')
    }
    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerdown', down, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    gsap.ticker.add(step)
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerdown', down); document.documentElement.removeEventListener('pointerleave', leave); gsap.ticker.remove(step) }
  }, [cursor, still])
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-80 overflow-hidden print:hidden">
      <svg className="absolute inset-0 h-full w-full"><polyline ref={tail} fill="none" stroke="#A9B8C4" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><path ref={arc} d="M-70 18Q0-26 70-18" fill="none" stroke="#fff3cf" strokeWidth="3" opacity="0" /></svg>
      {cursor !== 'native' && (
        <div ref={ref} className="group absolute left-0 top-0 opacity-0">
          {cursor === 'minimal' ? <div className="-ml-2.5 -mt-2.5 h-5 w-5 border-2 border-gold" style={{ rotate: '45deg' }} /> : (
            <svg viewBox="-24 -24 48 48" className="-ml-6 -mt-6 block h-12 w-12 overflow-visible">
              <path className="group-data-[ctx=hook]:hidden group-data-[ctx=brush]:hidden" d="M22 0-4-5-10 0-4 5Z" fill="#DCE8F5" stroke="#0B1020" strokeWidth="1.5" />
              <path className="hidden group-data-[ctx=hook]:block" d="M-16 0H6M6 0C18 0 20-12 10-14M6 0C18 0 20 12 10 14" fill="none" stroke="#D8B15A" strokeWidth="3.5" strokeLinecap="round" />
              <path className="hidden group-data-[ctx=brush]:block" d="M20 0 6-5-22-3V3L6 5Z" fill="#2a1c14" stroke="#D8B15A" strokeWidth="1.2" />
              <circle className="hidden group-data-[ctx=ember]:block" cx="-12" r="5" fill="#ff9d4d" />
              <circle className="hidden group-data-[ctx=lantern]:block" r="22" fill="rgb(255 190 90 / .28)" />
            </svg>
          )}
        </div>
      )}
    </div>
  )
}
