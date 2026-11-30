import { ChevronLeft, ChevronRight, Check, Hourglass } from 'lucide-react'
import { useState } from 'react'
import { Section } from '../components/Section'
import { Out, T } from '../components/ui'
import { places } from '../data/places'
import { isTodo, portfolio as p, type Project } from '../data/portfolio'
import { setUi, useUi } from '../lib/state'
import { sfx } from '../lib/audio'

function Idea({ scene }: { scene: Project['scene'] }) {
  const s = { stroke: '#33241B', strokeWidth: 3, fill: 'none' } as const
  return (
    <svg viewBox="0 0 240 110" aria-hidden className="h-auto w-full max-w-60">
      {scene === 'bridge' && <g {...s}><path d="M10 60H230M40 60 34 105M70 60 70 105M120 60V105M170 60V105M200 60 206 105M40 60 70 105M120 60 170 105" /><g className="cross"><path d="M20 38H60V52H20Z" fill="#B5583A" /><circle cx="28" cy="55" r="5" fill="#33241B" /><circle cx="52" cy="55" r="5" fill="#33241B" /></g></g>}
      {scene === 'windmill' && <g {...s}><path d="M120 50 100 108M120 50 140 108M108 84H132" /><g className="spin">{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M120 46 112 8H128Z" fill="#86A07F" transform={`rotate(${a} 120 46)`} />)}</g></g>}
      {scene === 'mine' && <g {...s}><path d="M30 108 46 14H194L210 108M36 14H204" strokeWidth={8} /><g className="sway"><path d="M120 18V44" /><path d="M106 44H134V74H106Z" fill="#D9973B" /><path d="M100 80H140" /></g></g>}
      {scene === 'ferry' && <g {...s}><path d="M0 20H240" /><g className="cross"><path d="M40 20 50 70M16 70H84L76 86H24Z" fill="#6C8CA3" /></g><path d="M0 96q15-10 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0" /></g>}
    </svg>
  )
}

export default function Bounties() {
  const { project: i } = useUi()
  const [stage, setStage] = useState(0)
  const pr = p.projects[i]
  const pick = (n: number) => { setUi({ project: (n + p.projects.length) % p.projects.length, picked: true }); setStage(0); sfx('paper') }
  return (
    <Section place={places[3]}>
      <div className="leather p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <button className="icon-btn border border-[#7d6450] bg-ink" onClick={() => pick(i - 1)} aria-label="Previous job"><ChevronLeft aria-hidden /></button>
          <h3 className="slab text-xl">The job board</h3>
          <button className="icon-btn border border-[#7d6450] bg-ink" onClick={() => pick(i + 1)} aria-label="Next job"><ChevronRight aria-hidden /></button>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {p.projects.map((x, n) => (
            <li key={x.id}>
              <button aria-pressed={n === i} onClick={() => pick(n)} className={`paper relative flex h-full min-h-32 w-full flex-col items-center justify-center gap-2 p-3 pt-6 text-center [overflow-wrap:anywhere] ${n === i ? 'outline-4 outline-ochre' : ''}`}>
                <span aria-hidden className="absolute top-2 h-2.5 w-2.5 rounded-full bg-saddle" />
                <span className="mono">Help wanted</span>
                <span className="slab text-lg"><T>{`The ${x.name} Job`}</T></span>
                {n === i && <span className="stamp text-sm">On the table</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <article key={pr.id} className="paper fade-in mt-6 p-5 sm:p-9" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div><p className="mono"><T>{`The ${pr.name} Job`}</T></p><h3 className="slab mt-1 text-3xl"><T>{pr.name}</T></h3></div>
          <Idea scene={pr.scene} />
        </div>
        <div className="mt-6 grid gap-8 lg:grid-cols-2">
          <div>
            {isTodo(pr.screenshot)
              ? <div className="grid aspect-video place-items-center border-2 border-dashed border-saddle p-4 text-center"><T>{pr.screenshot}</T></div>
              : <img src={pr.screenshot} alt={`Screenshot of ${pr.name}`} className="aspect-video w-full border-2 border-saddle object-cover" loading="lazy" width={1280} height={720} />}
            <div className="mt-4 flex flex-wrap gap-4"><Out href={pr.live} className="btn btn-dark">Open live site</Out><Out href={pr.repo} className="btn">Read the code</Out></div>
            <h4 className="slab mt-6">Stack</h4>
            <ul className="mt-2 flex flex-wrap gap-2">{pr.stack.map((s) => <li key={s} className="mono border border-saddle px-2 py-1"><T>{s}</T></li>)}</ul>
          </div>
          <div className="space-y-4">
            <div><h4 className="slab">The problem</h4><p><T>{pr.problem}</T></p></div>
            <div><h4 className="slab">The solution</h4><p><T>{pr.solution}</T></p></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="border-t-4 border-[#3d5638] pt-2"><h4 className="slab flex items-center gap-2"><Check size={18} aria-hidden />Working today</h4><ul className="mt-1 list-square pl-5">{pr.working.map((w) => <li key={w}><T>{w}</T></li>)}</ul></div>
              <div className="border-t-4 border-dashed border-[#7d3520] pt-2"><h4 className="slab flex items-center gap-2"><Hourglass size={18} aria-hidden />Simulated or planned</h4><ul className="mt-1 list-square pl-5">{pr.planned.map((w) => <li key={w}><T>{w}</T></li>)}</ul></div>
            </div>
          </div>
        </div>
        <h4 className="slab mt-8">How it fits together</h4>
        <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {pr.architecture.map((a, n) => (
            <li key={n}><button aria-pressed={n === stage} onClick={() => setStage(n)} className={`min-h-12 w-full border-2 border-saddle px-3 py-2 text-left ${n === stage ? 'bg-saddle text-bone' : 'hover:bg-saddle/10'}`}><span className="mono mr-2">{n + 1}</span><T>{a.stage}</T></button></li>
          ))}
        </ol>
        <p className="mt-3 border-l-4 border-saddle pl-4" role="status"><T>{pr.architecture[stage].detail}</T></p>
      </article>
    </Section>
  )
}
