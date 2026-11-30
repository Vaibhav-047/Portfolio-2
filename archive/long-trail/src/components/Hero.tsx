import { ChevronDown, Map as MapIcon, ScrollText, SkipForward, Watch } from 'lucide-react'
import gsap from 'gsap'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { portfolio as p } from '../data/portfolio'
import { reduced, scrollToId, setSetting, setUi, useClock, useSettings, useTime, useUi } from '../lib/state'
import LivingHero from './LivingHero'
import { RecruiterLink, T } from './ui'

const played = () => { try { return sessionStorage.getItem('lt.intro') === '1' } catch { return false } }
const remember = () => { try { sessionStorage.setItem('lt.intro', '1') } catch { /* plays again next time */ } }

function WatchChip() {
  const now = useClock(), s = useSettings(), time = useTime()
  return (
    <div className="leather flex flex-wrap items-center gap-x-3 p-2 pl-4">
      <p className="mono flex items-center gap-2"><Watch size={18} aria-hidden /><span className="sr-only">Your local time: </span>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}<span className="sr-only">. Showing {time}.</span></p>
      <div role="group" aria-label="Time of day" className="flex">
        {(['auto', 'dawn', 'golden', 'night'] as const).map((t) => (
          <button key={t} aria-pressed={s.time === t} onClick={() => setSetting({ time: t })} className={`mono min-h-11 px-2.5 capitalize ${s.time === t ? 'bg-ochre text-ink' : 'hover:bg-ink'}`}>{t}</button>
        ))}
      </div>
    </div>
  )
}

export default function Hero() {
  const root = useRef<HTMLElement>(null), tl = useRef<gsap.core.Timeline | null>(null)
  const { replay } = useUi()
  const [running, setRunning] = useState(false)
  useLayoutEffect(() => {
    if (reduced() || (replay === 0 && (played() || location.hash.length > 1))) return
    setRunning(true)
    remember()
    const ctx = gsap.context(() => {
      const t = (tl.current = gsap.timeline({ onComplete: () => setRunning(false) }))
      t.fromTo('[data-letterbox="t"]', { yPercent: 0 }, { yPercent: -100, duration: 1.2, ease: 'power3.inOut' }, 0)
        .fromTo('[data-letterbox="b"]', { yPercent: 0 }, { yPercent: 100, duration: 1.2, ease: 'power3.inOut' }, 0)
        .fromTo('[data-land]', { scale: 1.1 }, { scale: 1, duration: 1.2, ease: 'power2.out', clearProps: 'transform' }, 0)
        .fromTo('[data-atmos]', { opacity: 0 }, { opacity: 1, duration: 0.9 }, 1.7)
        .fromTo('[data-eyebrow]', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5 }, 2.4)
        .fromTo('[data-syl]', { yPercent: 130 }, { yPercent: 0, duration: 0.8, stagger: 0.075, ease: 'power4.out', clearProps: 'transform' }, 2.9)
        .fromTo('[data-rise]', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.16, clearProps: 'transform' }, 3.9)
        .fromTo('[data-cue]', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 4.7)
    }, root)
    return () => ctx.revert()
  }, [replay])
  const skip = () => { tl.current?.progress(1); setRunning(false) }
  useEffect(() => {
    if (!running) return
    const f = (e: KeyboardEvent) => e.key === 'Escape' && skip()
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [running])
  const again = (sound: boolean) => { window.scrollTo(0, 0); setUi({ replay: replay + 1, ...(sound && { sound: true }) }) }
  const link = 'lnk text-bone'
  return (
    <section ref={root} id="opening" data-section="opening" aria-label="Opening" className="relative z-10 flex min-h-svh flex-col overflow-hidden bg-ink">
      <LivingHero />
      <div aria-hidden className="absolute inset-0 hero-scrim" />
      <div data-letterbox="t" aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-30 h-1/2 bg-[#0d0907]" style={{ transform: 'translateY(-100%)' }} />
      <div data-letterbox="b" aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-1/2 bg-[#0d0907]" style={{ transform: 'translateY(100%)' }} />
      {running && <button className="btn btn-dark fixed right-4 top-20 z-40" onClick={skip}><SkipForward size={18} aria-hidden />Skip intro</button>}
      <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-4 pb-6 pt-24 sm:px-8 lg:justify-center">
        <p data-eyebrow className="mono self-start bg-ink/75 px-2 py-1 text-bone">THE LONG TRAIL · A DEVELOPER'S STORY · AMBER TERRITORY</p>
        <h1 id="opening-title" tabIndex={-1} className="display mt-3 text-[clamp(2.6rem,8.4vw,6.8rem)]">
          <span className="sr-only">{p.name.full}</span>
          <span aria-hidden className="block">{p.name.first.map((s) => <span key={s} className="syl"><span data-syl>{s}</span></span>)}</span>
          <span aria-hidden className="block">{p.name.last.map((s) => <span key={s} className="syl"><span data-syl className="sunlit">{s}</span></span>)}</span>
        </h1>
        <p data-rise className="slab mt-4 text-xl">{p.roles.join(' | ')}</p>
        <p data-rise className="mt-1 max-w-lg text-lg"><T>{p.pitch}</T></p>
        <div data-rise className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button className="btn btn-primary" onClick={() => scrollToId('territory')}><MapIcon size={18} aria-hidden />Ride the Territory</button>
          <button className="btn btn-dark" onClick={() => scrollToId('bounties')}><ScrollText size={18} aria-hidden />View Bounties</button>
          <RecruiterLink className="btn btn-dark">Recruiter Mode</RecruiterLink>
        </div>
        <div data-rise className="mt-3 hidden flex-wrap gap-x-6 self-start bg-ink/80 px-4 sm:flex">
          <button className={link} onClick={() => scrollToId('depot')}>Open source</button>
          <button className={link} onClick={() => setUi({ tour: true })}>Guided tour</button>
          <button className={link} onClick={() => again(false)}>Replay</button>
          <button className={link} onClick={() => again(true)}>Replay with sound</button>
        </div>
      </div>
      <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pb-5 sm:px-8">
        <a data-cue href="#territory" onClick={(e) => { e.preventDefault(); scrollToId('territory') }} className="lnk bg-ink/80 px-3"><ChevronDown size={18} aria-hidden className="bob" />Choose your trail</a>
        <div data-rise><WatchChip /></div>
      </div>
    </section>
  )
}
