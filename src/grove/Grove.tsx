import { useEffect, useRef, useState } from 'react'
import { sfx } from '../lib/audio'
import { createGrove } from './scene'

/** The opening: cut the grove down and the name stands behind it. */
export default function Grove({ leaving, onDone, onFail }: { leaving: boolean; onDone: () => void; onFail: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null), trail = useRef<SVGPolylineElement>(null), grove = useRef<ReturnType<typeof createGrove> | null>(null)
  const [say, setSay] = useState('Draw your blade across the bamboo.')
  useEffect(() => {
    try {
      grove.current = createGrove(cv.current!, { say: setSay, trail: (p) => trail.current?.setAttribute('points', p), opened: onDone })
    } catch { onFail() }
    return () => { grove.current?.destroy(); grove.current = null }
  }, [])
  return (
    <div className="fixed inset-0 z-56 bg-[#03050a] transition-opacity duration-[1100ms]" style={{ opacity: leaving ? 0 : 1, pointerEvents: leaving ? 'none' : undefined }}>
      <canvas ref={cv} aria-hidden className="absolute inset-0 h-full w-full cursor-crosshair touch-none" />
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full"><polyline ref={trail} fill="none" stroke="#dfeaff" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-3 p-6">
        <p role="status" className="head bg-night/75 px-4 py-2">{say}</p>
        <button className="btn btn-dark pointer-events-auto" onClick={() => { sfx('draw'); grove.current?.auto() }}>Cut</button>
      </div>
    </div>
  )
}
