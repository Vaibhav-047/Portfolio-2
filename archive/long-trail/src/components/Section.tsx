import { Map as MapIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Place } from '../data/places'
import { scrollToId } from '../lib/state'

export function Section({ place, children }: { place: Place; children: ReactNode }) {
  return (
    <section id={place.id} data-section={place.id} aria-labelledby={`${place.id}-title`} className="relative min-h-svh px-4 pb-20 pt-[34svh] sm:px-8 lg:pb-28 lg:pt-[44svh]">
      <div className="mx-auto max-w-6xl">
        <header className="leather mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 p-5 sm:p-7" style={{ borderLeft: `8px solid ${place.color}` }}>
          <div>
            <p className="mono text-muted">Place {place.no}, {place.section}</p>
            <h2 id={`${place.id}-title`} tabIndex={-1} className="display mt-1 text-[clamp(2rem,6vw,3.75rem)]">{place.name}</h2>
          </div>
          <a href="#territory" className="btn btn-dark" onClick={(e) => { e.preventDefault(); scrollToId('territory') }}><MapIcon size={18} aria-hidden /> Back to map</a>
        </header>
        {children}
      </div>
    </section>
  )
}
