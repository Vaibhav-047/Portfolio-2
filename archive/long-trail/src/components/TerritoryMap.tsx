import { Check, Minus, Plus, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { MAP, places, TRAILS } from '../data/places'
import { setUi, travel, useUi, visited } from '../lib/state'
import { useStore } from '../lib/store'
import { sfx } from '../lib/audio'
import { Pic } from './ui'

const ZOOMS = [1, 1.5, 2, 2.6]
export default function TerritoryMap() {
  const [sel, setSel] = useState(places[0].id)
  const [z, setZ] = useState(0)
  const done = useStore(visited)
  const { section } = useUi()
  const box = useRef<HTMLDivElement>(null)
  const place = places.find((p) => p.id === sel)!
  // Keep the chosen place in the middle when zoomed; the box itself scrolls to pan.
  useEffect(() => {
    const b = box.current!
    b.scrollTo({ left: (place.x / MAP.w) * b.scrollWidth - b.clientWidth / 2, top: (place.y / MAP.h) * b.scrollHeight - b.clientHeight / 2 })
  }, [z, place])
  return (
    <section id="territory" data-section="territory" aria-labelledby="territory-title" className="relative px-4 py-20 sm:px-8" data-cursor="trail">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="mono text-muted">Amber Territory, surveyed 1893</p><h2 id="territory-title" tabIndex={-1} className="display text-[clamp(2rem,6vw,3.75rem)]">Choose your trail</h2></div>
          <p className="stamp text-lg text-ochre">Explored {done.length}/6</p>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.75fr_1fr]">
          <div className="leather self-start p-3">
            <div ref={box} tabIndex={z ? 0 : -1} role="region" aria-label="Territory map" className="relative aspect-video overflow-auto bg-[#dcc392]" style={{ overflow: z ? 'auto' : 'hidden' }}>
              <div className="relative aspect-video" style={{ width: `${ZOOMS[z] * 100}%` }}>
                <Pic name="map" className="absolute inset-0 h-full w-full" sizes="(min-width:1024px) 62vw, 100vw" />
                <svg aria-hidden viewBox={`0 0 ${MAP.w} ${MAP.h}`} className="absolute inset-0 h-full w-full">{TRAILS.map((d) => <path key={d} d={d} fill="none" stroke="#7a2f18" strokeWidth={3.5} strokeDasharray="9 8" />)}</svg>
                {places.map((p) => (
                  <button key={p.id} aria-pressed={p.id === sel} aria-label={`${p.no} ${p.name}, ${p.section}${done.includes(p.id) ? ', explored' : ''}`} onClick={() => { setSel(p.id); sfx('paper') }} className="absolute grid min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: `${(p.x / MAP.w) * 100}%`, top: `${(p.y / MAP.h) * 100}%` }}>
                    <span className="grid h-8 w-8 place-items-center border-2 border-ink font-mono text-sm font-medium text-ink" style={{ background: p.id === sel ? 'var(--color-ochre)' : 'var(--color-bone)' }}>{done.includes(p.id) ? <Check size={17} aria-hidden /> : p.no}</span>
                    <span className={`slab absolute top-full -mt-0.5 whitespace-nowrap bg-ink px-1.5 text-[.8rem] text-bone ${p.id === sel ? '' : 'max-sm:hidden'}`}>{p.name}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button className="icon-btn border border-[#7d6450] bg-ink" aria-label="Zoom in" disabled={z === ZOOMS.length - 1} onClick={() => setZ(z + 1)}><Plus aria-hidden /></button>
              <button className="icon-btn border border-[#7d6450] bg-ink" aria-label="Zoom out" disabled={z === 0} onClick={() => setZ(z - 1)}><Minus aria-hidden /></button>
              <button className="icon-btn border border-[#7d6450] bg-ink" aria-label="Reset zoom" onClick={() => setZ(0)}><RotateCcw aria-hidden size={18} /></button>
              <button className="btn btn-primary ml-auto" onClick={() => setUi({ dialog: 'ride' })}>Ride the trail</button>
            </div>
          </div>
          <div className="paper p-5 sm:p-7">
            <div aria-live="polite">
              <p className="mono">Place {place.no}, {place.section}</p>
              <h3 className="slab mt-1 text-3xl">{place.name}</h3>
              <p className="mt-2">{place.text}</p>
            </div>
            <button className="btn btn-dark mt-4 w-full" onClick={() => travel(place.id)}>Travel to {place.name}</button>
            <hr className="rule my-5" />
            <ol>
              {places.map((p) => (
                <li key={p.id} className="border-b border-saddle/40">
                  <button onClick={() => travel(p.id)} aria-current={section === p.id ? 'true' : undefined} className="grid min-h-11 w-full grid-cols-[2.4rem_1fr_auto] items-center text-left hover:bg-saddle/10">
                    <span className="mono">{p.no}</span>
                    <span><span className="slab">{p.name}</span> <span className="text-[.9rem]">{p.section}</span></span>
                    {done.includes(p.id) && <span className="mono">Explored</span>}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}
