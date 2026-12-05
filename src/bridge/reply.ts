// A simulated SYNAPSE reply. No Groq call is made: the words are written from the SYNAPSE README and the timing is invented.
export const QUESTION = 'What is SYNAPSE?'
export const REPLY = 'SYNAPSE is a one-page playground for language models hosted on Groq. Every reply shows what the call cost: the tokens in, the reasoning and the answer; the time to the first token, the total time and the speed; and how much of this minute\'s quota is left. Your API key stays in the browser tab and is sent only to Groq. The reply is drawn as a live signal, and model output is never rendered as HTML.'
export type Piece = { text: string; at: number; gap: boolean }
const rnd = (i: number) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x) }
/** Splits the reply into token-sized pieces with arrival times in ms. A pause longer than 300 ms leaves a gap, as in SYNAPSE. */
export function pieces(text = REPLY, first = 420): Piece[] {
  const words = text.match(/\s*\S+/g) ?? []
  const out: Piece[] = []
  let t = first
  words.forEach((w) => {
    const chunks = w.trim().length > 7 ? w.match(/\s*[^\s]{1,5}/g)! : [w]
    chunks.forEach((c) => {
      const end = /[.:;]$/.test(c) ? 380 + rnd(out.length) * 140 : /,$/.test(c) ? 170 : 0
      out.push({ text: c, at: Math.round(t), gap: false })
      t += 34 + rnd(out.length + 7) * 30 + end
      if (end > 300) out[out.length - 1].gap = true
    })
  })
  return out
}
