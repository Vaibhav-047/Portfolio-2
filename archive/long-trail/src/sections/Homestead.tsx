import { Section } from '../components/Section'
import { Out, T } from '../components/ui'
import { isTodo, portfolio as p } from '../data/portfolio'
import { places } from '../data/places'
import { useSettings } from '../lib/state'

export default function Homestead() {
  const { hideContact } = useSettings()
  return (
    <Section place={places[0]}>
      <div className="paper relative grid md:grid-cols-2">
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-16 -translate-x-1/2 bg-linear-to-r from-transparent via-saddle/30 to-transparent md:block" />
        <div className="p-6 sm:p-10">
          {isTodo(p.portrait) ? (
            <div className="grid aspect-square w-40 place-items-center border-4 border-double border-saddle bg-saddle/10" role="img" aria-label={`Monogram ${p.name.monogram}`}>
              <span className="display text-6xl text-saddle">{p.name.monogram}</span>
            </div>
          ) : <img src={p.portrait} alt={p.name.full} className="aspect-square w-40 border-4 border-double border-saddle object-cover" width={160} height={160} loading="lazy" />}
          <h3 className="slab mt-5 text-2xl">{p.name.full}</h3>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2">
            <dt className="slab">Role</dt><dd>{p.roles.join(', ')}</dd>
            {!hideContact && <><dt className="slab">From</dt><dd>{p.location}</dd></>}
            <dt className="slab">Studying</dt><dd>{p.education.degree}</dd>
            <dt className="slab">At</dt><dd>{p.education.school}, {p.education.years}</dd>
          </dl>
          <hr className="rule my-5" />
          <ul className="flex flex-wrap gap-x-6">
            <li><Out href={p.contact.github}>GitHub</Out></li>
            <li><Out href={p.contact.linkedin}>LinkedIn</Out></li>
            <li><Out href={p.contact.resume}>Resume</Out></li>
          </ul>
        </div>
        <div className="space-y-4 p-6 pt-0 sm:p-10 md:pt-10">
          <h3 className="slab text-2xl">From the journal</h3>
          {p.about.map((a, i) => <p key={i}><T>{a}</T></p>)}
        </div>
      </div>
      <div className="leather mt-6 p-6 sm:p-10">
        <h3 className="slab text-2xl">The journey</h3>
        <ol className="mt-6 grid gap-8 md:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
          {p.journey.map((j, i) => (
            <li key={i} className="relative border-l-2 border-dashed border-ochre pl-6 md:border-l-0 md:border-t-2 md:pl-0 md:pt-7">
              <svg aria-hidden viewBox="0 0 24 24" className="absolute -left-[13px] top-0 h-6 w-6 bg-saddle md:-top-[13px] md:left-0"><path d="M12 3 22 21H2Z" fill="var(--color-ochre)" /><path d="M12 11 16 21H8Z" fill="var(--color-ink)" /></svg>
              <p className="mono text-muted"><T>{j.date}</T></p>
              <h4 className="slab mt-1"><T>{j.title}</T></h4>
              <p className="mt-1"><T>{j.text}</T></p>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  )
}
