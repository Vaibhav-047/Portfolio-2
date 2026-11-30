import { Copy, Mail, MessageCircleQuestion } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Section } from '../components/Section'
import { Out, Pic, T } from '../components/ui'
import { places } from '../data/places'
import { isTodo, portfolio as p } from '../data/portfolio'
import { reduced, setUi, useSettings } from '../lib/state'
import { sfx } from '../lib/audio'

const DONE = 'ADDRESS COPIED STOP READY TO PASTE STOP', FAIL = 'COULD NOT COPY STOP SELECT THE ADDRESS ABOVE STOP'
export default function Telegraph() {
  const { hideContact } = useSettings()
  const c = p.contact
  const [msg, setMsg] = useState('')
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!msg || n >= msg.length) return
    const t = setTimeout(() => { setN(reduced() ? msg.length : n + 1); sfx('key') }, 35)
    return () => clearTimeout(t)
  }, [msg, n])
  const copy = async () => {
    let m = DONE
    try { await navigator.clipboard.writeText(c.email) } catch { m = FAIL }
    setN(0); setMsg(m)
  }
  return (
    <>
      <Section place={places[5]}>
        <svg viewBox="0 0 1000 60" aria-hidden className="mb-4 w-full overflow-hidden">
          {[60, 350, 650, 940].map((x) => <path key={x} d={`M${x} 60V8M${x - 22} 16H${x + 22}`} stroke="#1C1512" strokeWidth={7} />)}
          <path d="M0 18H1000" stroke="#1C1512" strokeWidth={3} />
          {[0, 1.5, 3].map((d) => <circle key={d} className="pulse-dot" style={{ animationDelay: `-${d}s` }} cx="0" cy="18" r="7" fill="#f3c06a" />)}
        </svg>
        <div className="paper mx-auto max-w-3xl p-6 font-mono sm:p-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="slab text-2xl">Amber Territory Telegraph</h3><p className="mono">Form 6</p></div>
          <hr className="rule my-4" />
          <dl className="grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-1 text-[.95rem]">
            <dt>To</dt><dd>{p.name.full}</dd>
            {!hideContact && <><dt>Station</dt><dd>{p.location}</dd><dt>Wire</dt><dd className="[overflow-wrap:anywhere]"><T>{c.email}</T></dd></>}
            <dt>GitHub</dt><dd><Out href={c.github}>{c.github.replace('https://', '')}</Out></dd>
            <dt>LinkedIn</dt><dd><Out href={c.linkedin}>{c.linkedin.replace('https://', '')}</Out></dd>
            <dt>Resume</dt><dd><Out href={c.resume}>Open resume</Out></dd>
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            {!hideContact && <>
              <button className="btn btn-dark" disabled={isTodo(c.email)} onClick={copy}><Copy size={18} aria-hidden />Copy email</button>
              {isTodo(c.email) ? <span className="btn opacity-70" aria-disabled="true"><Mail size={18} aria-hidden />Write an email (address missing)</span> : <a className="btn" href={`mailto:${c.email}`}><Mail size={18} aria-hidden />Write an email</a>}
            </>}
            <button className="btn" onClick={() => setUi({ dialog: 'postmaster' })}><MessageCircleQuestion size={18} aria-hidden />Ask the Postmaster</button>
          </div>
          <p aria-hidden className="mt-4 min-h-7">{msg.slice(0, n)}</p>
          <p className="sr-only" role="status">{msg}</p>
        </div>
      </Section>
      <section aria-label="The end of the trail" className="relative z-10 grid min-h-[80svh] place-items-start overflow-hidden bg-ink">
        <Pic name="farewell" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-b from-ink/85 via-ink/10 to-ink/50" aria-hidden />
        <p className="display relative w-full px-4 pt-16 text-center text-[clamp(1.5rem,4.5vw,3.5rem)]">EVERY TRAIL STARTS WITH A FIRST STEP.</p>
      </section>
    </>
  )
}
