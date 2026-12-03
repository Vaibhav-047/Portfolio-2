import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import Cursor from './components/Cursor'
import Hero from './components/Hero'
import Nav from './components/Nav'
import ProvinceMap from './components/ProvinceMap'
import Stage from './components/Stage'
import { places } from './data/places'
import { portfolio } from './data/portfolio'
import { burst, gsap, lenis, scrollToEl, ScrollTrigger, shockwave, skipTravel, slash, startLoop, u } from './fx/core'
import { syncAudio } from './lib/audio'
import { markVisited, setUi, ui, useSettings, useStill, useTime, useUi } from './lib/state'
import Archive from './sections/Archive'
import Battlement from './sections/Battlement'
import Dojo from './sections/Dojo'
import Forge from './sections/Forge'
import Temple from './sections/Temple'
import Tower from './sections/Tower'

const Duel = lazy(() => import('./modes/Duel'))
const Ridges = lazy(() => import('./ridges/Ridges'))
const Bridge = lazy(() => import('./bridge/Bridge'))
const RooftopRun = lazy(() => import('./modes/RooftopRun'))
const GuidedTour = lazy(() => import('./components/GuidedTour'))
const Settings = lazy(() => import('./components/Settings'))
const Archivist = lazy(() => import('./components/Archivist'))

function Travel() {
  const { travel: to } = useUi()
  return (
    <div role="status">
      {to && (
        <div id="travel" className="fixed inset-0 z-72 cursor-pointer" onClick={skipTravel}>
          <span className="sr-only">Traveling to {to.name}</span>
          <svg id="rope" aria-hidden viewBox={`0 0 ${innerWidth} ${innerHeight}`} className="absolute inset-0 h-full w-full"><path fill="none" stroke="#c9a468" strokeWidth={4} strokeLinejoin="round" style={{ filter: 'drop-shadow(0 2px 2px #000)' }} /><circle r={7} fill="#D8B15A" /></svg>
          <div aria-hidden className="absolute inset-0 grid place-items-center"><span id="travel-title" className="display swash px-3 text-[clamp(2.2rem,8vw,6rem)]"><span className="bt masked" style={{ ['--p' as string]: 'inherit' }}>{to.name}</span></span></div>
        </div>
      )}
    </div>
  )
}

