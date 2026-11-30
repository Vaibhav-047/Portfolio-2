import { Copy, Flame, Mail, MessageCircleQuestion } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Section } from '../components/Section'
import { Out, T } from '../components/ui'
import { places } from '../data/places'
import { isTodo, portfolio as p } from '../data/portfolio'
import { burst, cut, gsap } from '../fx/core'
import { sfx } from '../lib/audio'
import { setUi, useSettings, useStill, useUi } from '../lib/state'

export default function Tower() {
  const { hideContact } = useSettings(), { beacon } = useUi(), still = useStill()
  const c = p.contact
  const [open, setOpen] = useState(false)
  const [msg, setMsg] = useState('')
  const letter = useRef<HTMLDivElement>(null), stamp = useRef<HTMLSpanElement>(null)
  const shown = open || still
  const breakWax = (e: React.MouseEvent) => { burst(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 'leaf', 12); sfx('stamp'); setOpen(true); requestAnimationFrame(() => letter.current?.focus({ preventScroll: true })) }
  useEffect(() => { if (open && !still) { const t = gsap.fromTo(letter.current, { clipPath: 'inset(0 0 80% 0)' }, { clipPath: 'inset(-12px -12px -12px -12px)', duration: 0.8, ease: 'settle', clearProps: 'clipPath' }); return () => void t.progress(1).kill() } }, [open, still])
  const copy = async () => {
    try { await navigator.clipboard.writeText(c.email); setMsg('Address copied. It is ready to paste.') } catch { setMsg('Could not copy. Select the address above instead.') }
    sfx('stamp')
  }
  useEffect(() => { if (msg && stamp.current && !still) gsap.fromTo(stamp.current, { scale: 2.2, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.11, ease: 'strike' }) }, [msg, still])
  return (
    <>
      <Section place={places[5]}>
        <div className="mb-6 text-center">
          <button className="btn btn-gold" aria-pressed={beacon} onClick={() => { setUi({ beacon: !beacon }); sfx('draw') }}><Flame size={18} aria-hidden />{beacon ? 'Put out the beacon' : 'Light the beacon'}</button>
          <p className="sr-only" role="status">{beacon ? 'The storm has cleared. The sky is full of stars.' : ''}</p>
        </div>
        {!shown ? (
          <div className="paper mx-auto grid max-w-3xl place-items-center p-10 text-center">
            <p className="display text-3xl">A letter, sealed</p>
            <p className="mt-2">Contact details are inside.</p>
            <button onClick={breakWax} className="btn mt-5 border-0 bg-[#b23a24] text-paper">Break the seal</button>
          </div>
        ) : (
          <div ref={letter} tabIndex={-1} className="paper mx-auto max-w-3xl p-6 outline-none sm:p-10">
            <h3 className="display text-3xl">Send word to {p.name.first}</h3>
            <hr className="gold-rule my-3" />
            <dl className="grid grid-cols-[auto_1fr] items-center gap-x-5 gap-y-1">
              {!hideContact && <><dt className="head">Place</dt><dd>{p.location}</dd><dt className="head">Email</dt><dd className="[overflow-wrap:anywhere]"><T>{c.email}</T></dd></>}
              <dt className="head">Work</dt><dd>{c.availability}</dd>
              <dt className="head">GitHub</dt><dd><Out href={c.github}>{c.github.replace('https://', '')}</Out></dd>
              {c.linkedin && <><dt className="head">LinkedIn</dt><dd><Out href={c.linkedin}>{c.linkedin.replace('https://', '')}</Out></dd></>}
              {c.resume && <><dt className="head">Resume</dt><dd><Out href={c.resume}>Open resume</Out></dd></>}
            </dl>
            <div className="mt-5 flex flex-wrap gap-3">
              {!hideContact && <>
                <button className="btn btn-dark" disabled={isTodo(c.email)} onClick={copy}><Copy size={18} aria-hidden />Copy email</button>
                {isTodo(c.email) ? <span className="btn"><Mail size={18} aria-hidden />Write an email (address missing)</span> : <a className="btn" href={`mailto:${c.email}`}><Mail size={18} aria-hidden />Write an email</a>}
              </>}
              <button className="btn" onClick={() => setUi({ dialog: 'archivist' })}><MessageCircleQuestion size={18} aria-hidden />Ask the Archivist</button>
            </div>
            <p role="status" className="mt-4 min-h-8">{msg && <span ref={stamp} className="head inline-block -rotate-2 border-4 border-double border-[#8e2a1a] px-3 text-[#8e2a1a]">{msg}</span>}</p>
          </div>
        )}
      </Section>
      <Finale />
    </>
  )
}

/** The figure leaps, one last cut, and the painting rolls shut on the closing line. */
function Finale() {
  const root = useRef<HTMLElement>(null), still = useStill()
  useEffect(() => {
    if (still) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true })
      tl.fromTo('[data-leaper]', { x: 0, y: 0, rotation: 0 }, { keyframes: { x: ['0%', '120%', '520%', '980%'], y: ['0%', '24%', '-190%', '-20%'], rotation: [0, 4, -10, 16], easeEach: 'sine.inOut' }, duration: 1.5 })
        .add(() => void cut(), 1.1)
        .to('[data-leaper]', { opacity: 0, duration: 0.2 }, 1.35)
        .fromTo('[data-shut="t"]', { yPercent: -100 }, { yPercent: 0, duration: 1.3, ease: 'settle' }, 1.7)
        .fromTo('[data-shut="b"]', { yPercent: 100 }, { yPercent: 0, duration: 1.3, ease: 'settle' }, 1.7)
        .fromTo('[data-close]', { opacity: 0 }, { opacity: 1, duration: 0.9 }, 2.1)
      gsap.set('[data-close]', { opacity: 0 }); gsap.set('[data-shut="t"]', { yPercent: -100 }); gsap.set('[data-shut="b"]', { yPercent: 100 })
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { tl.play(); io.disconnect() } }, { threshold: 0.75 })
      io.observe(root.current!)
      return () => io.disconnect()
    }, root.current!)
    return () => ctx.revert()
  }, [still])
  return (
    <section ref={root} id="finale" data-section="finale" aria-label="The end of the path" className="relative h-svh overflow-hidden">
      <svg data-leaper aria-hidden viewBox="0 0 120 160" className="absolute bottom-[18%] left-[14%] h-36 w-28 overflow-visible"><path d="M22 150C14 108 18 70 36 46 30 22 40 8 54 8 70 8 78 24 70 46 92 70 98 108 92 150L78 138 66 152 54 138 40 152Z" fill="#05080f" /><path d="M36 46Q54 56 72 46L76 59Q54 69 32 59Z" fill="#E2583E" /><path d="M38 52C12 40 -4 60 -44 46 -22 70 10 70 36 62Z" fill="#E2583E" /></svg>
      <div data-shut="t" aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-[#eadfc7] bg-[url(/art/grain.webp)]"><div className="absolute inset-x-0 bottom-0 h-1.5 bg-[#1c120c]" /></div>
      <div data-shut="b" aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-[#eadfc7] bg-[url(/art/grain.webp)]"><div className="absolute inset-x-0 top-0 h-1.5 bg-[#1c120c]" /></div>
      <p data-close className="absolute inset-0 grid place-items-center px-5 text-center"><span className="display swash max-w-4xl text-[clamp(1.6rem,5vw,3.8rem)]">THE PATH CONTINUES. WALK IT WITH ME.</span></p>
    </section>
  )
}
