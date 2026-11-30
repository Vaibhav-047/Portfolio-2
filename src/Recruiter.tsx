import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, Printer } from 'lucide-react'
import { Out, T } from './components/ui'
import { contributions, taskOf } from './data/contributions'
import { portfolio as p } from './data/portfolio'
import { issueOf, loadLedger, totals, type Ledger } from './lib/github'
import { go, useSettings } from './lib/state'

const H = ({ t, children }: { t: string; children: ReactNode }) => <section className="mt-8"><h2 className="head border-b-2 border-night pb-1 text-xl">{t}</h2><div className="mt-3">{children}</div></section>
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
    <div className="recruiter min-h-svh bg-[#f6f0e2] px-4 text-night py-6 sm:px-8">
      <main className="mx-auto max-w-3xl">
        <div className="no-print flex flex-wrap justify-between gap-3">
          <a href="/" className="btn" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go('/') }}><ArrowLeft size={18} aria-hidden />Back to Kagehara</a>
          <button className="btn" onClick={() => print()}><Printer size={18} aria-hidden />Print this page</button>
        </div>
        <h1 className="display mt-8 text-4xl">{p.name.full}</h1>
        <p className="head text-lg">{p.roles.join(', ')}</p>
        <p className="mt-2"><T>{p.pitch}</T></p>
        <ul className="mt-3 flex flex-wrap gap-x-6">
          {!hideContact && <li className="flex min-h-11 items-center">{p.location}</li>}
          {!hideContact && <li><Out href={c.email.includes('[TODO') ? c.email : `mailto:${c.email}`}>{c.email}</Out></li>}
          <li className="flex min-h-11 items-center">{c.availability}</li>{([['GitHub', c.github], ['LinkedIn', c.linkedin], ['Resume', c.resume]] as const).map(([k, v]) => v && <li key={k}><Out href={v}>{k}</Out></li>)}
        </ul>
        <H t="About"><div className="space-y-3">{p.about.map((a) => <p key={a}><T>{a}</T></p>)}</div></H>
        <H t="Education"><p><strong>{p.education.degree}</strong>, {p.education.school}, {p.education.years}, expected graduation 2030</p><p>{p.education.work.text}, {p.education.work.date}. <Out href={p.education.work.url}>Verify on GitHub</Out></p></H>
        <H t="Projects">
          {p.projects.map((x) => (
            <article key={x.id} className="mb-6">
              <h3 className="head text-lg"><T>{x.name}</T></h3>
              <p><strong>Problem.</strong> <T>{x.problem}</T></p>
              <p><strong>Solution.</strong> <T>{x.solution}</T></p>
              <p><strong>Stack.</strong> <T>{x.stack.join(', ')}</T></p>
              <div><strong>Architecture.</strong><ol className="list-decimal pl-6">{x.architecture.map((a) => <li key={a.stage}><T>{`${a.stage}: ${a.detail}`}</T></li>)}</ol></div>
              <div className="grid gap-x-6 sm:grid-cols-2"><div><strong>Working today</strong><Ul items={x.working} /></div>{x.planned.length > 0 && <div><strong>Simulated or planned</strong><Ul items={x.planned} /></div>}</div>
              {x.contribution && <p><strong>My contribution.</strong> {x.contribution}</p>}
              <p className="flex flex-wrap gap-x-6"><Out href={x.live}>Live site</Out><Out href={x.repo}>Source code</Out></p>
            </article>
          ))}
        </H>
        <H t="Skills">
          {p.skills.map((g) => <div key={g.category} className="mb-4"><h3 className="head"><T>{g.category}</T></h3><ul className="list-square pl-5">{g.skills.map((s) => <li key={s.id}><strong><T>{s.name}</T></strong>: <T>{s.description}</T>{s.uses.length > 0 && ` Uses: ${s.uses.join(', ')}.`}{s.tools.length > 0 && ` Tools: ${s.tools.join(', ')}.`} <span className="flex flex-wrap gap-x-6">{s.projects.map((id) => p.projects.find((x) => x.id === id)!).map((x) => <Out key={x.id} href={x.repo}>{`${x.name}, code`}</Out>)}{s.proof.map((x) => <Out key={x.url} href={x.url}>{x.label}</Out>)}</span></li>)}</ul></div>)}
        </H>
        <H t="Open source">
          <p><T>{`${p.openSource.user}, ${p.openSource.repo}`}</T></p>
          <p role="status">{!l || !t ? 'Loading' : l.sample ? 'No contribution record yet.' : `${t.all} pull requests: ${t.merged} merged, ${t.open} open, ${t.closed} closed without merging. ${l.source === 'live' ? 'Live from GitHub' : 'Snapshot'}, ${l.date.slice(0, 10)}.`}</p>
          {l && !l.sample && <ol className="mt-3 space-y-4">{l.items.map((x) => {
            const task = taskOf(x.title), d = contributions[task]
            return <li key={x.number}><p><strong>{task && `Task ${task}. `}</strong><Out href={x.url}>{x.title}</Out> ({x.state === 'closed' ? 'closed, not merged' : x.state}{issueOf(x) && `, issue #${issueOf(x)!.number}`})</p>{d && <><p><strong>Changed.</strong> {d.changed}</p><p><strong>Why.</strong> {d.why}</p></>}</li>
          })}</ol>}
        </H>
        {p.secret && <H t="One more thing"><p><T>{p.secret}</T></p></H>}
      </main>
    </div>
  )
}
