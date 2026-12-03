import { Minus, Plus, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { places, ROPES } from '../data/places'
import { gsap, travel } from '../fx/core'
import { sfx } from '../lib/audio'
import { healed, setUi, useStill, useUi, visited } from '../lib/state'
import { useStore } from '../lib/store'
import { BrushTitle } from './Brush'
import { Pic } from './ui'

const ZOOMS = [1, 1.5, 2, 2.6]
const CRACKS = ['M0 270 192 297 320 261 528 324 656 279 880 333', 'M1600 648 1408 621 1280 666 1056 630 928 684 752 648', 'M992 0 960 90 1056 162 976 243 1072 324', 'M480 900 528 810 448 738 560 666']
const SPLAT = ['M50 8C66 6 70 22 84 26 98 34 88 48 92 60 90 78 74 78 66 90 52 98 44 86 30 88 14 84 18 68 8 56 4 40 18 36 24 22 32 8 40 12 50 8Z', 'M48 4C60 10 76 10 82 24 86 38 98 46 92 62 82 72 78 88 62 90 48 88 38 98 26 88 20 74 4 68 8 52 14 40 10 24 26 18 34 14 38 0 48 4Z']

export default function ProvinceMap() {
  const [sel, setSel] = useState(places[0].id)
  const [z, setZ] = useState(0)
  const done = useStore(visited), was = useStore(healed)
  const { section } = useUi(), still = useStill()
  const root = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null)
  const place = places.find((p) => p.id === sel)!
  const full = done.length === places.length
  // unroll: rollers spin apart, paper curls flat, then ink, ropes and names in order
  useEffect(() => {
    if (still) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true })
      tl.fromTo('[data-paper]', { clipPath: 'inset(0 49% 0 49%)' }, { clipPath: 'inset(0 0% 0 0%)', duration: 1.1, ease: 'settle', clearProps: 'clipPath' }, 0)
        .fromTo('[data-roll="l"]', { x: () => (root.current?.clientWidth ?? 0) / 2 - 16 }, { x: 0, duration: 1.1, ease: 'settle' }, 0)
        .fromTo('[data-roll="r"]', { x: () => -(root.current?.clientWidth ?? 0) / 2 + 16 }, { x: 0, duration: 1.1, ease: 'settle' }, 0)
        .fromTo('[data-roll] i', { backgroundPositionX: '0px' }, { backgroundPositionX: '140px', duration: 1.1, ease: 'settle' }, 0)
        .fromTo('[data-ink]', { '--p': 0 }, { '--p': 1, duration: 1.2, ease: 'sine.inOut', onComplete: () => root.current?.querySelector('[data-ink]')?.classList.remove('masked') }, 0.5)
        .fromTo('[data-rope]', { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.5, stagger: 0.09, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, 1.3)
        .fromTo('[data-pin]', { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.4, stagger: 0.09, ease: 'settle', clearProps: 'all' }, 1.4)
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { tl.play(); sfx('paper'); io.disconnect() } }, { threshold: 0.25 })
      io.observe(root.current!)
      return () => io.disconnect()
    }, root.current!)
    return () => ctx.revert()
  }, [still])
  // all six explored: the gold cracks heal at once, rays rise, once
  useEffect(() => {
    if (!full || was || section !== 'territory') return
    const ctx = gsap.context(() => { gsap.timeline({ onComplete: () => healed.set(true) }).fromTo('[data-crack]', { drawSVG: '50% 50%' }, { drawSVG: '0% 100%', duration: 1.4, ease: 'power2.inOut' }).fromTo('[data-raylight]', { opacity: 0 }, { opacity: 0.8, duration: 0.8 }, 0.9).to('[data-raylight]', { opacity: 0, duration: 1.6 }, 2.2) }, root.current!)
    return () => ctx.kill()
  }, [full, was, section])
  useEffect(() => {
    const b = box.current!
    b.scrollTo({ left: (place.x / 100) * b.scrollWidth - b.clientWidth / 2, top: (place.y / 100) * b.scrollHeight - b.clientHeight / 2 })
    if (!still) gsap.to('#splat', { morphSVG: SPLAT[place.no % 2], duration: 0.5, ease: 'settle' })
  }, [z, place, still])
  const tilt = (e: React.PointerEvent) => {
    const el = e.currentTarget as HTMLElement, r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    el.style.setProperty('--mx', `${x * 100}%`); el.style.setProperty('--my', `${y * 100}%`)
    if (!still && e.pointerType === 'mouse' && z === 0) gsap.to(el, { rotationY: (x - 0.5) * 5, rotationX: (0.5 - y) * 4, transformPerspective: 1200, duration: 0.5 })
  }
  const flat = (e: React.PointerEvent) => gsap.to(e.currentTarget, { rotationX: 0, rotationY: 0, duration: 0.6 })
  // Mist hides nothing: it only thins around the pointer, and clears for good over visited places.
  const holes = [`radial-gradient(circle at var(--mx,-50%) var(--my,-50%), transparent 70px, #000 190px)`, ...places.filter((p) => done.includes(p.id)).map((p) => `radial-gradient(circle at ${p.x}% ${p.y}%, transparent 50px, #000 150px)`)].join(',')
  return (
    <section id="territory" data-section="territory" data-cursor="hook" aria-labelledby="territory-title" className="relative px-4 pb-24 pt-24 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="swash"><p className="data text-mist">Kagehara, from the valley to the castle <span aria-hidden lang="ja" className="kanji ml-2">影原</span></p><h2 id="territory-title" tabIndex={-1} className="display text-[clamp(2rem,6vw,4rem)]"><BrushTitle text="Choose a place" /></h2></div>
          <p className="head bg-night px-4 py-2 text-lg text-gold">Explored {done.length}/6</p>
        </div>
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.75fr_1fr]">
          <div ref={root} className="self-start">
            <div className="relative" onPointerMove={tilt} onPointerLeave={flat}>
              {(['l', 'r'] as const).map((s) => <div key={s} data-roll={s} aria-hidden className={`absolute -inset-y-2 z-5 w-4 ${s === 'l' ? '-left-2' : '-right-2'}`}><i className="block h-full w-full" style={{ background: 'linear-gradient(90deg,#1c120c,#6b4a30 35%,#2a1a10) 0 0 / 70px 100%' }} /></div>)}
              <div data-paper className="bg-[#e6dcc6] p-2">
                <div ref={box} tabIndex={z ? 0 : -1} role="region" aria-label="Province map" data-lenis-prevent={z ? true : undefined} className="relative aspect-video" style={{ overflow: z ? 'auto' : 'hidden' }}>
                  <div className="relative aspect-video" style={{ width: `${ZOOMS[z] * 100}%` }}>
                    <div data-ink className={`bt !m-0 !block !p-0 absolute inset-0 ${still ? '' : 'masked'}`}><Pic name="map" className="h-full w-full" sizes="(min-width:1024px) 62vw, 100vw" /></div>
                    <svg aria-hidden viewBox="0 0 1600 900" className="absolute inset-0 h-full w-full">
                      {ROPES.map(([a, b], i) => { const p = places[a], q = places[b]; return <path key={i} data-rope d={`M${p.x * 16} ${p.y * 9}Q${(p.x + q.x) * 8} ${(p.y + q.y) * 4.5 + 46} ${q.x * 16} ${q.y * 9}`} fill="none" stroke="#8e2a1a" strokeWidth={4} /> })}
                      {CRACKS.map((d) => <path key={d} data-crack d={d} fill="none" stroke={was || full ? '#b8903a' : '#6f6248'} strokeOpacity={was || full ? 1 : 0.45} strokeWidth={was || full ? 6 : 3} />)}
                    </svg>
                    <div aria-hidden className="pointer-events-none absolute inset-0 bg-cover opacity-40" style={{ backgroundImage: 'url(/art/mist-800.webp)', maskImage: holes, WebkitMaskImage: holes, maskComposite: 'intersect', WebkitMaskComposite: 'source-in' }} />
                    <div data-raylight aria-hidden className="pointer-events-none absolute inset-0 opacity-0" style={{ background: 'repeating-conic-gradient(from 200deg at 65% 110%, rgb(255 232 170 / .55) 0 5deg, transparent 5deg 13deg)' }} />
                    <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2" style={{ left: `${place.x}%`, top: `${place.y}%` }}><path id="splat" d={SPLAT[0]} fill="#0B1020" opacity=".82" /></svg>
                    {places.map((p) => (
                      <div key={p.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
                        <button data-pin aria-pressed={p.id === sel} aria-label={`${p.no} ${p.name}, ${p.section}${done.includes(p.id) ? ', explored' : ''}`} onClick={() => { setSel(p.id); sfx('paper') }} className="relative grid min-h-11 min-w-11 place-items-center">
                          <span className={`grid h-8 w-8 rotate-45 place-items-center border-2 ${p.id === sel ? 'border-night bg-gold' : done.includes(p.id) ? 'border-[#8a6a22] bg-paper' : 'border-night bg-paper'}`}><span className="data -rotate-45 text-night">{p.no}</span></span>
                          <span className={`head absolute top-full whitespace-nowrap bg-night px-1.5 text-[.8rem] text-paper ${p.id === sel ? '' : 'max-sm:hidden'}`}>{p.name}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="lacquer mt-5 flex flex-wrap items-center gap-2 p-3">
              <button className="icon-btn border border-[#52648c] bg-night" aria-label="Zoom in" disabled={z === ZOOMS.length - 1} onClick={() => setZ(z + 1)}><Plus aria-hidden /></button>
              <button className="icon-btn border border-[#52648c] bg-night" aria-label="Zoom out" disabled={z === 0} onClick={() => setZ(z - 1)}><Minus aria-hidden /></button>
              <button className="icon-btn border border-[#52648c] bg-night" aria-label="Reset zoom" onClick={() => setZ(0)}><RotateCcw aria-hidden size={18} /></button>
              <button className="btn btn-gold ml-auto" onClick={() => setUi({ dialog: 'run' })}>Rooftop run</button>
            </div>
          </div>
          <div className="paper self-start p-6 sm:p-8">
            <div aria-live="polite">
              <p className="data">Place {place.no}, {place.section.toLowerCase()}</p>
              <h3 className="display mt-1 text-3xl">{place.name}</h3>
              <p className="mt-2">{place.text}</p>
            </div>
            <button className="btn btn-dark mt-4 w-full" onClick={() => travel(place.id)}>Travel to {place.name}</button>
            <hr className="gold-rule my-4" />
            <ol>
              {places.map((p) => <li key={p.id} className="border-b border-night/25"><button onClick={() => travel(p.id)} className="grid min-h-11 w-full grid-cols-[2rem_1fr_auto] items-center text-left hover:bg-night/10"><span className="data">{p.no}</span><span><span className="head">{p.name}</span> <span className="text-[.9rem]">{p.section}</span></span>{done.includes(p.id) && <span className="data">Explored</span>}</button></li>)}
            </ol>
            {was && <p className="mt-4 head">Every crack has healed. You have walked all of Kagehara.</p>}
          </div>
        </div>
      </div>
    </section>
  )
}
