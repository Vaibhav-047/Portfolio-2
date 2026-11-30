import { useEffect, useRef } from 'react'
import { useSettings } from '../lib/state'

/** A ring that follows the real pointer. The native cursor and text caret always stay visible. */
export default function Cursor() {
  const { cursor } = useSettings()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !matchMedia('(pointer: fine)').matches) return
    let x = 0, y = 0, lx = 0, ly = 0, a = 0
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      x = e.clientX; y = e.clientY
      if (Math.hypot(x - lx, y - ly) > 5) { a = (Math.atan2(y - ly, x - lx) * 180) / Math.PI + 90; lx = x; ly = y }
      const t = e.target as Element
      el.style.opacity = t.closest?.('input, textarea, select, dialog') ? '0' : '1'
      el.style.transform = `translate3d(${x}px,${y}px,0)`
      el.dataset.ctx = t.closest?.('[data-cursor]')?.getAttribute('data-cursor') ?? (t.closest?.('#opening') ? 'ripple' : '')
      ;(el.querySelector('[data-needle]') as HTMLElement | null)?.style.setProperty('transform', `rotate(${a}deg)`)
    }
    const leave = () => (el.style.opacity = '0')
    addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => { removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave) }
  }, [cursor])
  if (cursor === 'native') return null
  return (
    <div ref={ref} aria-hidden className="group pointer-events-none fixed left-0 top-0 z-80 opacity-0 print:hidden">
      {cursor === 'minimal' ? <div className="-ml-3 -mt-3 h-6 w-6 rounded-full border-2 border-ochre" /> : (
        <svg viewBox="-24 -24 48 48" className="-ml-6 -mt-6 block h-12 w-12 overflow-visible">
          <circle r="19" fill="none" stroke="#1C1512" strokeWidth="4" opacity=".5" /><circle r="19" fill="none" stroke="#D9973B" strokeWidth="1.6" />
          <g data-needle><path d="M0-23 4-15H-4Z" fill="#F1E4C8" stroke="#1C1512" /></g>
          <g className="hidden group-data-[ctx=trail]:block" fill="#D9973B" stroke="#1C1512" strokeWidth=".6"><circle cx="-14" cy="26" r="2.5" /><circle cx="-5" cy="30" r="2.5" /><circle cx="5" cy="30" r="2.5" /><circle cx="14" cy="26" r="2.5" /></g>
          <g className="hidden group-data-[ctx=spark]:block" stroke="#f6b54e" strokeWidth="2.4"><path d="M20-20 27-27M25-12 33-15M12-25 15-33" /></g>
          <g className="hidden group-data-[ctx=ripple]:block" fill="none" stroke="#a9cbd8" strokeWidth="1.6"><path d="M-12 27q6-4 12 0t12 0M-8 33q4-3 8 0t8 0" /></g>
        </svg>
      )}
    </div>
  )
}
