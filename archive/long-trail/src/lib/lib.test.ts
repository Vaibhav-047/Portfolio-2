import { beforeEach, describe, expect, it, vi } from 'vitest'
import { portfolio } from '../data/portfolio'
import { answer, NO_RECORD, suggested } from './faq'
import { loadLedger, totals } from './github'

describe('Postmaster', () => {
  it('answers from the record', () => {
    expect(answer('What do they study?')).toContain('Newton School Of Technology')
    expect(answer('Who is this?')).toContain('Vaibhav Tripathi')
    expect(answer('Where are they based?')).toContain('Khalilabad')
  })
  it('admits what it does not know', () => {
    for (const q of ['What is their salary?', 'who is the mayor of Paris', 'do they like cheese', '', '???']) expect(answer(q)).toBe(NO_RECORD)
  })
  it('never repeats a TODO placeholder', () => {
    for (const q of [...suggested, 'email', 'github', 'resume', 'projects', 'skills', 'clubs', 'about', 'journey']) expect(answer(q)).not.toContain('TODO')
  })
  it('uses real content once filled in, and respects hidden contact', () => {
    const data = { ...portfolio, contact: { ...portfolio.contact, email: 'a@example.test' } }
    expect(answer('How do I get in touch?', false, data)).toBe('a@example.test')
    expect(answer('How do I get in touch?', true, data)).not.toContain('@')
  })
})

describe('GitHub ledger', () => {
  const cfg = { user: 'someone', repo: 'a/b' }
  const raw = (number: number, state: string, merged: string | null) => ({ number, title: 't', html_url: 'u', state, created_at: '2026-01-01', closed_at: null, body: null, pull_request: { merged_at: merged } })
  const ok = (items: unknown[]) => (async () => new Response(JSON.stringify({ total_count: items.length, items }))) as typeof fetch
  it('separates merged from closed', async () => {
    const l = await loadLedger(ok([raw(1, 'open', null), raw(2, 'closed', '2026-01-02'), raw(3, 'closed', null)]), cfg)
    expect(l.source).toBe('live')
    expect(totals(l.items)).toEqual({ all: 3, open: 1, merged: 1, closed: 1 })
  })
  it('falls back to the snapshot when rate limited or offline', async () => {
    const snap = { date: '2026-02-02', sample: false, items: [raw(9, 'closed', null)] }
    for (const f of [async () => new Response('', { status: 403 }), async () => { throw new Error('offline') }]) {
      const l = await loadLedger(f as typeof fetch, cfg, snap)
      expect(l).toMatchObject({ source: 'snapshot', date: '2026-02-02', sample: false })
      expect(l.items[0].state).toBe('closed')
    }
  })
  it('never shows sample rows for a real account, and never calls GitHub without one', async () => {
    const fail = vi.fn(async () => { throw new Error('x') })
    expect((await loadLedger(fail as typeof fetch, cfg)).items).toEqual([])
    fail.mockClear()
    const l = await loadLedger(fail as typeof fetch, { user: '[TODO: u]', repo: '[TODO: r]' })
    expect(l.sample).toBe(true)
    expect(fail).not.toHaveBeenCalled()
  })
})

describe('visited places', () => {
  const mem = new Map<string, string>()
  beforeEach(() => {
    vi.resetModules()
    mem.clear()
    vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v) })
  })
  it('survives a reload without duplicates and resets', async () => {
    const a = await import('./state')
    a.markVisited('forge'); a.markVisited('forge'); a.markVisited('nowhere')
    vi.resetModules()
    const b = await import('./state')
    expect(b.visited.get()).toEqual(['forge'])
    b.resetExploration()
    expect(JSON.parse(mem.get('lt.visited')!)).toEqual([])
  })
  it('works when storage throws or is corrupt', async () => {
    mem.set('lt.visited', '{bad')
    expect((await import('./state')).visited.get()).toEqual([])
    vi.resetModules()
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error() }, setItem: () => { throw new Error() } })
    const s = await import('./state')
    s.markVisited('depot')
    expect(s.visited.get()).toEqual(['depot'])
  })
})