export default function World() {
  const ui_ = useUi(), s = useSettings(), time = useTime(), still = useStill()
  // True once the engine is ready or has declined, so the intro knows which version to play.
  const [ready, setReady] = useState(false)
  const onEngine = useCallback(() => setReady(true), [])
  useEffect(() => { const t = setTimeout(() => setReady(true), 2500); return () => clearTimeout(t) }, [])
  useEffect(() => startLoop(), [still])
  useEffect(() => {
    document.title = `The Quiet Blade: A Developer's Path | ${portfolio.name.full}`
    // Deep link: /#forge opens at the Forge.
    const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1))
    const jump = el ? setTimeout(() => scrollToEl(el, true), 250) : 0
    let dwell = 0
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue
        const sec = (e.target as HTMLElement).dataset.section!
        setUi({ section: sec })
        // A place counts as explored once the visitor stays, not when scrolling past.
        clearTimeout(dwell)
        if (places.some((p) => p.id === sec)) dwell = window.setTimeout(() => markVisited(sec), 1200)
      }
    }, { rootMargin: '-45% 0px -50% 0px' })
    document.querySelectorAll('[data-section]').forEach((x) => io.observe(x))
    // Sections change height when scrolls open or fonts land.
    let t = 0
    const ro = new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(() => { ScrollTrigger.sort(); ScrollTrigger.refresh() }, 200) })
    ro.observe(document.querySelector('main')!)
    return () => {
      io.disconnect(); ro.disconnect(); clearTimeout(dwell); clearTimeout(t); clearTimeout(jump)
      document.documentElement.classList.remove('mono')
      setUi({ dialog: null, tour: false, travel: null, sound: false, beacon: false, project: -1 })
      syncAudio({ on: false, time: 'night', section: 'opening', duel: false, music: 0, ambience: 0, effects: 0 })
    }
  }, [])
  useEffect(() => syncAudio({ on: ui_.sound, time, section: ui_.section, duel: ui_.dialog === 'duel', music: s.music, ambience: s.ambience, effects: s.effectsVol }), [ui_.sound, ui_.section, ui_.dialog, time, s.music, s.ambience, s.effectsVol])
  // One scroller: native dialogs lock the page, so Lenis rests too.
  useEffect(() => { ui_.dialog ? lenis?.stop() : lenis?.start() }, [ui_.dialog])
  useEffect(() => {
    // magnetic buttons
    const move = (e: PointerEvent) => {
      if (still || e.pointerType !== 'mouse') return
      const b = (e.target as Element).closest?.<HTMLElement>('.btn')
      if (!b) return
      const r = b.getBoundingClientRect()
      gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.16, y: (e.clientY - r.top - r.height / 2) * 0.22, duration: 0.3, overwrite: 'auto' })
    }
    const out = (e: PointerEvent) => { const b = (e.target as Element).closest?.<HTMLElement>('.btn'); if (b && !b.contains(e.relatedTarget as Node)) gsap.to(b, { x: 0, y: 0, duration: 0.5, ease: 'settle', overwrite: 'auto' }) }
    // drag across the scenery to cut it; text, panels and controls are left alone
    let from: PointerEvent | null = null
    const draw = (e: PointerEvent) => { from = !still && e.pointerType === 'mouse' && e.button === 0 && !ui.get().dialog && !ui.get().grove && !(e.target as Element).closest?.('a,button,input,select,textarea,dialog,header.fixed,.paper,.lacquer,h1,h2,h3,p,li,dl,label,[role=region]') ? e : null; if (from) e.preventDefault() }
    const strike = (e: PointerEvent) => { if (from && Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) > 90) slash(from.clientX, from.clientY, e.clientX, e.clientY); from = null }
    const noSelect = (e: Event) => { if (from) e.preventDefault() }
    addEventListener('pointerdown', draw); addEventListener('pointerup', strike); document.addEventListener('selectstart', noSelect)
    // type "deflect" for a blade clash
    let typed = ''
    const key = (e: KeyboardEvent) => {
      wake()
      if ((e.target as Element).closest?.('input, textarea, select') || e.key.length !== 1) return
      typed = (typed + e.key.toLowerCase()).slice(-7)
      if (typed === 'deflect') { typed = ''; shockwave(innerWidth / 2, innerHeight / 2) }
    }
    // forty idle seconds: the figure sits, and fireflies gather
    let idle = 0
    const sit = () => { if (!still && ui.get().section === 'opening' && !ui.get().dialog) gsap.to(u, { sit: 1, duration: 2, ease: 'sine.inOut' }) }
    const wake = () => { clearTimeout(idle); idle = window.setTimeout(sit, 40000); if (u.sit > 0) gsap.to(u, { sit: 0, duration: 0.8, overwrite: 'auto' }) }
    const tapInk = (e: PointerEvent) => { wake(); if ((e.target as Element).closest?.('.seal')) burst(e.clientX, e.clientY, 'ink', 8) }
    wake()
    addEventListener('pointermove', move, { passive: true }); addEventListener('pointermove', wake, { passive: true }); addEventListener('pointerout', out, { passive: true }); addEventListener('pointerdown', tapInk); addEventListener('keydown', key); addEventListener('wheel', wake, { passive: true })
    return () => { clearTimeout(idle); removeEventListener('pointerdown', draw); removeEventListener('pointerup', strike); document.removeEventListener('selectstart', noSelect); removeEventListener('pointermove', move); removeEventListener('pointermove', wake); removeEventListener('pointerout', out); removeEventListener('pointerdown', tapInk); removeEventListener('keydown', key); removeEventListener('wheel', wake) }
  }, [still])
  const close = () => setUi({ dialog: null })
  return (
    <>
      <Nav />
      <Stage onEngine={onEngine} />
      <main className="relative z-1">
        <Hero ready={ready} />
        <ProvinceMap />
        <Dojo /><Forge /><Archive /><Battlement /><Temple /><Tower />
      </main>
      <div id="cut" aria-hidden><i /></div>
      <div id="letterbox" aria-hidden><i /><i /></div>
      <Travel />
      <div id="bursts" aria-hidden />
      <Suspense fallback={null}>
        {ui_.dialog === 'duel' && <Duel onClose={close} />}
        {ui_.dialog === 'run' && <RooftopRun onClose={close} />}
        {ui_.dialog === 'bridge' && <Bridge onClose={close} />}
        {ui_.dialog === 'ridges' && <Ridges onClose={close} />}
        {ui_.dialog === 'settings' && <Settings onClose={close} />}
        {ui_.dialog === 'archivist' && <Archivist onClose={close} />}
        {ui_.tour && <GuidedTour onClose={() => setUi({ tour: false })} />}
      </Suspense>
      <Cursor />
    </>
  )
}
