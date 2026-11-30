import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { places } from '../data/places'
import { portfolio } from '../data/portfolio'
import { lowQuality, useReduced, useSettings, useUi } from '../lib/state'
import { Pic } from './ui'

gsap.registerPlugin(ScrollTrigger)

/** The fixed paintings. Each wipes over the last while its section rises from 88% to 18% of the viewport. */
export default function Scenes() {
  const root = useRef<HTMLDivElement>(null)
  const motionOff = useReduced(), { quality } = useSettings(), { project, picked, section } = useUi()
  const low = lowQuality(quality)
  const [near, setNear] = useState(-1)
  const bounty = picked ? portfolio.projects[project].scene : 'town'
  const [seen, setSeen] = useState(['town'])
  if (!seen.includes(bounty)) setSeen([...seen, bounty])
  useLayoutEffect(() => {
    const mm = gsap.matchMedia(root)
    mm.add({ wide: '(min-width: 768px)', narrow: '(max-width: 767px)' }, (c) => {
      const full = c.conditions!.wide && !motionOff && !low
      places.forEach((p, i) => {
        gsap.fromTo(`[data-scene="${i}"]`, { autoAlpha: 0, ...(full && { scale: 1.055, clipPath: 'inset(45% 0% 0% 0%)' }) }, {
          autoAlpha: 1, ...(full && { scale: 1, clipPath: 'inset(0% 0% 0% 0%)' }), ease: 'none',
          scrollTrigger: { trigger: document.getElementById(p.id), start: 'top 88%', end: 'top 18%', scrub: true, onToggle: (s) => s.isActive && setNear((n) => Math.max(n, i)) },
        })
      })
    })
    // Sections change height when ledgers open or projects change.
    let t = 0
    const ro = new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(() => ScrollTrigger.refresh(), 150) })
    ro.observe(document.querySelector('main')!)
    return () => { clearTimeout(t); ro.disconnect(); mm.revert() }
  }, [motionOff, low])
  const here = places.findIndex((p) => p.id === section)
  // Load a painting one section ahead of when it is needed.
  useEffect(() => { const i = section === 'territory' ? 0 : here + 1; if (section !== 'opening') setNear((n) => Math.max(n, i)) }, [section, here])
  return (
    <div ref={root} aria-hidden className="fixed inset-0 overflow-hidden bg-saddle" style={{ backgroundImage: 'url(/art/grain.webp)' }}>
      {places.map((p, i) => (
        <div key={p.id} data-scene={i} className="invisible absolute inset-0 opacity-0">
          {i <= near && (p.id === 'bounties'
            ? seen.map((s) => <Pic key={s} eager name={s} className="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000" sizes="100vw" />).map((el, k) => <div key={seen[k]} className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: seen[k] === bounty ? 1 : 0 }}>{el}</div>)
            : <Pic eager name={p.art} className="absolute inset-0 h-full w-full object-cover" />)}
          <div className="absolute inset-0 bg-linear-to-b from-ink/45 via-ink/25 to-ink/50" />
        </div>
      ))}
    </div>
  )
}
