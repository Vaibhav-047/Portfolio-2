import { useEffect, useRef, useState } from 'react'
import { SCENES } from '../data/places'
import { portfolio } from '../data/portfolio'
import { engine, startEngine, stopEngine, u } from '../fx/core'
import { useSettings, useStill, useTime, useUi } from '../lib/state'
import { Pic } from './ui'

const LAYERS = ['sky', 'far', 'castle', 'mid', 'fore']
/** The fixed painting. Images first, so it works everywhere; WebGL takes over once it is ready. */
export default function Stage({ onEngine }: { onEngine: (ok: boolean) => void }) {
  const still = useStill(), time = useTime(), { effects } = useSettings(), { section, project, beacon } = useUi()
  const cv = useRef<HTMLCanvasElement>(null)
  const [gl, setGl] = useState(false)
  const t0 = useRef(time)
  t0.current = time
  useEffect(() => {
    setGl(false)
    if (still) { onEngine(false); return }
    let alive = true
    void startEngine(cv.current!, () => alive).then(async (ok) => {
      if (ok && alive) { await engine?.begin(t0.current); if (alive) setGl(true) }
      if (alive) onEngine(ok)
    })
    return () => { alive = false; stopEngine() }
  }, [still, onEngine])
  useEffect(() => { void engine?.setTime(time) }, [time, gl])
  useEffect(() => { engine?.refresh() }, [effects, gl])
  useEffect(() => { engine?.setArt('battlement', project < 0 ? 'battlement' : portfolio.projects[project].scene) }, [project, gl])
  useEffect(() => { engine?.setArt('tower', beacon ? 'tower-clear' : 'tower') }, [beacon, gl])

  const here = SCENES.findIndex((s) => s.id === section)
  const art = here < 0 ? null : section === 'battlement' && project >= 0 ? portfolio.projects[project].scene : section === 'tower' && beacon ? 'tower-clear' : SCENES[here].art
  const [seen, setSeen] = useState<string[]>([])
  if (!gl && art && !seen.includes(art)) setSeen([...seen, art])
  const small = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 767px), (pointer: coarse)').matches
  useEffect(() => { if (still) Object.assign(u, { paper: 1, ink: 2, reveal: 1, push: 0 }) }, [still])
  return (
    <div aria-hidden className="fixed inset-0 overflow-hidden bg-night">
      <div id="stills" style={{ visibility: gl ? 'hidden' : undefined }}>
        <div className="hero-box">
          {LAYERS.map((l) => <img key={l} data-depth={l} alt="" src={`/art/hero-${time}-${l}-${small ? 800 : 1600}.webp`} width={1600} height={900} fetchPriority={l === 'sky' ? 'high' : 'auto'} draggable={false} />)}
        </div>
        <div className="scene-layer absolute inset-0 bg-night" style={{ opacity: section === 'territory' ? 0.5 : 0 }} />
        {!gl && seen.map((s) => <div key={s} className="scene-layer absolute inset-0" style={{ opacity: s === art ? 1 : 0 }}><Pic eager name={s} className="absolute inset-0 h-full w-full object-cover" /><div className="absolute inset-0 bg-night/25" /></div>)}
      </div>
      {!still && <canvas key="gl" id="stage" ref={cv} style={{ visibility: gl ? undefined : 'hidden' }} />}
    </div>
  )
}
