import { useEffect, useRef } from 'react'
import { Section } from '../components/Section'
import { Out } from '../components/ui'
import { places } from '../data/places'
import { portfolio as p } from '../data/portfolio'
import { burst, gsap, ScrollTrigger, sway, u } from '../fx/core'
import { sfx } from '../lib/audio'
import { useStill } from '../lib/state'

function Snow() {
  const ref = useRef<SVGSVGElement>(null), still = useStill()
  const shake = () => {
    if (still || !ref.current || gsap.getProperty(ref.current, 'opacity') !== 1) return
    const r = ref.current.getBoundingClientRect()
    for (let i = 0; i < 5; i++) burst(r.left + r.width * (0.1 + i * 0.2), r.bottom - 6, 'snow', 4)
    gsap.timeline().to(ref.current, { opacity: 0, y: 10, duration: 0.35, ease: 'power2.in' }).to(ref.current, { opacity: 1, y: 0, duration: 4, delay: 5, ease: 'sine.out' })
  }
  return <><span aria-hidden className="absolute inset-0" onPointerEnter={shake} /><svg ref={ref} aria-hidden viewBox="0 0 400 24" preserveAspectRatio="none" className="pointer-events-none absolute -top-3 left-0 z-2 h-5 w-full"><path d="M0 24C10 6 30 10 52 8 90 2 120 12 160 7 200 2 240 12 280 6 320 2 350 10 378 8 392 8 398 16 400 24Z" fill="#eef3f8" /></svg></>
}
export default function Temple() {
  const e = p.education, still = useStill(), root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (still) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-lantern]').forEach((l, i) => ScrollTrigger.create({ trigger: root.current, start: `top ${78 - i * 9}%`, onEnter: () => { if (l.dataset.on) return; l.dataset.on = '1'; gsap.to(l.querySelector('[data-flame]'), { opacity: 1, duration: 0.9, ease: 'settle' }); if (i < 3) gsap.to(`[data-lit="${i}"]`, { opacity: 1, duration: 1.4 }); sfx('bell') } }))
    }, root.current!)
    // Lanterns, their flames and the light they cast all answer to the one wind.
    const hang = sway(root.current!, '[data-lantern]', (el, a, i) => {
      el.querySelector<SVGElement>('[data-flame]')!.style.transform = `translateX(${(a * 0.35).toFixed(2)}px) scale(${(1 + u.gust * 0.05 * Math.sin(performance.now() / 70 + i)).toFixed(3)})`
      const lit = root.current?.querySelector<HTMLElement>(`[data-lit="${i}"]`)
      if (lit) lit.style.transform = `translateX(${(a * 3).toFixed(1)}px)`
    })
    return () => { hang.stop(); ctx.revert() }
  }, [still])
  return (
    <Section place={places[4]}>
      <div ref={root} data-cursor="lantern">
        <ul aria-hidden className="mb-8 flex justify-around border-t-8 border-[#1c120c]">
          {[0, 1, 2, 3, 4].map((i) => (
            <li key={i} data-lantern className={`origin-top ${i > 2 ? 'max-sm:hidden' : ''}`}>
              <svg viewBox="0 0 60 110" className="h-28 w-16 overflow-visible"><path d="M30 0V18" stroke="#1c120c" strokeWidth={3} /><rect x="18" y="16" width="24" height="8" fill="#1c120c" /><ellipse cx="30" cy="56" rx="24" ry="33" fill="#5a4636" /><g data-flame style={{ transformOrigin: '30px 56px' }} opacity={still ? 1 : 0}><ellipse cx="30" cy="56" rx="60" ry="64" fill="url(#lg)" /><ellipse cx="30" cy="56" rx="24" ry="33" fill="#ffcf83" /></g>{[36, 48, 60, 72].map((y) => <path key={y} d={`M8 ${y}Q30 ${y + 5} 52 ${y}`} stroke="#7a4a22" strokeWidth={1.5} fill="none" />)}<rect x="20" y="88" width="20" height="7" fill="#1c120c" /><defs><radialGradient id="lg"><stop stopColor="#ffb24d" stopOpacity=".7" /><stop offset="1" stopColor="#ffb24d" stopOpacity="0" /></radialGradient></defs></svg>
            </li>
          ))}
        </ul>
        <div className="mx-auto max-w-4xl">
          <div className="paper relative p-7 sm:p-12">
            <Snow />
            {[0, 1, 2].map((i) => <div key={i} data-lit={i} data-sway aria-hidden className="pointer-events-none absolute inset-0" style={{ opacity: still ? 1 : 0, background: `radial-gradient(40% 50% at ${15 + i * 35}% 0%, rgb(255 190 90 / .13), transparent)` }} />)}
            <div className="relative">
              <p className="data">Studying now</p>
              <h3 className="display mt-2 text-4xl">{e.degree}</h3>
              <p className="head mt-3 text-xl">{e.school}</p>
              <hr className="gold-rule my-5 max-w-72" />
              <p className="data">{e.years}, expected graduation 2030</p>
              <p className="mt-5">{e.work.text}, {e.work.date}.</p>
              <Out href={e.work.url}>Verify on GitHub</Out>
            </div>
          </div>
        </div>
      </div>
    </Section>
  )
}
