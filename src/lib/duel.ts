// Pure duel rules, kept apart from drawing so timing can be tested.
export const WINDOWS = { normal: { clean: 75, deflect: 140 }, practice: { clean: 130, deflect: 260 } }
export type Mode = keyof typeof WINDOWS
export type Verdict = 'clean' | 'deflect' | 'early' | 'miss'

/** Compares a deflect press with the moment the blade lands (ms). A null press means no deflect at all. */
export function judge(press: number | null, impact: number, mode: Mode): Verdict {
  if (press === null) return 'miss'
  const d = press - impact, w = WINDOWS[mode]
  if (Math.abs(d) <= w.clean) return 'clean'
  if (Math.abs(d) <= w.deflect) return 'deflect'
  return d < 0 ? 'early' : 'miss'
}

export type Duel = { balance: number; hits: number; streak: number; state: 'fight' | 'broken' | 'won' | 'lost' }
export const MAX_HITS = 6
export const newDuel = (): Duel => ({ balance: 0, hits: 0, streak: 0, state: 'fight' })
export const afterStrike = (d: Duel, v: Verdict): Duel => {
  if (d.state !== 'fight') return d
  if (v === 'clean' || v === 'deflect') {
    const balance = Math.min(1, d.balance + (v === 'clean' ? 0.05 : 0.036))
    return { ...d, balance, streak: v === 'clean' ? d.streak + 1 : 0, state: balance >= 1 ? 'broken' : 'fight' }
  }
  const hits = d.hits + 1
  return { ...d, hits, streak: 0, state: hits >= MAX_HITS ? 'lost' : 'fight' }
}
/** An attack counts only in the opening after a strike; into a wind-up it is turned aside for nothing. */
export const afterAttack = (d: Duel, open: boolean): Duel => {
  if (d.state === 'broken') return { ...d, state: 'won' }
  if (d.state !== 'fight' || !open) return d
  const balance = Math.min(1, d.balance + 0.025)
  return { ...d, balance, state: balance >= 1 ? 'broken' : 'fight' }
}
