import { useEffect, useRef } from 'react'
import { gsap } from '../fx/core'
import { useStill } from '../lib/state'

/** Splits text into letters for brush wipes, keeping words whole and one readable copy for screen readers. */
export const Letters = ({ text, className = '' }: { text: string; className?: string }) => (
  <>
    <span className="sr-only">{text}</span>
    <span aria-hidden className="sliced">
      {text.split(' ').map((w, i) => <span key={i}>{i > 0 && ' '}<span className="inline-block whitespace-nowrap">{[...w].map((c, k) => <span key={k} data-ch={c} className={`bt ${className}`}>{c}</span>)}</span></span>)}
    </span>
  </>
)
/** A title that is written by brush the first time it is seen. */
export function BrushTitle({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const still = useStill()
  useEffect(() => {
    if (still) return
    const ls = ref.current!.querySelectorAll('.bt')
    ls.forEach((l) => l.classList.add('masked'))
    const tl = gsap.timeline({ paused: true, onComplete: () => ls.forEach((l) => l.classList.remove('masked')) }).fromTo(ls, { '--p': 0 }, { '--p': 1, duration: 0.42, stagger: 0.07, ease: 'power2.inOut' })
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { tl.play(); io.disconnect() } }, { threshold: 0.6 })
    io.observe(ref.current!)
    return () => { io.disconnect(); tl.kill(); ls.forEach((l) => l.classList.remove('masked')) }
  }, [still])
  return <span ref={ref}><Letters text={text} /></span>
}
