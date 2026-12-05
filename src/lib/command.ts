export type Act = 'snow' | 'rain' | 'leaves' | 'clear' | 'night' | 'dawn' | 'dusk' | 'birds' | 'bell'
export type Reply = { act: Act | null; say: string }
const ACTS: [Act, RegExp, string][] = [
  ['snow', /\b(snow|winter|blizzard)\w*/, 'Snow it is.'],
  ['rain', /\b(rain|storm|wet)\w*/, 'Here comes the rain.'],
  ['leaves', /\b(leaf|leaves|autumn|maple)\b/, 'The maples let go.'],
  ['birds', /\b(birds?|crows?|flock)\b/, 'They heard you.'],
  ['bell', /\b(bell|ring|chime)\b/, 'Listen.'],
  ['dawn', /\b(dawn|morning|sunrise)\b/, 'Dawn over the opening valley.'],
  ['dusk', /\b(dusk|evening|sunset)\b/, 'Dusk over the opening valley.'],
  ['night', /\b(night|dark|moon)\b/, 'Night over the opening valley.'],
  ['clear', /\b(clear|stop|calm|reset|normal)\b/, 'The sky clears.'],
]
/** A fixed list of commands, in the spirit of Supremo AI: match the request, and refuse what is dangerous. */
export function command(text: string): Reply {
  const t = text.toLowerCase()
  if (/\b(delete|destroy|rm|format|erase|wipe|shutdown|hack|sudo)\b/.test(t)) return { act: null, say: 'Blocked. Dangerous commands are refused, as they are in Supremo AI.' }
  for (const [act, re, say] of ACTS) if (re.test(t)) return { act, say }
  return { act: null, say: 'I do not know that one. Try "make it snow" or "call the birds".' }
}
