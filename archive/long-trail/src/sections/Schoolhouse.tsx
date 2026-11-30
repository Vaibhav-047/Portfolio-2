import { Section } from '../components/Section'
import { T } from '../components/ui'
import { places } from '../data/places'
import { portfolio as p } from '../data/portfolio'

const marks = ['M50 26 57 44 76 44 61 56 67 74 50 63 33 74 39 56 24 44 43 44Z', 'M50 24 74 50 50 76 26 50ZM50 36 62 50 50 64 38 50Z', 'M30 70V40L50 28 70 40V70M42 70V52H58V70']
export default function Schoolhouse() {
  const e = p.education
  return (
    <Section place={places[4]}>
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="border-[14px] border-[#4a2f20] shadow-2xl">
          <div className="paper border-4 border-double border-saddle p-6 text-center sm:p-12">
            <p className="slab">This records that</p>
            <p className="slab mt-3 text-3xl sm:text-4xl">{p.name.full}</p>
            <p className="mt-4">is enrolled in</p>
            <p className="slab mt-2 text-2xl">{e.degree}</p>
            <p className="mt-2">at {e.school}</p>
            <hr className="rule mx-auto my-6 max-w-60" />
            <p className="mono">{e.years}</p>
            <p className="mono mt-6">A decorative record, not an official certificate.</p>
          </div>
        </div>
        <div className="leather p-6 sm:p-8">
          <h3 className="slab text-2xl">Clubs and achievements</h3>
          <ul className="mt-5 space-y-5">
            {p.clubs.map((c, i) => (
              <li key={c} className="flex items-center gap-4">
                <svg viewBox="0 0 100 100" aria-hidden className="h-20 w-20 shrink-0" style={{ transform: `rotate(${[-6, 4, -3][i % 3]}deg)`, color: [`#e5906f`, `#a9c2a2`, `#9bb8cc`][i % 3] }} fill="none" stroke="currentColor" strokeWidth={3}><circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="40" strokeDasharray="3 4" /><path d={marks[i % 3]} /></svg>
                <div><p><T>{c}</T></p><p className="mono text-muted">Unofficial emblem</p></div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
}
