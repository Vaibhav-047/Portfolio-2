import { useEffect, useRef, useState } from 'react'
import { Section } from '../components/Section'
import { Dialog, Out, T } from '../components/ui'
import { places } from '../data/places'
import { contributions, taskOf } from '../data/contributions'
import { portfolio as p } from '../data/portfolio'
import { gsap, u } from '../fx/core'
import { sfx } from '../lib/audio'
import { issueOf, loadLedger, totals, type Ledger, type Pr, type PrState } from '../lib/github'
import { useStill } from '../lib/state'

const STATUS: Record<PrState, { label: string; bg: string; fg: string }> = { open: { label: 'Open', bg: '#F2EAD9', fg: '#12182a' }, merged: { label: 'Merged', bg: '#D8B15A', fg: '#12182a' }, closed: { label: 'Closed, not merged', bg: '#6b7280', fg: '#ffffff' } }
const day = (s: string) => new Date(s.length > 10 ? s : s + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
// gold seal, paper seal, broken grey seal, each also in words
const Seal = ({ state }: { state: PrState }) => (
  <span className="inline-flex items-center gap-2">
    <svg aria-hidden viewBox="0 0 40 40" className="h-8 w-8 shrink-0"><path d="M20 2 26 6 33 6 35 13 38 20 34 26 33 33 26 35 20 38 13 35 6 33 5 26 2 20 5 13 7 6 14 6Z" fill={STATUS[state].bg} stroke="#12182a" strokeWidth={1.6} />{state === 'merged' && <path d="M12 21 18 27 29 14" fill="none" stroke="#12182a" strokeWidth={4} />}{state === 'open' && <circle cx="20" cy="20" r="7" fill="none" stroke="#12182a" strokeWidth={3} />}{state === 'closed' && <path d="M22 0 17 12 24 18 16 27 21 40" fill="none" stroke="#F2EAD9" strokeWidth={4} />}</svg>
    <span className="data">{STATUS[state].label}</span>
  </span>
)
export function sourceLine(l: Ledger) {
  if (l.sample) return `Snapshot, ${day(l.date)}. Sample scrolls, not real contributions: add a GitHub repository.`
  return l.source === 'live' ? `Live from GitHub, fetched ${day(l.date)}.` : `Snapshot, ${day(l.date)}. GitHub could not be reached just now.`
}
function Roll({ n, real }: { n: number; real: boolean }) {
  const ref = useRef<HTMLSpanElement>(null), still = useStill()
  useEffect(() => {
    if (still || !real) { ref.current!.textContent = String(n); return }
    const o = { v: 0 }
    const t = gsap.to(o, { v: n, duration: 1, ease: 'power3.out', onUpdate: () => { if (ref.current) ref.current.textContent = String(Math.round(o.v)) } })
    return () => void t.kill()
  }, [n, real, still])
  return <span ref={ref} className="display block text-4xl">{n}</span>
}

export default function Archive() {
  const [ledger, setLedger] = useState<Ledger | null>(null)
  const [filter, setFilter] = useState<'all' | PrState>('all')
  const [all, setAll] = useState(false)
  const [pr, setPr] = useState<Pr | null>(null)
  const issue = pr && issueOf(pr)
  const still = useStill(), rack = useRef<HTMLUListElement>(null), push = useRef(new Map<Element, number>())
  useEffect(() => void loadLedger().then(setLedger), [])
  // spring pendulums pushed by scroll velocity and wind
  useEffect(() => {
    if (still) return
    const s = new WeakMap<Element, { a: number; v: number }>()
    let on = false
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting })
    io.observe(rack.current!)
    const step = (_t: number, ms: number) => {
      if (!on) return
      const dt = Math.min(0.04, ms / 1000)
      ;[...(rack.current?.children ?? [])].forEach((el, i) => {
        const st = s.get(el) ?? { a: 0, v: 0 }
        st.v += push.current.get(el) ?? 0
        push.current.delete(el)
        st.v += (-38 * st.a - 2.4 * st.v + u.vel * (50 + (i % 3) * 16) + (u.wind - 0.3) * 6) * dt
        st.a = Math.max(-9, Math.min(9, st.a + st.v * dt))
        s.set(el, st)
        ;(el as HTMLElement).style.transform = `rotate(${st.a.toFixed(2)}deg)`
      })
    }
    gsap.ticker.add(step)
    return () => { gsap.ticker.remove(step); io.disconnect() }
  }, [still])
  const sum = totals(ledger?.items ?? [])
  const rows = (ledger?.items ?? []).filter((r) => filter === 'all' || r.state === filter)
  const shown = all ? rows : rows.slice(0, 12)
  return (
    <Section place={places[2]}>
      <div className="paper p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6"><h3 className="display text-3xl">Pull requests</h3><p className="data">Account <T>{p.openSource.user}</T>, repository <T>{p.openSource.repo}</T></p></div>
        <p className="data mt-2" role="status">{ledger ? sourceLine(ledger) : 'Reading the scrolls…'}</p>
        <div role="group" aria-label="Filter pull requests" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(['all', 'open', 'merged', 'closed'] as const).map((f) => <button key={f} aria-pressed={filter === f} onClick={() => { setFilter(f); setAll(false); sfx('paper') }} className={`border-2 border-night px-3 py-2 text-left ${filter === f ? 'bg-night text-paper' : 'hover:bg-night/10'}`}><Roll n={sum[f]} real={!!ledger && !ledger.sample} /><span className="data">{f === 'all' ? 'All' : STATUS[f].label}</span></button>)}
        </div>
      </div>
      <div className="mt-10">
        <div aria-hidden className="h-3 bg-[#1c120c]" />
        <ul ref={rack} className="grid grid-cols-1 gap-x-6 gap-y-8 pt-0 min-[480px]:grid-cols-2 lg:grid-cols-3">
          {shown.map((r) => (
            <li key={r.number} className="origin-top" onPointerEnter={(e) => { if (!still && e.pointerType === 'mouse') push.current.set(e.currentTarget, e.movementX < 0 ? 34 : -34) }}>
              <div aria-hidden className="mx-auto h-5 w-1 bg-[#1c120c]" />
              <div className="flex min-h-52 flex-col gap-3 border-y-[18px] border-[#2b4d52] bg-paper p-4 text-night [overflow-wrap:anywhere]">
                <p className="data">{taskOf(r.title) && `Task ${taskOf(r.title)}, `}no. {r.number}, {day(r.created)}</p>
                <h4 className="head text-lg"><T>{r.title}</T></h4>
                {contributions[taskOf(r.title)] && <><p><strong>Changed.</strong> {contributions[taskOf(r.title)].changed}</p><p><strong>Why.</strong> {contributions[taskOf(r.title)].why}</p></>}
                <Seal state={r.state} />
                <div className="mt-auto flex flex-wrap gap-x-6"><Out href={r.url}>{`Pull request ${r.number}`}</Out><button className="lnk" onClick={() => { setPr(r); sfx('paper') }}>Full description</button></div>
              </div>
              <div aria-hidden className="rod" />
            </li>
          ))}
          {ledger && !rows.length && <li className="bg-night p-5">No scrolls under this heading.</li>}
        </ul>
        {rows.length > 12 && <button className="btn btn-dark mt-6" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show twelve' : `View all ${rows.length}`}</button>}
      </div>
      {pr && (
        <Dialog kind="unroll" title={`Scroll no. ${pr.number}`} onClose={() => setPr(null)} className="w-[min(640px,calc(100vw-24px))] max-h-[calc(100dvh-32px)] overflow-y-auto bg-paper text-night">
          <div className="space-y-4 p-5">
            <p className="head text-xl"><T>{pr.title}</T></p>
            <Seal state={pr.state} />
            <p className="data">Opened {day(pr.created)}{pr.closed && `. ${pr.state === 'merged' ? 'Merged' : 'Closed without merging'} ${day(pr.closed)}`}.</p>
            <p className="max-h-64 overflow-y-auto whitespace-pre-wrap [overflow-wrap:anywhere]" tabIndex={0}><T>{pr.body || 'No description on this pull request.'}</T></p>
            {pr.url && <p className="flex flex-wrap gap-x-6"><Out href={pr.url}>View on GitHub</Out>{issue && <Out href={issue.url}>{`Issue no. ${issue.number}`}</Out>}</p>}
          </div>
        </Dialog>
      )}
    </Section>
  )
}
