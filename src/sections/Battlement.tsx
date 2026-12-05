import { ChevronLeft, ChevronRight, Check, Hourglass } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Section } from '../components/Section'
import { Out, T } from '../components/ui'
import { places } from '../data/places'
import { portfolio as p, type Project } from '../data/portfolio'
import { cut, engine, gsap, lenis, ScrollTrigger, scrollToEl } from '../fx/core'
import { sfx } from '../lib/audio'
import { command } from '../lib/command'
import { setSetting, setUi, useStill, useUi } from '../lib/state'

function Frame({ pr }: { pr: Project }) {
  const still = useStill()
  const move = (e: React.PointerEvent) => {
    if (still || e.pointerType !== 'mouse') return
    const el = e.currentTarget as HTMLElement, r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    el.style.setProperty('--sx', `${120 - x * 140}%`)
    gsap.to(el, { rotationY: (x - 0.5) * 9, rotationX: (0.5 - y) * 7, transformPerspective: 900, duration: 0.4 })
  }
  return (
    <div className="relative border-[10px] border-night" onPointerMove={move} onPointerLeave={(e) => gsap.to(e.currentTarget, { rotationX: 0, rotationY: 0, duration: 0.6 })}>
      <img src={pr.screenshot} alt={`Screenshot of ${pr.name.replace(/[[\]]/g, '')}`} className="aspect-video w-full object-cover" loading="lazy" width={1280} height={720} />
      <span aria-hidden className="sheen" />
    </div>
  )
}
/** Supremo AI's idea, in this world: a typed command, matched to a fixed list, with the dangerous ones refused. */
function Commands() {
  const [text, setText] = useState(''), [say, setSay] = useState('')
  const run = (t: string) => {
    const r = command(t)
    setSay(r.say)
    if (r.act === 'bell') sfx('bell')
    else if (r.act === 'birds') engine?.birds(innerWidth * 0.75, innerHeight * 0.3)
    else if (r.act === 'night' || r.act === 'dawn' || r.act === 'dusk') setSetting({ time: r.act })
    else if (r.act) setSetting({ weather: r.act === 'clear' ? 'auto' : r.act })
  }
  return (
    <form className="mt-3 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) run(text); setText('') }}>
      <label className="head" htmlFor="say-it">Command this world</label>
      <input id="say-it" className="field min-w-0 flex-1 basis-40" maxLength={80} value={text} onChange={(e) => setText(e.target.value)} placeholder="make it snow" />
      <button className="btn btn-dark">Run</button>
      <p role="status" className="basis-full min-h-6">{say || 'A small demo on a fixed list, not Supremo AI itself.'}</p>
    </form>
  )
}
function Contract({ pr, n }: { pr: Project; n: number }) {
  const [stage, setStage] = useState(0)
  return (
    <article aria-labelledby={`${pr.id}-name`} className="paper p-5 sm:px-7 sm:py-5">
      <p className="data">Contract {n + 1} of {p.projects.length}</p>
      <h3 id={`${pr.id}-name`} className="display mb-3 text-3xl lg:text-4xl"><T>{pr.name}</T></h3>
      <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[.78fr_1.2fr]">
        <div>
          {pr.screenshot && <Frame pr={pr} />}
          <div className="mt-3 flex flex-wrap items-center gap-3"><Out href={pr.live} className="btn btn-dark">Open live site</Out><Out href={pr.repo} className="btn">Read the code</Out></div>
          <h4 className="head mt-3">Stack</h4><ul className="mt-1 flex flex-wrap gap-2">{pr.stack.map((s) => <li key={s} className="data border border-night/50 px-2"><T>{s}</T></li>)}</ul>
        </div>
        <div className="space-y-3">
          <div><h4 className="head">The problem</h4><p><T>{pr.problem}</T></p></div>
          <div><h4 className="head">The solution</h4><p><T>{pr.solution}</T></p></div>
          {pr.contribution && <div><h4 className="head">My contribution</h4><p>{pr.contribution}</p></div>}
          <div className={`grid gap-4 ${pr.planned.length ? 'sm:grid-cols-2' : ''}`}>
            <div className="border-t-4 border-pine pt-1"><h4 className="head flex items-center gap-2"><Check size={18} aria-hidden />Working today</h4><ul className="list-square pl-5">{pr.working.map((w) => <li key={w}><T>{w}</T></li>)}</ul></div>
            {pr.planned.length > 0 && <div className="border-t-4 border-dashed border-[#8e2a1a] pt-1"><h4 className="head flex items-center gap-2"><Hourglass size={18} aria-hidden />Simulated or planned</h4><ul className="list-square pl-5">{pr.planned.map((w) => <li key={w}><T>{w}</T></li>)}</ul></div>}
          </div>
        </div>
      </div>
      {pr.id === 'project-1' && <Commands />}
      {pr.id === 'project-4' && <button className="btn btn-dark mt-3" onClick={() => setUi({ dialog: 'ridges' })}>Walk the ridges</button>}
      {pr.id === 'project-5' && <button className="btn btn-dark mt-3" onClick={() => setUi({ dialog: 'bridge' })}>Cross the lantern bridge</button>}
      <h4 className="head mt-4">How it fits together</h4>
      <ol className="mt-1 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {pr.architecture.map((a, i) => <li key={i}><button aria-pressed={i === stage} onClick={() => setStage(i)} className={`relative min-h-12 w-full overflow-hidden border-2 border-night px-3 py-1 text-left ${i === stage ? 'bg-night text-paper' : 'hover:bg-night/10'}`}><span className="data mr-2">{i + 1}</span><T>{a.stage}</T>{i <= stage && <span aria-hidden className="pulse-run absolute bottom-0 left-0 h-[3px] w-1/4 bg-gold" style={{ animationDelay: `${i * 0.5}s` }} />}</button></li>)}
      </ol>
      <p className="mt-2 border-l-4 border-night pl-4" role="status"><T>{pr.architecture[stage].detail}</T></p>
    </article>
  )
}

