import { Play, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Dialog } from '../components/ui'
import { sfx } from '../lib/audio'
import { isStill } from '../lib/state'
import { pieces, QUESTION } from './reply'
import { createBridge } from './scene'

const ALL = pieces()
/** SYNAPSE's idea in this world: a reply arrives piece by piece and each piece lights a lantern. A replay, clearly labelled. */
export default function Bridge({ onClose }: { onClose: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null), scene = useRef<ReturnType<typeof createBridge> | null>(null)
  const [n, setN] = useState(0), [ok, setOk] = useState(true), [run, setRun] = useState(0)
  useEffect(() => {
    try { scene.current = createBridge(cv.current!) } catch { setOk(false) }
    return () => scene.current?.destroy()
  }, [])
  useEffect(() => {
    if (!run) return
    scene.current?.reset(); setN(0)
    if (isStill()) { ALL.forEach((p, i) => scene.current?.light(i, !p.gap)); setN(ALL.length); return }
    const t0 = performance.now(), ts = ALL.map((p, i) => window.setTimeout(() => { scene.current?.light(i, !ALL[i - 1]?.gap); setN(i + 1); if (i % 9 === 0) sfx('step') }, p.at))
    void t0
    return () => ts.forEach(clearTimeout)
  }, [run])
  useEffect(() => { const t = setTimeout(() => setRun(1), 600); return () => clearTimeout(t) }, [])
  const done = n === ALL.length, last = ALL[Math.max(0, n - 1)], secs = n ? last.at / 1000 : 0
  return (
    <Dialog title="The lantern bridge" hideTitle kind="" onClose={onClose} className="h-dvh w-screen bg-night">
      <div className="flex flex-wrap items-center gap-x-4 border-b border-gold/40 bg-night px-3">
        <h2 className="display text-xl">The lantern bridge</h2>
        <p className="text-mist max-md:hidden [@media(max-height:500px)]:hidden">SYNAPSE, replayed: each piece of a reply lights a lantern, and pauses leave gaps.</p>
        <button className="icon-btn ml-auto" aria-label="Leave the bridge" onClick={onClose}><X aria-hidden /></button>
      </div>
      <div className="relative min-h-0 flex-1">
        {ok ? <canvas ref={cv} aria-hidden className="absolute inset-0 h-full w-full" /> : <p className="p-6">This view needs WebGL 2. The reply is below.</p>}
        <dl className="lacquer data absolute right-2 top-2 text-[.75rem] sm:right-3 sm:top-3 sm:text-[.86rem] grid grid-cols-[auto_auto] gap-x-4 px-4 py-3">
          <dt>First piece</dt><dd>{n ? `${ALL[0].at} ms` : '…'}</dd>
          <dt>Pieces</dt><dd>{n} / {ALL.length}</dd>
          <dt>Speed</dt><dd>{n > 1 ? `${((n - 1) / ((last.at - ALL[0].at) / 1000)).toFixed(0)} a second` : '…'}</dd>
          <dt>Elapsed</dt><dd>{secs.toFixed(1)} s</dd>
        </dl>
      </div>
      <div className="border-t border-gold/40 bg-night p-4">
        <p className="data text-mist [@media(max-height:500px)]:hidden">Q: {QUESTION}</p>
        <p className="mt-1 min-h-[4.5em] max-w-4xl [@media(max-height:500px)]:line-clamp-2 [@media(max-height:500px)]:min-h-0" aria-live="off">{ALL.slice(0, n).map((p) => p.text).join('')}<span className="text-gold">{done ? '' : '▌'}</span></p>
        <p className="sr-only" role="status">{done ? `Reply finished: ${ALL.map((p) => p.text).join('')}` : ''}</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button className="btn btn-dark" onClick={() => setRun(run + 1)}>{done ? <RotateCcw size={18} aria-hidden /> : <Play size={18} aria-hidden />}Replay</button>
          <p className="data text-mist [@media(max-height:500px)]:hidden">Simulated: no Groq call is made. The words come from the SYNAPSE README and the timing is invented. The live tool needs your own Groq key.</p>
        </div>
      </div>
    </Dialog>
  )
}
