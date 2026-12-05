import { beforeEach, describe, expect, it, vi } from 'vitest'
import { contributions, taskOf } from '../data/contributions'
import snapshot from '../data/github-snapshot.json'
import { portfolio, publish } from '../data/portfolio'
import { answer, NO_RECORD, suggested } from './faq'
import { command } from './command'
import scores from '../ridges/scores.json'
import { pieces, REPLY } from '../bridge/reply'
import { makeRope, stepRope } from './rope'
import { afterAttack, afterStrike, judge, MAX_HITS, newDuel } from './duel'
import { issueOf, loadLedger, toPr, totals } from './github'

describe('Archivist', () => {
  it('answers from the record', () => {
    expect(answer('What do they study?')).toContain('Newton School Of Technology')
    expect(answer('Who is this?')).toContain('Vaibhav Tripathi')
    expect(answer('Where are they based?')).toContain('Khalilabad')
    expect(answer('Are they available?')).toBe('Available for freelance')
  })
  it('admits what it does not know', () => {
    for (const q of ['What is their salary?', 'who is the mayor of Paris', 'do they like cheese', '', '???']) expect(answer(q)).toBe(NO_RECORD)
  })
  it('never repeats a TODO placeholder', () => {
    for (const q of [...suggested, 'email', 'github', 'resume', 'projects', 'skills', 'about', 'journey']) expect(answer(q)).not.toContain('TODO')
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
  it('finds the issue a pull request answers', () => {
    const pr = (body: string) => toPr({ ...raw(64, 'open', null), html_url: 'https://github.com/a/b/pull/64', body } as never)
    expect(issueOf(pr('### Related Issue\nFixes: #41'))).toEqual({ number: 41, url: 'https://github.com/a/b/issues/41' })
    expect(issueOf(pr('prefixes #3, see #9'))).toBeNull()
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
    const sample = { date: '2026-01-01', sample: true, items: [raw(1, 'open', null)] }
    const fail = vi.fn(async () => { throw new Error('x') })
    expect((await loadLedger(fail as typeof fetch, cfg, sample)).items).toEqual([])
    fail.mockClear()
    const l = await loadLedger(fail as typeof fetch, { user: '[TODO: u]', repo: '[TODO: r]' }, sample)
    expect(l.sample).toBe(true)
    expect(fail).not.toHaveBeenCalled()
  })
})

describe('recorded PERPLEX scores', () => {
  it('agree with themselves: the sea is the mean surprise and perplexity is e to that', () => {
    for (const s of scores.sentences) {
      const mean = s.tokens.reduce((a, t) => a + t.h, 0) / s.tokens.length
      expect(mean).toBeCloseTo(s.mean, 3)
      expect(Math.log(s.perplexity)).toBeCloseTo(mean, 3)
      expect(s.tokens.length).toBeLessThanOrEqual(16)
    }
  })
})

describe('lantern bridge replay', () => {
  it('keeps every character, in order, and leaves gaps only after long pauses', () => {
    const p = pieces()
    expect(p.map((x) => x.text).join('')).toBe(REPLY)
    for (let i = 1; i < p.length; i++) expect(p[i].at).toBeGreaterThan(p[i - 1].at)
    for (let i = 0; i < p.length - 1; i++) expect(p[i].gap).toBe(p[i + 1].at - p[i].at > 300)
    expect(p.length).toBeLessThanOrEqual(128)
  })
})

describe('world commands', () => {
  it('matches, refuses danger first, and admits the unknown', () => {
    expect(command('Make it SNOW please').act).toBe('snow')
    expect(command('call the birds').act).toBe('birds')
    expect(command('bring the night').act).toBe('night')
    expect(command('delete the moon')).toMatchObject({ act: null, say: expect.stringContaining('Blocked') })
    expect(command('order a pizza').act).toBeNull()
  })
})

describe('published content', () => {
  it('has no placeholder left, and drops what cannot stand alone', () => {
    expect(JSON.stringify(portfolio)).not.toContain('TODO')
    const x = portfolio.projects[0]
    const p = publish({ ...portfolio, projects: [x, { ...x, id: 'gone', problem: '[TODO: problem]' }], skills: [{ category: 'C', skills: [{ ...portfolio.skills[0].skills[0], projects: [x.id, 'gone'] }] }] })
    expect(p.projects).toHaveLength(1)
    expect(p.skills[0].skills[0].projects).toEqual([x.id])
  })
  it('links every skill to code, and explains every pull request', () => {
    for (const k of portfolio.skills.flatMap((g) => g.skills)) expect(k.projects.length + k.proof.length).toBeGreaterThan(0)
    for (const i of snapshot.items) expect(contributions[taskOf(i.title)], i.title).toBeDefined()
  })
})

describe('rope', () => {
  const run = (n: number, length: number, tip: { x: number; y: number } | null, r = makeRope(22, 0, 0)) => { for (let i = 0; i < n; i++) stepRope(r, { x: 0, y: 0 }, tip, length, 2600, 1 / 120); return r }
  it('sags when slack, straightens when taut, and falls when cut', () => {
    const sag = (r: ReturnType<typeof makeRope>) => Math.max(...r.map((p) => p.y))
    const slack = run(240, 520, { x: 400, y: 0 }), depth = sag(slack)
    expect(depth).toBeGreaterThan(60)
    const taut = run(240, 396, { x: 400, y: 0 }, slack)
    expect(sag(taut)).toBeLessThan(30)
    expect(taut.at(-1)).toMatchObject({ x: 400, y: 0 })
    expect(run(120, 396, null, taut).at(-1)!.y).toBeGreaterThan(100)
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
    expect(JSON.parse(mem.get('qb.visited')!)).toEqual([])
  })
  it('works when storage throws or is corrupt', async () => {
    mem.set('qb.visited', '{bad')
    expect((await import('./state')).visited.get()).toEqual([])
    vi.resetModules()
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error() }, setItem: () => { throw new Error() } })
    const s = await import('./state')
    s.markVisited('archive')
    expect(s.visited.get()).toEqual(['archive'])
  })
})

describe('deflect timing', () => {
  it('judges around the moment the blade lands', () => {
    expect(judge(1000, 1000, 'normal')).toBe('clean')
    expect(judge(925, 1000, 'normal')).toBe('clean')
    expect(judge(924, 1000, 'normal')).toBe('deflect')
    expect(judge(1140, 1000, 'normal')).toBe('deflect')
    expect(judge(1141, 1000, 'normal')).toBe('miss')
    expect(judge(859, 1000, 'normal')).toBe('early')
    expect(judge(null, 1000, 'normal')).toBe('miss')
  })
  it('widens in practice', () => {
    expect(judge(1200, 1000, 'practice')).toBe('deflect')
    expect(judge(1200, 1000, 'normal')).toBe('miss')
  })
  it('breaks, then needs a finishing attack; counts clean streaks; loses after too many hits', () => {
    let d = newDuel()
    for (let i = 0; i < 3; i++) d = afterStrike(d, 'clean')
    expect(d.streak).toBe(3)
    expect(afterStrike(d, 'deflect').streak).toBe(0)
    for (let i = 0; i < 40 && d.state === 'fight'; i++) d = afterStrike(d, 'clean')
    expect(d.state).toBe('broken')
    expect(afterAttack(d, false).state).toBe('won')
    let l = newDuel()
    for (let i = 0; i < MAX_HITS; i++) l = afterStrike(l, 'miss')
    expect(l.state).toBe('lost')
    expect(afterAttack(newDuel(), false).balance).toBe(0)
    expect(afterAttack(newDuel(), true).balance).toBeGreaterThan(0)
  })
})
