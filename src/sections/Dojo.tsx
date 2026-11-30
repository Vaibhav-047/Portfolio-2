import { useEffect, useRef } from 'react'
import { Section } from '../components/Section'
import { Out, T } from '../components/ui'
import { places } from '../data/places'
import { isTodo, portfolio as p } from '../data/portfolio'
import { gsap, SplitText } from '../fx/core'
import { useSettings, useStill } from '../lib/state'

const swing = (e: React.SyntheticEvent) => gsap.fromTo(e.currentTarget, { rotation: (Math.random() > 0.5 ? 1 : -1) * 11 }, { rotation: 0, duration: 2.2, ease: 'elastic.out(1.1,0.18)' })
export default function Dojo() {
  const { hideContact } = useSettings(), still = useStill()
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (still) return
    const ctx = gsap.context(() => {
      // bio inks in line by line
      const split = SplitText.create('[data-bio] p', { type: 'lines', aria: 'none' })
      gsap.from(split.lines, { opacity: 0, clipPath: 'inset(0 100% 0 0)', duration: 0.7, stagger: 0.12, ease: 'power2.inOut', scrollTrigger: { trigger: '[data-bio]', start: 'top 78%' } })
      // the settled wind moves the hanging tags together
      gsap.to('[data-tag]', { rotation: 1.6, duration: 3.1, ease: 'sine.inOut', repeat: -1, yoyo: true, stagger: 0.2 })
    }, root.current!)
    return () => ctx.revert()
  }, [still])
  const tags: [string, string][] = [['Role', p.roles.join(', ')], ...(hideContact ? [] : [['From', p.location] as [string, string]]), ['Studying', p.education.degree], ['At', p.education.school], ['Years', p.education.years]]
  return (
    <Section place={places[0]}>
      <div ref={root}>
        <div className="rod" aria-hidden />
        <div className="paper grid gap-8 p-6 sm:p-10 md:grid-cols-[auto_1fr]">
          <div>
            {isTodo(p.portrait) ? (
              <div role="img" aria-label={`Monogram ${p.name.monogram}`} className="grid h-44 w-44 place-items-center bg-night" style={{ mask: 'url(/edge.svg) 0 0/100% 100%', WebkitMask: 'url(/edge.svg) 0 0/100% 100%' }}><span className="display text-7xl text-paper">{p.name.monogram}</span></div>
            ) : <img src={p.portrait} alt={p.name.full} className="h-44 w-44 object-cover" width={176} height={176} loading="lazy" />}
            <ul className="mt-4 flex flex-wrap gap-x-5 md:flex-col">{([['GitHub', p.contact.github], ['LinkedIn', p.contact.linkedin], ['Resume', p.contact.resume]] as const).map(([k, v]) => v && <li key={k}><Out href={v}>{k}</Out></li>)}</ul>
          </div>
          <div data-bio className="max-w-prose space-y-4"><h3 className="display text-3xl">{p.name.full}</h3>{p.about.map((a) => <p key={a}><T>{a}</T></p>)}</div>
        </div>
        <div className="rod" aria-hidden />
        <dl className="mt-10 flex flex-wrap justify-center gap-4 border-t-8 border-[#1c120c] sm:gap-6">
          {tags.map(([k, v]) => (
            <div key={k} data-tag onPointerEnter={still ? undefined : swing} className="relative w-40 origin-top bg-[#c9a877] px-3 pb-4 pt-9 text-center text-night" style={{ clipPath: 'polygon(14% 0,86% 0,100% 12%,100% 100%,0 100%,0 12%)' }}>
              <span aria-hidden className="absolute left-1/2 top-2 h-4 w-4 -translate-x-1/2 rounded-full bg-[#3a2418]" />
              <dt className="data">{k}</dt><dd className="head leading-snug">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  )
}
