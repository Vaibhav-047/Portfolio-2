import { lazy, Suspense, useEffect } from 'react'
import { places } from './data/places'
import Cursor from './components/Cursor'
import Hero from './components/Hero'
import Nav from './components/Nav'
import Scenes from './components/Scenes'
import TerritoryMap from './components/TerritoryMap'
import Bounties from './sections/Bounties'
import Depot from './sections/Depot'
import Forge from './sections/Forge'
import Homestead from './sections/Homestead'
import Schoolhouse from './sections/Schoolhouse'
import Telegraph from './sections/Telegraph'
import { syncAudio } from './lib/audio'
import { charted, markVisited, setUi, ui, useSettings, useTime, useUi, visited } from './lib/state'
import { useStore } from './lib/store'
import { portfolio } from './data/portfolio'

const TrailRide = lazy(() => import('./components/TrailRide'))
const GuidedTour = lazy(() => import('./components/GuidedTour'))
const Saddlebag = lazy(() => import('./components/Saddlebag'))
const Settings = lazy(() => import('./components/Settings'))
const Postmaster = lazy(() => import('./components/Postmaster'))

function TravelCard() {
  const { card } = useUi()
  return (
    <div role="status">
      {card && (
        <div className="fixed inset-0 z-70 grid place-items-center bg-ink/75 text-center">
          <span className="sr-only">Traveling to {card.name}</span>
          <div aria-hidden className="bar bar-t" /><div aria-hidden className="bar bar-b" />
          <div aria-hidden className="card-in relative z-72 px-4"><p className="mono text-muted">Place {card.no}, {card.section}</p><p className="display text-[clamp(2.4rem,8vw,6rem)]" style={{ color: 'var(--color-bone)' }}>{card.name}</p><hr className="mx-auto mt-4 w-40 border-t-4" style={{ borderColor: card.color }} /></div>
        </div>
      )}
    </div>
  )
}
function Charted() {
  const done = useStore(visited), was = useStore(charted)
  const { card } = useUi()
  const show = done.length === places.length && !was
  useEffect(() => {
    if (!show) return
    const t = setTimeout(() => charted.set(true), 4000)
    return () => clearTimeout(t)
  }, [show])
  return <div role="status" className="pointer-events-none fixed inset-0 z-65 grid place-items-center">{show && !card && <p className="display stamp-in border-8 border-double border-clay bg-bone px-6 py-4 text-center text-[clamp(1.8rem,6vw,4rem)] text-[#7d3520]">TERRITORY CHARTED</p>}</div>
}

export default function World() {
  const u = useUi(), s = useSettings(), time = useTime()
  useEffect(() => {
    document.title = `The Long Trail: A Developer's Story | ${portfolio.name.full}`
    // Deep link: /#forge opens at the Forge.
    const id = location.hash.slice(1)
    if (id) document.getElementById(id)?.scrollIntoView()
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
    document.querySelectorAll('[data-section]').forEach((el) => io.observe(el))
    return () => {
      io.disconnect(); clearTimeout(dwell)
      setUi({ dialog: null, tour: false, card: null, sound: false })
      syncAudio({ on: false, time: 'dawn', section: 'opening', music: 0, ambience: 0, effects: 0 })
    }
  }, [])
  useEffect(() => syncAudio({ on: u.sound, time, section: u.section, music: s.music, ambience: s.ambience, effects: s.effects }), [u.sound, u.section, time, s.music, s.ambience, s.effects])
  const close = () => setUi({ dialog: null })
  return (
    <>
      <Nav />
      <Scenes />
      <main className="relative">
        <Hero />
        <TerritoryMap />
        <Homestead /><Forge /><Depot /><Bounties /><Schoolhouse /><Telegraph />
      </main>
      <Suspense fallback={null}>
        {u.dialog === 'ride' && <TrailRide onClose={close} />}
        {u.dialog === 'saddlebag' && <Saddlebag onClose={close} />}
        {u.dialog === 'settings' && <Settings onClose={close} />}
        {u.dialog === 'postmaster' && <Postmaster onClose={close} />}
        {u.tour && <GuidedTour onClose={() => setUi({ ...ui.get(), tour: false })} />}
      </Suspense>
      <TravelCard />
      <Charted />
      <Cursor />
    </>
  )
}
