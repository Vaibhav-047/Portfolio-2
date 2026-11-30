import { Map as MapIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { scrollToId } from '../fx/core'
import type { Place } from '../data/places'
import { BrushTitle } from './Brush'

/** A short pinned title over the painting, then the content. */
export function Section({ place, children, wide = false }: { place: Place; children: ReactNode; wide?: boolean }) {
  return (
    <section id={place.id} data-section={place.id} aria-labelledby={`${place.id}-title`} className="relative">
      <div className="relative h-svh md:h-[135svh]">
        <header className="sticky top-0 flex h-svh items-end justify-between px-5 pb-14 sm:px-10 lg:px-16">
          <div className="swash">
            <p className="data text-mist">Place {place.no} of 6, {place.section.toLowerCase()}</p>
            <h2 id={`${place.id}-title`} tabIndex={-1} className="display mt-1 text-[clamp(2.1rem,6.4vw,5rem)]"><BrushTitle text={place.name} /></h2>
            <a href="#territory" className="lnk mt-1" onClick={(e) => { e.preventDefault(); scrollToId('territory') }}><MapIcon size={18} aria-hidden /> Back to map</a>
          </div>
          <span aria-hidden lang="ja" className="kanji vwipe rain-title hidden self-start pt-24 text-6xl text-paper md:block lg:text-7xl">{place.kanji}</span>
        </header>
      </div>
      <div className={wide ? '' : 'mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-8'}>{children}</div>
    </section>
  )
}