export default function Battlement() {
  const { project } = useUi(), still = useStill()
  const pin = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null), cur = useRef(-1)
  const [seq, setSeq] = useState(false)
  // Horizontal pinned sequence only where a whole contract fits; stacked everywhere else.
  useEffect(() => {
    const m = matchMedia('(min-width: 1180px) and (min-height: 780px)')
    const f = () => setSeq(m.matches && !still)
    f()
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [still])
  const pick = (n: number, strike = true) => {
    if (n === cur.current) return
    const first = cur.current < 0
    cur.current = n
    if (first || still || !strike) return setUi({ project: n })
    cut(() => setUi({ project: n }))
  }
  useEffect(() => {
    if (!seq) return
    const N = p.projects.length
    const ctx = gsap.context(() => {
      gsap.to(track.current, { xPercent: -100 * (N - 1) / N, ease: 'none', scrollTrigger: { id: 'contracts', refreshPriority: 1, trigger: pin.current, start: 'top top', end: () => `+=${innerHeight * 0.9 * (N - 1)}`, pin: true, scrub: true, invalidateOnRefresh: true, snap: { snapTo: 1 / (N - 1), duration: 0.35, delay: 0.12 }, onUpdate: (s) => pick(Math.round(s.progress * (N - 1))), onEnter: () => pick(0) } })
    })
    return () => ctx.revert()
  }, [seq])
  useEffect(() => {
    if (seq) return
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && pick(Number((e.target as HTMLElement).dataset.n), false)), { rootMargin: '-45% 0px -50% 0px' })
    track.current!.querySelectorAll('[data-n]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [seq])
  const goTo = (n: number) => {
    n = (n + p.projects.length) % p.projects.length
    const st = ScrollTrigger.getById('contracts')
    if (seq && st) { const y = st.start + ((st.end - st.start) * n) / (p.projects.length - 1); lenis ? lenis.scrollTo(y, { duration: 0.9 }) : scrollTo(0, y) }
    else scrollToEl(track.current!.querySelector(`[data-n="${n}"]`)!)
  }
  useEffect(() => {
    const f = (e: Event) => { const n = p.projects.findIndex((x) => x.id === (e as CustomEvent).detail); setTimeout(() => goTo(n), 60) }
    addEventListener('contract', f)
    return () => removeEventListener('contract', f)
  })
  const shown = Math.max(0, project)
  return (
    <Section place={places[3]} wide>
      <div ref={pin} className={seq ? 'flex h-svh flex-col justify-center overflow-hidden pb-2 pt-14' : 'pb-24'}>
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-1 px-2 py-1 sm:gap-3 sm:px-8">
          <button className="icon-btn border border-[#52648c] bg-night" aria-label="Previous contract" onClick={() => goTo(shown - 1)}><ChevronLeft aria-hidden /></button>
          <ul className="flex gap-1 sm:gap-2">{p.projects.map((x, n) => <li key={x.id}><button aria-pressed={n === shown} aria-label={`Contract ${n + 1}: ${x.name.replace(/[[\]]/g, '')}`} className={`data min-h-11 min-w-11 border px-3 ${n === shown ? 'border-gold bg-gold text-night' : 'border-[#52648c] bg-night'}`} onClick={() => goTo(n)}>{n + 1}</button></li>)}</ul>
          <button className="icon-btn border border-[#52648c] bg-night" aria-label="Next contract" onClick={() => goTo(shown + 1)}><ChevronRight aria-hidden /></button>
        </div>
        <div ref={track} className={seq ? 'flex' : 'mx-auto max-w-6xl space-y-[30svh] px-4 pt-[16svh] sm:px-8'} style={seq ? { width: `${p.projects.length * 100}%` } : undefined}>
          {p.projects.map((pr, n) => (
            <div key={pr.id} data-n={n} className={seq ? 'flex justify-center px-10' : ''} style={seq ? { width: `${100 / p.projects.length}%` } : undefined} onFocusCapture={() => { if (seq && cur.current !== n) goTo(n) }}>
              <div className={seq ? 'w-full max-w-6xl overflow-y-auto px-2 py-2' : ''} style={seq ? { maxHeight: 'calc(100svh - 122px)' } : undefined}><Contract pr={pr} n={n} /></div>
            </div>
          ))}
        </div>
      </div>
    </Section>
  )
}
