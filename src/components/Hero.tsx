import { Swords, Map as MapIcon, ScrollText, SkipForward, Clock3 } from 'lucide-react'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { portfolio as p } from '../data/portfolio'
import { cut, engine, gsap, lenis, ripple, scrollToId, u } from '../fx/core'
import { sfx } from '../lib/audio'
import { isStill, setSetting, setUi, useClock, useSettings, useStill, useTime, useUi } from '../lib/state'
import { Letters } from './Brush'
import { RecruiterLink, T } from './ui'

// If the grove cannot be downloaded the page simply opens without it.
const NoGrove = ({ onFail }: { leaving: boolean; onDone: () => void; onFail: () => void }) => { useEffect(onFail, []); return <></> }
const Grove = lazy(() => import('../grove/Grove').catch(() => ({ default: NoGrove })))
const played = () => { try { return sessionStorage.getItem('qb.intro') === '1' } catch { return false } }
const remember = () => { try { sessionStorage.setItem('qb.intro', '1') } catch { /* plays again next time */ } }

function TimeChip() {
  const now = useClock(), s = useSettings(), time = useTime()
  return (
    <div className="lacquer flex flex-wrap items-center gap-x-2 px-3 py-2">
      <p className="data flex items-center gap-2 pl-1"><Clock3 size={17} aria-hidden /><span className="sr-only">Your local time: </span>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}<span className="sr-only">. Showing {time}.</span></p>
      <div role="group" aria-label="Time of day" className="flex">
        {(['auto', 'dawn', 'dusk', 'night', 'snow'] as const).map((t) => <button key={t} aria-pressed={s.time === t} onClick={() => setSetting({ time: t })} className={`data min-h-11 px-2 capitalize ${s.time === t ? 'bg-gold text-night' : 'hover:bg-night'}`}>{t}</button>)}
      </div>
    </div>
  )
}

