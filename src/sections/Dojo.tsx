import { useEffect, useRef } from 'react'
import { Section } from '../components/Section'
import { Out, T } from '../components/ui'
import { places } from '../data/places'
import { isTodo, portfolio as p } from '../data/portfolio'
import { burst, gsap, SplitText, sway } from '../fx/core'
import { useSettings, useStill } from '../lib/state'

export default function Dojo() {
  const { hideContact } = useSettings(), still = useStill()
  const root = useRef<HTMLDivElement>(null), hang = useRef<ReturnType<typeof sway> | null>(null)
  useEffect(() => {
    if (still) return
    const ctx = gsap.context(() => {
      // bio inks in line by line
      const split = SplitText.create('[data-bio] p', { type: 'lines', aria: 'none' })
      gsap.from(split.lines, { opacity: 0, clipPath: 'inset(0 100% 0 0)', duration: 0.7, stagger: 0.12, ease: 'power2.inOut', scrollTrigger: { trigger: '[data-bio]', start: 'top 78%' } })
      // one gold seam mends the years as you scroll, and each date lights as it arrives
      const st = { trigger: '[data-seam]', start: 'top 82%', end: 'bottom 55%', scrub: 0.4 }
      // A clip, not drawSVG: dash lengths break on a stretched, non-scaling stroke.
      gsap.fromTo('[data-seam] > svg', { clipPath: 'inset(0% -20px 100% -20px)' }, { clipPath: 'inset(0% -20px 0% -20px)', ease: 'none', scrollTrigger: st })
      gsap.utils.toArray<HTMLElement>('[data-shard]').forEach((el) => gsap.from(el, { opacity: 0.25, x: 18, rotation: 1.5, duration: 0.7, ease: 'settle', scrollTrigger: { trigger: el, start: 'top 74%', onEnter: () => { const r = el.getBoundingClientRect(); burst(r.left, r.top + 20, 'spark', 8) } } }))
      // the settled wind moves the hanging tags together
      hang.current = sway(root.current!, '[data-tag]')
    }, root.current!)
    return () => { hang.current?.stop(); hang.current = null; ctx.revert() }
  }, [still])
  const tags: [string, string][] = [['Role', p.roles.join(', ')], ...(hideContact ? [] : [['From', p.location] as [string, string]]), ['Studying', p.education.degree], ['At', p.education.school], ['Years', p.education.years]]
  const [from, to] = p.education.years.split('–').map((s) => s.trim())
  const path: [string, string][] = [[from, `Began ${p.education.degree} at ${p.education.school}.`], [p.education.work.date, `${p.education.work.text}.`], [to, 'Expected graduation.']]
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
            <div key={k} data-tag onPointerEnter={(e) => hang.current?.push(e.currentTarget, e.movementX < 0 ? -90 : 90)} className="relative w-40 origin-top bg-[#c9a877] px-3 pb-4 pt-9 text-center text-night" style={{ clipPath: 'polygon(14% 0,86% 0,100% 12%,100% 100%,0 100%,0 12%)' }}>
              <span aria-hidden className="absolute left-1/2 top-2 h-4 w-4 -translate-x-1/2 rounded-full bg-[#3a2418]" />
              <dt className="data">{k}</dt><dd className="head leading-snug">{v}</dd>
            </div>
          ))}
        </dl>
        <h3 className="display swash mt-20 inline-block text-3xl">The path so far</h3>
        <div data-seam className="relative mt-10 pl-14">
          <svg aria-hidden viewBox="0 0 40 400" preserveAspectRatio="none" className="absolute left-0 top-0 h-full w-10 overflow-visible">{['M20 0 14 46 26 92 12 150 24 196 16 258 28 306 18 352 22 400', 'M26 92 40 80M12 150 0 168M28 306 40 322'].map((d, i) => <path key={d} d={d} fill="none" stroke="#D8B15A" strokeWidth={i ? 2 : 4} vectorEffect="non-scaling-stroke" />)}</svg>
          <ol className="space-y-8">{path.map(([when, what]) => <li key={when} data-shard className="paper p-6"><p className="data">{when}</p><p className="head text-xl">{what}</p></li>)}</ol>
        </div>
      </div>
    </Section>
  )
}
