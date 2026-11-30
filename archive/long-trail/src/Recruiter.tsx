import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, Printer } from 'lucide-react'
import { Out, T } from './components/ui'
import { portfolio as p } from './data/portfolio'
import { loadLedger, totals, type Ledger } from './lib/github'
import { go, useSettings } from './lib/state'

const H = ({ t, children }: { t: string; children: ReactNode }) => <section className="mt-8"><h2 className="slab border-b-2 border-saddle pb-1 text-xl">{t}</h2><div className="mt-3">{children}</div></section>
const Ul = ({ items }: { items: string[] }) => <ul className="list-square pl-5">{items.map((s) => <li key={s}><T>{s}</T></li>)}</ul>

export default function Recruiter() {
  const { hideContact } = useSettings()
  const [l, setL] = useState<Ledger | null>(null)
  const c = p.contact
  useEffect(() => {
    document.title = `${p.name.full} | Recruiter Mode`
    window.scrollTo(0, 0)
    void loadLedger().then(setL)
  }, [])
  const t = l && totals(l.items)
  return (
    <div className="recruiter paper min-h-svh border-0 px-4 py-6 sm:px-8">
      <main className="mx-auto max-w-3xl">
        <div className="no-print flex flex-wrap justify-between gap-3">
          <a href="/" className="btn" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go('/') }}><ArrowLeft size={18} aria-hidden />Back to the trail</a>
          <button className="btn" onClick={() => print()}><Printer size={18} aria-hidden />Print this page</button>
        </div>
        <h1 className="slab mt-8 text-4xl">{p.name.full}</h1>
        <p className="slab text-lg">{p.roles.join(', ')}</p>
        <p className="mt-2"><T>{p.pitch}</T></p>
        <ul className="mt-3 flex flex-wrap gap-x-6">
          {!hideContact && <li className="flex min-h-11 items-center">{p.location}</li>}
          {!hideContact && <li><Out href={c.email.includes('[TODO') ? c.email : `mailto:${c.email}`}>{c.email}</Out></li>}
          <li><Out href={c.github}>GitHub</Out></li><li><Out href={c.linkedin}>LinkedIn</Out></li><li><Out href={c.resume}>Resume</Out></li>
        </ul>
        <H t="Education"><p><strong>{p.education.degree}</strong>, {p.education.school}, {p.education.years}</p></H>
        <H t="Projects">
          {p.projects.map((x) => (
            <article key={x.id} className="mb-6">
              <h3 className="slab text-lg"><T>{x.name}</T></h3>
              <p><strong>Problem.</strong> <T>{x.problem}</T></p>
              <p><strong>Solution.</strong> <T>{x.solution}</T></p>
              <p><strong>Stack.</strong> <T>{x.stack.join(', ')}</T></p>
              <div><strong>Architecture.</strong><ol className="list-decimal pl-6">{x.architecture.map((a) => <li key={a.stage}><T>{`${a.stage}: ${a.detail}`}</T></li>)}</ol></div>
              <div className="grid gap-x-6 sm:grid-cols-2"><div><strong>Working today</strong><Ul items={x.working} /></div><div><strong>Simulated or planned</strong><Ul items={x.planned} /></div></div>
              <p className="flex flex-wrap gap-x-6"><Out href={x.live}>Live site</Out><Out href={x.repo}>Code</Out></p>
            </article>
          ))}
        </H>
        <H t="Skills">
          {p.skills.map((g) => <div key={g.category} className="mb-4"><h3 className="slab"><T>{g.category}</T></h3><ul className="list-square pl-5">{g.skills.map((s) => <li key={s.id}><strong><T>{s.name}</T></strong>: <T>{s.description}</T> Uses: <T>{s.uses.join(', ')}</T>. Tools: <T>{s.tools.join(', ')}</T>. Projects: <T>{s.projects.map((id) => p.projects.find((x) => x.id === id)!.name).join(', ')}</T>.</li>)}</ul></div>)}
        </H>
        <H t="Open source">
          <p><T>{`${p.openSource.user}, ${p.openSource.repo}`}</T></p>
          <p role="status">{!l || !t ? 'Loading…' : l.sample ? 'No contribution record yet.' : `${t.all} pull requests: ${t.merged} merged, ${t.open} open, ${t.closed} closed without merging. ${l.source === 'live' ? 'Live from GitHub' : 'Snapshot'}, ${l.date.slice(0, 10)}.`}</p>
          {l && !l.sample && <ul className="list-square pl-5">{l.items.map((x) => <li key={x.number}><Out href={x.url}>{x.title}</Out> ({x.state === 'closed' ? 'closed, not merged' : x.state})</li>)}</ul>}
        </H>
        <H t="About"><div className="space-y-3">{p.about.map((a) => <p key={a}><T>{a}</T></p>)}</div></H>
        <H t="Journey"><ul className="space-y-2">{p.journey.map((j) => <li key={j.date}><strong><T>{j.date}</T></strong> <T>{j.title}</T>. <T>{j.text}</T></li>)}</ul></H>
        <H t="Clubs and achievements"><Ul items={p.clubs} /></H>
      </main>
    </div>
  )
}