export default function Hero() {
  const root = useRef<HTMLElement>(null), tl = useRef<gsap.core.Timeline | null>(null), hold = useRef(0)
  const { replay, travel: going, dialog, tour } = useUi(), still = useStill()
  // 'wait': covered in black for the moment before the grove takes over.
  const [phase, setPhase] = useState<'wait' | 'grove' | 'run' | 'done'>(() => (isStill() || played() || location.hash.length > 1 ? 'done' : 'wait'))
  const last = useRef(replay)
  if (replay !== last.current) { last.current = replay; if (!still) setPhase('wait') }
  if (still && phase !== 'done') setPhase('done')

  useLayoutEffect(() => {
    // The grove has its own renderer, so it never waits on the main engine; without WebGL it hands straight back.
    if (phase !== 'wait') return
    remember()
    setPhase('grove')
  }, [phase])
  const felled = useRef(false)
  // The grove holds the page still; going anywhere else leaves it.
  useEffect(() => {
    if (phase !== 'grove') return
    felled.current = false
    setUi({ grove: true })
    lenis?.stop()
    document.documentElement.style.overflow = 'hidden'
    return () => { setUi({ grove: false }); document.documentElement.style.overflow = ''; lenis?.start() }
  }, [phase])
  useEffect(() => { if (phase === 'grove' && (going || dialog || tour)) setPhase('done') }, [phase, going, dialog, tour])
  useLayoutEffect(() => {
    if (phase !== 'run') return
    const gl = !!engine, els = root.current!
    const first = els.querySelectorAll('[data-name="first"] .bt'), lastN = els.querySelectorAll('[data-name="last"] .bt'), all = [...first, ...lastN]
    all.forEach((l) => l.classList.add('masked'))
    const ctx = gsap.context(() => {
      const t = (tl.current = gsap.timeline({ onComplete: () => { all.forEach((l) => l.classList.remove('masked')); setPhase('done') } }))
      if (gl) Object.assign(u, { paper: 0, ink: -0.2, reveal: 0, push: 1, scarf: 0 })
      t.set('[data-eyebrow],[data-rise],[data-cue]', { opacity: 0 }, 0).set('[data-seal]', { opacity: 0 }, 0).set(all, { '--p': 0 }, 0)
        .add(() => sfx('bell'), 0.02)
        .fromTo('[data-scrim]', { opacity: 0 }, { opacity: 1, duration: 0.8 }, 2.6)
        .fromTo('[data-black]', { opacity: 1 }, { opacity: 0, duration: gl ? 0.2 : 1.6, ease: 'sine.inOut' }, gl ? 0.05 : 0.9)
      if (gl) {
        t.to(u, { paper: 1, duration: 0.35, ease: 'sine.out' }, 0.05)
          .fromTo('[data-drop]', { opacity: 1, yPercent: -900, scaleY: 1.6 }, { yPercent: 0, scaleY: 1, duration: 0.4, ease: 'power2.in' }, 0.1)
          .set('[data-drop]', { opacity: 0 }, 0.5)
          .to(u, { ink: 1.9, duration: 1.2, ease: 'power2.out' }, 0.48)
          .to(u, { reveal: 1, duration: 1.4, ease: 'sine.inOut' }, 0.9)
          .to(u, { push: 0, duration: 1.5, ease: 'power3.out' }, 1.6)
          .to(u, { scarf: 1, duration: 0.2 }, 3.0)
      } else {
        t.set('[data-drop]', { opacity: 0 }, 0)
        document.querySelectorAll('[data-depth]').forEach((el, i) => t.fromTo(el, { scale: 1 + i * 0.05 }, { scale: 1, duration: 2, ease: 'power3.out', clearProps: 'transform' }, 1))
      }
      const bars = document.getElementById('letterbox')
      t.fromTo(bars, { '--lb': 0 }, { '--lb': 1, duration: 0.5, ease: 'power2.out' }, 0.5).to(bars, { '--lb': 0, duration: 0.6, ease: 'power2.inOut' }, 3.5)
      t.add(() => void cut(), 3.18)
        .to(first, { '--p': 1, duration: 0.34, stagger: 0.06, ease: 'power2.inOut' }, 3.6)
        .to(lastN, { '--p': 1, duration: 0.34, stagger: 0.06, ease: 'power2.inOut' }, 3.9)
        .fromTo(lastN, { backgroundPositionX: '100%' }, { backgroundPositionX: '0%', duration: 1.3, ease: 'sine.inOut', clearProps: 'backgroundPosition,backgroundPositionX' }, 4.3)
        .fromTo('[data-seal]', { opacity: 0, scale: 2.4 }, { opacity: 1, scale: 1, duration: 0.11, ease: 'strike' }, 4.5)
        .add(() => { sfx('stamp'); const r = els.querySelector('[data-seal]')!.getBoundingClientRect(); ripple(r.left + r.width / 2, r.top + r.height / 2) }, 4.55)
        .fromTo('[data-eyebrow]', { opacity: 0 }, { opacity: 1, duration: 0.4 }, 4.5)
        .fromTo('[data-rise]', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.14, ease: 'settle', clearProps: 'transform' }, 4.6)
        .fromTo('[data-cue]', { opacity: 0 }, { opacity: 1, duration: 0.4 }, 5.5)
      // the valley is already there and the blade already fell: start at the name
      if (felled.current) t.seek(3.3)
    }, root.current!)
    // Reverting a tween that began hidden would leave it hidden, so clear the inline styles outright.
    return () => { ctx.revert(); gsap.set([...els.querySelectorAll('[data-rise],[data-eyebrow],[data-cue],[data-seal],[data-scrim]'), ...all], { clearProps: 'all' }); Object.assign(u, { paper: 1, ink: 2, reveal: 1, push: 0, scarf: 1 }); all.forEach((l) => l.classList.remove('masked')) }
  }, [phase])
  const skip = () => { tl.current?.kill(); remember(); setPhase('done') }
  useEffect(() => {
    if (phase === 'done') return
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') skip() }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [phase])
  const again = (sound: boolean) => { scrollToId('opening', true); setUi({ replay: replay + 1, ...(sound && { sound: true }) }) }
  // Easter egg: clicking the moon calls a flock.
  const onClick = (e: React.MouseEvent) => {
    if ((e.target as Element).closest('a,button')) return
    const w = Math.max(innerWidth + 52, (innerHeight + 52) * 1.7778), x = (innerWidth + 52 - w) * 0.78 - 26 + w * 0.719, y = (innerHeight + 52 - w * 0.5625) / 2 - 26 + w * 0.5625 * 0.258
    if (Math.hypot(e.clientX - x, e.clientY - y) < w * 0.075) engine?.birds(x, y)
  }
  // Easter egg: hold the seal to turn the page to ink.
  const press = () => { hold.current = window.setTimeout(() => document.documentElement.classList.toggle('mono'), 900) }
  const release = () => clearTimeout(hold.current)
  return (
    <section ref={root} id="opening" data-section="opening" aria-label="Opening" onClick={onClick} className="relative z-1 flex min-h-svh flex-col overflow-hidden">
      <div data-scrim aria-hidden className="hero-scrim pointer-events-none absolute inset-0" />
      {(phase === 'grove' || (phase === 'run' && felled.current)) && <Suspense fallback={null}><Grove leaving={phase === 'run'} onDone={() => { felled.current = true; setPhase('run') }} onFail={() => setPhase('run')} /></Suspense>}
      {phase !== 'done' && <div data-black aria-hidden className="pointer-events-none fixed inset-0 z-55 bg-[#03050a]" />}
      {phase === 'run' && <div data-drop aria-hidden className="pointer-events-none fixed left-[56%] top-[48%] z-56 h-6 w-4 bg-night" style={{ borderRadius: '50% 50% 50% 50% / 70% 70% 40% 40%' }} />}
      {phase !== 'done' && <button className="btn btn-dark fixed right-4 top-20 z-57" onClick={skip}><SkipForward size={18} aria-hidden />Skip intro</button>}
      <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-5 pb-5 pt-24 sm:px-10 lg:justify-center" style={{ visibility: phase === 'wait' || phase === 'grove' ? 'hidden' : undefined }}>
        <p data-eyebrow className="data self-start bg-night/80 px-2 py-1">The Quiet Blade: A Developer's Path</p>
        <h1 id="opening-title" tabIndex={-1} className="display mt-3 text-[clamp(3rem,9.4vw,7.4rem)]">
          <span data-name="first" className="block"><Letters text={p.name.first} /></span>
          <span className="flex items-end gap-[.2em]">
            <span data-name="last"><Letters text={p.name.last} className="goldleaf" /></span>
            <button data-seal className="seal mb-[.16em] !h-[max(44px,.62em)] w-[max(44px,.62em)]" lang="ja" aria-label="Seal. Press and hold to see the page in ink." onPointerDown={press} onPointerUp={release} onPointerLeave={release} onKeyDown={(e) => { if (e.key === 'Enter' && !e.repeat) document.documentElement.classList.toggle('mono') }}><span aria-hidden className="text-[max(24px,.36em)]">影</span></button>
          </span>
        </h1>
        <p data-rise className="head mt-4 text-xl">{p.roles.join(' | ')}</p>
        <p data-rise className="mt-1 max-w-lg text-lg"><T>{p.pitch}</T></p>
        <div data-rise className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button className="btn btn-gold" onClick={() => scrollToId('territory')}><MapIcon size={18} aria-hidden />Enter Kagehara</button>
          <button className="btn btn-dark" onClick={() => scrollToId('battlement')}><ScrollText size={18} aria-hidden />View Contracts</button>
          <RecruiterLink className="btn btn-dark">Recruiter Mode</RecruiterLink>
        </div>
        <div data-rise className="mt-3 hidden flex-wrap gap-x-6 self-start bg-night/85 px-4 sm:flex">
          <button className="lnk" onClick={() => setUi({ tour: true })}>Guided tour</button>
          <button className="lnk" onClick={() => setUi({ dialog: 'duel' })}><Swords size={16} aria-hidden />The duel</button>
          <button className="lnk" onClick={() => again(false)}>Replay</button>
          <button className="lnk" onClick={() => again(true)}>Replay with sound</button>
        </div>
      </div>
      <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-5 pb-5 sm:px-10" style={{ visibility: phase === 'wait' || phase === 'grove' ? 'hidden' : undefined }}>
        <a data-cue href="#territory" onClick={(e) => { e.preventDefault(); scrollToId('territory') }} className="lnk bg-night/85 px-3">
          <svg aria-hidden width="30" height="26" viewBox="0 0 30 26" className="overflow-visible">{[0, 1, 2].map((i) => <path key={i} className="cue-leaf" style={{ animationDelay: `${i * 0.85}s` }} d={`M${4 + i * 9} 0q6 4 3 9-7 0-3-9`} fill="var(--color-maple)" />)}</svg>
          Unroll the map
        </a>
        <div data-rise><TimeChip /></div>
      </div>
    </section>
  )
}
