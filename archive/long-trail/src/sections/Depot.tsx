import { CircleDot, GitMerge, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Section } from '../components/Section'
import { Dialog, Out, SHEET, T } from '../components/ui'
import { places } from '../data/places'
import { portfolio as p } from '../data/portfolio'
import { loadLedger, totals, type Ledger, type Pr, type PrState } from '../lib/github'
import { sfx } from '../lib/audio'

const STATUS = { open: { label: 'Open', Icon: CircleDot, bg: '#2f4a5c' }, merged: { label: 'Merged', Icon: GitMerge, bg: '#3d5638' }, closed: { label: 'Closed, not merged', Icon: XCircle, bg: '#7d3520' } }
const day = (s: string) => new Date(s.length > 10 ? s : s + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const Badge = ({ state }: { state: PrState }) => {
  const { label, Icon, bg } = STATUS[state]
  return <span className="mono inline-flex items-center gap-1.5 px-2 py-0.5 text-bone" style={{ background: bg }}><Icon size={15} aria-hidden />{label}</span>
}
export function sourceLine(l: Ledger) {
  if (l.sample) return `Snapshot, ${day(l.date)}. Sample rows, not real contributions: add a GitHub username and repository.`
  return l.source === 'live' ? `Live from GitHub, fetched ${day(l.date)}.` : `Snapshot, ${day(l.date)}. GitHub could not be reached just now.`
}

export default function Depot() {
  const [ledger, setLedger] = useState<Ledger | null>(null)
  const [filter, setFilter] = useState<'all' | PrState>('all')
  const [all, setAll] = useState(false)
  const [pr, setPr] = useState<Pr | null>(null)
  useEffect(() => void loadLedger().then(setLedger), [])
  const sum = totals(ledger?.items ?? [])
  const rows = (ledger?.items ?? []).filter((r) => filter === 'all' || r.state === filter)
  const shown = all ? rows : rows.slice(0, 6)
  return (
    <Section place={places[2]}>
      <div className="paper p-5 sm:p-9">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <h3 className="slab text-2xl">Freight ledger</h3>
          <p className="mono">Account <T>{p.openSource.user}</T>, line <T>{p.openSource.repo}</T></p>
        </div>
        <p className="mono mt-2" role="status">{ledger ? sourceLine(ledger) : 'Reading the ledger…'}</p>
        <div role="group" aria-label="Filter contributions" className="mt-5 grid grid-cols-2 border-2 border-saddle sm:grid-cols-4">
          {(['all', 'open', 'merged', 'closed'] as const).map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => { setFilter(f); setAll(false); sfx('paper') }} className={`border border-saddle/50 px-3 py-3 text-left ${filter === f ? 'bg-saddle text-bone' : 'hover:bg-saddle/10'}`}>
              <span className="slab block text-3xl">{sum[f]}</span>
              <span className="mono">{f === 'all' ? 'All' : STATUS[f].label}</span>
            </button>
          ))}
        </div>
        <ul className="mt-4 min-h-40">
          {shown.map((r) => (
            <li key={r.number} className="border-b border-saddle/40">
              <button onClick={() => { setPr(r); sfx('paper') }} className="grid min-h-14 w-full grid-cols-[3.2rem_1fr] items-center gap-x-3 gap-y-1 py-2 text-left hover:bg-saddle/10 sm:grid-cols-[4rem_1fr_13rem_7rem]">
                <span className="mono">No. {r.number}</span><span className="[overflow-wrap:anywhere]"><T>{r.title}</T></span>
                <span className="col-start-2 sm:col-auto"><Badge state={r.state} /></span><span className="mono col-start-2 sm:col-auto sm:text-right">{day(r.created)}</span>
              </button>
            </li>
          ))}
          {ledger && !rows.length && <li className="py-6">No freight under this heading.</li>}
        </ul>
        {rows.length > 6 && <button className="btn mt-5" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show six' : `View all ${rows.length}`}</button>}
      </div>
      {pr && (
        <Dialog title={`Freight no. ${pr.number}`} onClose={() => setPr(null)} className={SHEET}>
          <div className="space-y-4 p-5">
            <p className="slab text-xl"><T>{pr.title}</T></p>
            <Badge state={pr.state} />
            <p className="mono">Opened {day(pr.created)}{pr.closed && `. ${pr.state === 'merged' ? 'Merged' : 'Closed without merging'} ${day(pr.closed)}`}.</p>
            <p className="max-h-64 overflow-y-auto whitespace-pre-wrap [overflow-wrap:anywhere]" tabIndex={0}><T>{pr.body || 'No description on this pull request.'}</T></p>
            {pr.url && <Out href={pr.url}>View on GitHub</Out>}
          </div>
        </Dialog>
      )}
    </Section>
  )
}
