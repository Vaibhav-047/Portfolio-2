import { isTodo, portfolio } from '../data/portfolio'
import bundled from '../data/github-snapshot.json'

export type PrState = 'open' | 'merged' | 'closed'
export type Pr = { number: number; title: string; url: string; state: PrState; created: string; closed: string | null; body: string }
export type Ledger = { source: 'live' | 'snapshot'; sample: boolean; date: string; items: Pr[] }
type Raw = { number: number; title: string; html_url: string; state: string; created_at: string; closed_at: string | null; body: string | null; pull_request?: { merged_at: string | null } }

/** Merged only when GitHub gives a merge date; a closed pull request is never assumed merged. */
export const toPr = (r: Raw): Pr => ({
  number: r.number, title: r.title, url: r.html_url, created: r.created_at, closed: r.closed_at, body: r.body ?? '',
  state: r.pull_request?.merged_at ? 'merged' : r.state === 'open' ? 'open' : 'closed',
})
/** The issue a pull request says it answers ("Fixes: #41"), as GitHub itself reads it. */
export const issueOf = (p: Pr) => {
  const n = p.body.match(/\b(?:fix(?:es|ed)?|close[sd]?|resolve[sd]?):?\s+#(\d+)/i)?.[1]
  return n ? { number: Number(n), url: p.url.replace(/\/pull\/\d+$/, `/issues/${n}`) } : null
}
export const totals = (items: Pr[]) => ({ all: items.length, open: items.filter((p) => p.state === 'open').length, merged: items.filter((p) => p.state === 'merged').length, closed: items.filter((p) => p.state === 'closed').length })

type Config = { user: string; repo: string }
type Snapshot = { date: string; sample: boolean; items: Raw[] }
export async function loadLedger(fetcher: typeof fetch = fetch, cfg: Config = portfolio.openSource, snap: Snapshot = bundled): Promise<Ledger> {
  const configured = !isTodo(cfg.user) && !isTodo(cfg.repo)
  if (configured) {
    try {
      const raw: Raw[] = []
      for (let page = 1, total = 1; raw.length < total && page <= 10; page++) {
        const q = encodeURIComponent(`type:pr author:${cfg.user} repo:${cfg.repo}`)
        const res = await fetcher(`https://api.github.com/search/issues?q=${q}&sort=created&per_page=100&page=${page}`, { signal: AbortSignal.timeout(8000) })
        if (!res.ok) throw new Error(`GitHub ${res.status}`)
        const data = await res.json()
        if (!data.items.length) break
        raw.push(...data.items)
        total = data.total_count
      }
      return { source: 'live', sample: false, date: new Date().toISOString(), items: raw.map(toPr) }
    } catch {
      /* rate limited or offline: use the snapshot */
    }
  }
  // Sample rows are only for an unconfigured site; a real account must never show them.
  return { source: 'snapshot', sample: snap.sample && !configured, date: snap.date, items: snap.sample && configured ? [] : snap.items.map(toPr) }
}
