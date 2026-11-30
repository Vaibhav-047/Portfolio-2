import { Pause, Play, RotateCcw, SkipBack, SkipForward, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { places } from '../data/places'
import { reduced } from '../lib/state'

const CHAPTERS = [{ id: 'opening', title: 'The valley', text: 'Amber Territory, 1893. The light follows your own clock.' }, { id: 'territory', title: 'The map', text: 'Six places. Each one is a part of the portfolio.' }, ...places.map((p) => ({ id: p.id, title: p.name, text: p.text }))]
const STEP = 7500 // eight chapters in a minute

export default function GuidedTour({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [ms, setMs] = useState(0)
  const c = CHAPTERS[i], last = i === CHAPTERS.length - 1, over = last && ms >= STEP
  const to = (n: number) => { setI(Math.max(0, Math.min(CHAPTERS.length - 1, n))); setMs(0) }
  useEffect(() => { document.getElementById(c.id)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' }) }, [c])
  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => { if (!document.hidden) setMs((v) => Math.min(STEP, v + 100)) }, 100)
    return () => clearInterval(t)
  }, [playing])
  useEffect(() => {
    if (ms < STEP) return
    if (last) setPlaying(false)
    else to(i + 1)
  }, [ms, last, i])
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open]') && onClose()
    addEventListener('keydown', f)
    document.body.style.paddingBottom = '11rem' // the bar never covers the end of the page
    return () => { removeEventListener('keydown', f); document.body.style.paddingBottom = '' }
  }, [onClose])
  return (
    <section aria-label="Guided tour" className="leather fixed inset-x-0 bottom-0 z-45 !outline-none">
      <div role="progressbar" aria-label="Tour progress" aria-valuemin={0} aria-valuemax={CHAPTERS.length} aria-valuenow={i + 1} className="h-1.5 bg-ink"><div className="h-full origin-left bg-ochre" style={{ transform: `scaleX(${(i + ms / STEP) / CHAPTERS.length})` }} /></div>
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2">
        <div className="min-w-0 basis-full sm:flex-1 sm:basis-auto" aria-live="polite"><p className="slab">{i + 1} of {CHAPTERS.length}: {c.title}</p><p>{c.text}</p></div>
        <div className="flex">
          <button className="icon-btn" aria-label="Previous chapter" disabled={i === 0} onClick={() => to(i - 1)}><SkipBack aria-hidden size={20} /></button>
          {over ? <button className="icon-btn" aria-label="Replay tour" onClick={() => { to(0); setPlaying(true) }}><RotateCcw aria-hidden size={20} /></button> : <button className="icon-btn" aria-label={playing ? 'Pause tour' : 'Play tour'} onClick={() => setPlaying(!playing)}>{playing ? <Pause aria-hidden size={20} /> : <Play aria-hidden size={20} />}</button>}
          <button className="icon-btn" aria-label="Next chapter" disabled={last} onClick={() => to(i + 1)}><SkipForward aria-hidden size={20} /></button>
          <button className="icon-btn" aria-label="Exit tour" onClick={onClose}><X aria-hidden size={20} /></button>
        </div>
      </div>
    </section>
  )
}
