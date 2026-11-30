import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Section } from '../components/Section'
import { Out, T } from '../components/ui'
import { places } from '../data/places'
import { portfolio as p } from '../data/portfolio'
import { burst, gsap, scrollToId } from '../fx/core'
import { sfx } from '../lib/audio'
import { setUi, useStill } from '../lib/state'

const all = p.skills.flatMap((g) => g.skills)
export function openProject(id: string) {
  setUi({ project: p.projects.findIndex((x) => x.id === id) })
  // The pinned sequence listens for this and moves to the right contract.
  scrollToId('battlement')
  dispatchEvent(new CustomEvent('contract', { detail: id }))
}

export default function Forge() {
  const [id, setId] = useState(all[0].id)
  const skill = all.find((s) => s.id === id)!
  const still = useStill()
  const root = useRef<HTMLDivElement>(null), strikes = useRef<gsap.core.Timeline | null>(null)
  const [lines, setLines] = useState<string[]>([])
  useLayoutEffect(() => {
    const el = root.current!
    const measure = () => {
      const o = el.getBoundingClientRect()
      // Side by side the thread starts at the blade; stacked, at the workbench title.
      const wide = matchMedia('(min-width: 1024px)').matches
      const a = el.querySelector(wide ? `[data-skill="${id}"]` : '[data-bench]')!.getBoundingClientRect()
      const x1 = (wide ? a.right : a.left + 4) - o.left, y1 = (wide ? a.top + a.height / 2 : a.bottom) - o.top
      setLines([...el.querySelectorAll('[data-target]')].map((t) => {
        const b = t.getBoundingClientRect(), x2 = b.left - o.left, y2 = b.top + b.height / 2 - o.top
        return wide ? `M${x1},${y1} C${x1 + 60},${y1} ${x2 - 60},${y2} ${x2},${y2}` : `M${x1},${y1} C${x1},${y2} ${x2 - 14},${y2} ${x2},${y2}`
      }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [id])
  useEffect(() => () => void strikes.current?.kill(), [])
  // heat, three hammer strikes, quench, clear
  const choose = (s: string, e: React.MouseEvent) => {
    if (s === id) return
    const el = e.currentTarget as HTMLElement
    strikes.current?.progress(1)
    if (still) return setId(s)
    const blade = el.querySelector('[data-blade]')
    const hit = () => { const r = el.getBoundingClientRect(); burst(r.left + r.width * 0.6, r.top + r.height / 2, 'spark', 10); sfx('clash') }
    strikes.current = gsap.timeline()
      .to(blade, { attr: { fill: '#ffb24d' }, duration: 0.28, ease: 'draw' })
      .add(hit, 0.3).fromTo(el, { y: 3 }, { y: 0, duration: 0.11, ease: 'strike' }, 0.3)
      .add(hit, 0.52).fromTo(el, { y: 3 }, { y: 0, duration: 0.11, ease: 'strike' }, 0.52)
      .add(hit, 0.74).fromTo(el, { y: 3 }, { y: 0, duration: 0.11, ease: 'strike' }, 0.74)
      .fromTo('[data-steam]', { opacity: 0 }, { opacity: 1, duration: 0.18 }, 0.86)
      .add(() => { setId(s); sfx('paper') }, 1.04)
      .to(blade, { attr: { fill: '#A9B8C4' }, duration: 0.5 }, 1)
      .to('[data-steam]', { opacity: 0, duration: 0.9, ease: 'settle' }, 1.1)
  }
  const lastEmber = useRef(0)
  const throwEmbers = (e: React.PointerEvent) => { if (e.pointerType === 'mouse' && e.timeStamp - lastEmber.current > 160) { lastEmber.current = e.timeStamp; burst(e.clientX, e.clientY, 'spark', 1) } }
  return (
    <Section place={places[1]}>
      <div ref={root} data-cursor="ember" onPointerMove={throwEmbers} className="relative grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div className="lacquer relative z-1 p-6 sm:p-8">
          {p.skills.map((g, i) => (
            <div key={i} className="mb-6 last:mb-0">
              <h3 className="head border-b-4 border-[#3a2418] pb-2 text-xl"><T>{g.category}</T></h3>
              <ul className="mt-2 space-y-2">
                {g.skills.map((s) => (
                  <li key={s.id}>
                    <button data-skill={s.id} aria-pressed={s.id === id} onClick={(e) => choose(s.id, e)} className={`grid min-h-14 w-full grid-cols-[6.5rem_1fr] items-center gap-3 border px-3 py-1 text-left ${s.id === id ? 'border-gold bg-[#2a1d18]' : 'border-[#2d3c60] bg-night hover:border-gold'}`}>
                      <svg aria-hidden viewBox="0 0 110 24"><path d="M2 14 22 11 22 17 2 18Z" fill="#5a3a26" /><path d="M22 7h4v14h-4z" fill="#D8B15A" /><path data-blade d="M26 10Q72 6 108 12 76 17 26 18Z" fill={s.id === id ? '#ff9d4d' : '#A9B8C4'} /></svg>
                      <span className="head"><T>{s.name}</T></span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="relative self-start lg:sticky lg:top-24">
          <div className="paper p-6 sm:p-8" aria-live="polite">
            <h3 data-bench className="display text-3xl"><span className="sr-only">On the anvil: </span><T>{skill.name}</T></h3>
            <div className="mt-4 pl-9"><h4 className="head">Projects it helped build</h4><ul className="mt-2 space-y-2">{skill.projects.map((pid) => <li key={pid}><button data-target className="btn relative z-2 bg-paper" onClick={() => openProject(pid)}><T>{p.projects.find((x) => x.id === pid)!.name}</T></button></li>)}</ul></div>
            <hr className="gold-rule my-4" />
            <p><T>{skill.description}</T></p>
            {skill.proof.length > 0 && <><h4 className="head mt-4">Proof</h4><ul>{skill.proof.map((x) => <li key={x.url}><Out href={x.url}>{x.label}</Out></li>)}</ul></>}
            {skill.uses.length > 0 && <><h4 className="head mt-4">Practical uses</h4><ul className="mt-1 list-square pl-5">{skill.uses.map((x) => <li key={x}>{x}</li>)}</ul></>}
            {skill.tools.length > 0 && <><h4 className="head mt-4">Tools</h4><ul className="mt-1 flex flex-wrap gap-2">{skill.tools.map((x) => <li key={x} className="data border border-night/50 px-2 py-1">{x}</li>)}</ul></>}
          </div>
          <div data-steam aria-hidden className="pointer-events-none absolute -inset-6 z-3 opacity-0" style={{ background: 'radial-gradient(closest-side, rgb(232 240 248 / .98) 55%, rgb(232 240 248 / .7) 78%, transparent)' }} />
        </div>
        <svg aria-hidden className="pointer-events-none absolute inset-0 z-1 h-full w-full overflow-visible">
          {lines.map((d, i) => <Thread key={id + i} d={d} still={still} />)}
        </svg>
      </div>
    </Section>
  )
}
function Thread({ d, still }: { d: string; still: boolean }) {
  const ref = useRef<SVGGElement>(null)
  useEffect(() => { if (!still) { const t = gsap.from(ref.current!.children, { drawSVG: '0%', duration: 0.9, ease: 'power2.out', clearProps: 'strokeDasharray,strokeDashoffset' }); return () => void t.progress(1).kill() } }, [still])
  return <g ref={ref}><path d={d} fill="none" stroke="#0B1020" strokeWidth={7} /><path className="thread" d={d} fill="none" stroke="#E2583E" strokeWidth={4} /><path d={d} fill="none" stroke="#ffd98a" strokeWidth={1.6} /></g>
}
