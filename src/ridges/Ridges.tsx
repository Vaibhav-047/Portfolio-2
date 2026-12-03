import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Dialog } from '../components/ui'
import { sfx } from '../lib/audio'
import { isStill } from '../lib/state'
import { createRidges } from './scene'
import scores from './scores.json'

const shown = (t: string) => (t.trim() ? t.trim() : '␣')
/** PERPLEX's idea in this world: every token rises as a mountain as tall as it surprised the model; the sea finds the average. */
export default function Ridges({ onClose }: { onClose: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null), scene = useRef<ReturnType<typeof createRidges> | null>(null), tags = useRef<HTMLDivElement>(null), sea = useRef<HTMLParagraphElement>(null)
  const [k, setK] = useState(0), [ok, setOk] = useState(true), [pick, setPick] = useState(-1)
  const s = scores.sentences[k]
  useEffect(() => {
    try {
      scene.current = createRidges(cv.current!, (pts, w) => {
        tags.current?.querySelectorAll<HTMLElement>('[data-i]').forEach((el, i) => { const p = pts[i]; if (!p) return; el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`; el.style.opacity = p.on ? '1' : '0' })
        if (sea.current) sea.current.style.transform = `translate(${Math.max(8, w.x)}px,${w.y}px)`
      })
    } catch { setOk(false) }
    return () => scene.current?.destroy()
  }, [])
  useEffect(() => { setPick(-1); scene.current?.show(s.tokens.map((t) => t.h), s.mean, isStill()); sfx('rope') }, [k])
  const drag = useRef<number | null>(null)
  const t = pick >= 0 ? s.tokens[pick] : null
  return (
    <Dialog title="The ridges" hideTitle kind="" onClose={onClose} className="h-dvh w-screen bg-night">
      <div className="flex flex-wrap items-center gap-x-4 border-b border-gold/40 bg-night px-3">
        <h2 className="display text-xl">The ridges</h2>
        <p className="text-mist max-md:hidden">PERPLEX, made land: each token rises as tall as it surprised the model. The sea rises to the average.</p>
        <button className="icon-btn ml-auto" aria-label="Leave the ridges" onClick={onClose}><X aria-hidden /></button>
      </div>
      <div className="relative min-h-0 flex-1 touch-none overflow-hidden" onPointerDown={(e) => { drag.current = e.clientX; scene.current?.hold(true) }} onPointerMove={(e) => { if (drag.current !== null) { scene.current?.turn(e.clientX - drag.current); drag.current = e.clientX } }} onPointerUp={() => { drag.current = null; scene.current?.hold(false) }} onPointerLeave={() => { drag.current = null; scene.current?.hold(false) }}>
        {ok ? <canvas ref={cv} aria-hidden className="absolute inset-0 h-full w-full" /> : <p className="p-6">This view needs WebGL 2. The scores are listed below.</p>}
        <div ref={tags} className="pointer-events-none absolute inset-0">
          {s.tokens.map((tk, i) => <button key={k + '-' + i} data-i aria-label={`Token ${i + 1}, ${shown(tk.t)}: surprise ${tk.h.toFixed(2)}`} onClick={() => setPick(i)} onPointerDown={(e) => e.stopPropagation()} className={`data pointer-events-auto absolute left-0 top-0 whitespace-nowrap border px-2 py-0.5 opacity-0 transition-opacity ${pick === i ? 'border-gold bg-gold text-night' : 'border-paper/40 bg-night/80'}`}>{shown(tk.t)} <span className="text-mist">{tk.h.toFixed(1)}</span></button>)}
        </div>
        <p ref={sea} aria-hidden className="data pointer-events-none absolute left-0 top-0 bg-night/75 px-2">sea level {s.mean.toFixed(2)}</p>
      </div>
      <div className="border-t border-gold/40 bg-night p-3 sm:p-4">
        <div role="group" aria-label="Sentences" className="flex gap-2 overflow-x-auto pb-1 md:flex-wrap">
          {scores.sentences.map((x, i) => <button key={x.text} aria-pressed={i === k} onClick={() => setK(i)} className={`shrink-0 whitespace-nowrap border px-3 py-1.5 text-left ${i === k ? 'border-gold bg-gold text-night' : 'border-[#52648c] hover:border-gold'}`}>{x.text}</button>)}
        </div>
        <div className="mt-3 grid gap-x-8 gap-y-1 md:grid-cols-2" aria-live="polite">
          <p><span className="head">Perplexity {s.perplexity.toFixed(1)}</span>: e to the power of the sea level, {s.mean.toFixed(3)}, the average surprise in nats.</p>
          <p>{t ? <>“{shown(t.t)}”: surprise {t.h.toFixed(3)} (P = {Math.exp(-t.h).toPrecision(3)}). The model expected {t.alt.map((a) => `“${shown(a)}”`).join(', ')}.</> : 'Choose a peak for its numbers.'}</p>
        </div>
        <p className="data mt-2 text-[.75rem] text-mist sm:text-[.86rem]">Real scores, recorded {scores.recorded} with PERPLEX's own code and its Fast model ({scores.model.split('/')[1]}, int8, on a laptop CPU). Each sentence starts after the model's start token, so the first word is always surprising.</p>
      </div>
    </Dialog>
  )
}
