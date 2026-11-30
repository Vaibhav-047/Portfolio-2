import { Axe, Hammer, Wrench } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Section } from '../components/Section'
import { T } from '../components/ui'
import { portfolio as p } from '../data/portfolio'
import { places } from '../data/places'
import { scrollToId, setUi } from '../lib/state'
import { sfx } from '../lib/audio'

const icons = [Hammer, Wrench, Axe]
const all = p.skills.flatMap((g) => g.skills)
export const openProject = (id: string) => {
  setUi({ project: p.projects.findIndex((x) => x.id === id), picked: true })
  scrollToId('bounties')
}

export default function Forge() {
  const [id, setId] = useState(all[0].id)
  const skill = all.find((s) => s.id === id)!
  const root = useRef<HTMLDivElement>(null)
  const [lines, setLines] = useState<string[]>([])
  useLayoutEffect(() => {
    const el = root.current!
    const measure = () => {
      const o = el.getBoundingClientRect()
      // Side by side the line starts at the tool; stacked, at the workbench title.
      const wide = matchMedia('(min-width: 1024px)').matches
      const a = el.querySelector(wide ? `[data-skill="${id}"]` : '[data-bench]')!.getBoundingClientRect()
      const x1 = (wide ? a.right : a.left + 20) - o.left, y1 = (wide ? a.top + a.height / 2 : a.bottom) - o.top
      setLines([...el.querySelectorAll('[data-target]')].map((t) => {
        const b = t.getBoundingClientRect(), x2 = b.left - o.left, y2 = b.top + b.height / 2 - o.top
        return wide ? `M${x1},${y1} C${x1 + 60},${y1} ${x2 - 60},${y2} ${x2},${y2}` : `M${x1 - 16},${y1} C${x1 - 16},${y2} ${x2 - 14},${y2} ${x2},${y2}`
      }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [id])
  return (
    <Section place={places[1]}>
      <div ref={root} data-cursor="spark" className="relative grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div className="leather relative z-1 p-6 sm:p-8">
          {p.skills.map((g, i) => {
            const Icon = icons[i % 3]
            return (
              <div key={i} className="mb-7 last:mb-0">
                <h3 className="slab border-b-4 border-ink pb-2 text-xl"><T>{g.category}</T></h3>
                <ul className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
                  {g.skills.map((s) => (
                    <li key={s.id}>
                      <button data-skill={s.id} aria-pressed={s.id === id} onClick={() => { setId(s.id); sfx('stamp') }} className={`flex min-h-14 w-full items-center gap-3 border px-3 py-2 text-left ${s.id === id ? 'border-ochre bg-ochre text-ink' : 'border-[#7d6450] bg-ink hover:border-ochre'}`}>
                        <Icon size={20} aria-hidden className="shrink-0" /><span className="slab"><T>{s.name}</T></span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
        <div className="paper relative self-start p-6 sm:p-8 lg:sticky lg:top-24" aria-live="polite">
          <h3 data-bench className="slab text-2xl"><span className="sr-only">On the workbench: </span><T>{skill.name}</T></h3>
          <div className="mt-5 pl-9">
            <h4 className="slab">Projects it helped build</h4>
            <ul className="mt-2 space-y-2">
              {skill.projects.map((pid) => (
                <li key={pid}><button data-target className="btn relative z-2 bg-bone" onClick={() => openProject(pid)}><T>{p.projects.find((x) => x.id === pid)!.name}</T></button></li>
              ))}
            </ul>
          </div>
          <hr className="rule my-5" />
          <p><T>{skill.description}</T></p>
          <h4 className="slab mt-5">Practical uses</h4>
          <ul className="mt-1 list-square pl-5">{skill.uses.map((u) => <li key={u}><T>{u}</T></li>)}</ul>
          <h4 className="slab mt-5">Tools</h4>
          <ul className="mt-1 flex flex-wrap gap-2">{skill.tools.map((t) => <li key={t} className="mono border border-saddle px-2 py-1"><T>{t}</T></li>)}</ul>
        </div>
        <svg aria-hidden className="pointer-events-none absolute inset-0 z-1 h-full w-full overflow-visible">
          {lines.map((d, i) => <g key={id + i}><path d={d} pathLength={1} className="draw" fill="none" stroke="#1C1512" strokeWidth={6} /><path d={d} pathLength={1} className="draw" fill="none" stroke="#D9973B" strokeWidth={3} /></g>)}
        </svg>
      </div>
    </Section>
  )
}
