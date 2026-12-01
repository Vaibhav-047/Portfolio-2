import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Dialog } from '../components/ui'
import { portfolio } from '../data/portfolio'
import { gsap, u } from '../fx/core'
import { sfx } from '../lib/audio'
import { afterAttack, afterStrike, judge, MAX_HITS, newDuel, WINDOWS, type Duel as D, type Mode } from '../lib/duel'
import { isStill, setUi } from '../lib/state'

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
// Cracks across the moon, in unit-circle space; they are the opponent's Balance.
const CRACKS = Array.from({ length: 9 }, (_, i) => {
  let a = (i / 9) * 6.28 + rnd(-0.3, 0.3), x = 0.1 * Math.cos(a), y = 0.1 * Math.sin(a)
  const pts = [[x, y]]
  while (Math.hypot(x, y) < 1) { a += rnd(-0.55, 0.55); x += Math.cos(a) * 0.13; y += Math.sin(a) * 0.13; pts.push([x, y]) }
  return pts
})

const POSES = ['hero-guard', 'hero-attack', 'hero-deflect', 'foe-idle', 'foe-windup', 'foe-strike', 'foe-recover', 'foe-stagger']
export default function Duel({ onClose }: { onClose: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const [mode, setMode] = useState<Mode>('normal')
  const [screen, setScreen] = useState<'ready' | 'fight' | 'won' | 'lost' | 'skipped'>('ready')
  const [say, setSay] = useState('')
  const act = useRef({ attack: () => {}, deflect: () => {} })
  const [round, setRound] = useState(0)
  const modeRef = useRef(mode), live = useRef(false)
  modeRef.current = mode
  live.current = screen === 'fight'

  useEffect(() => {
    const c = cv.current!.getContext('2d')!, still = isStill()
    let W = 1, H = 1
    const size = () => { const d = Math.min(devicePixelRatio, 1.5); W = cv.current!.clientWidth; H = cv.current!.clientHeight; cv.current!.width = W * d; cv.current!.height = H * d; c.setTransform(d, 0, 0, d, 0, 0) }
    const ro = new ResizeObserver(size)
    ro.observe(cv.current!)
    size()
    const reeds = Array.from({ length: 130 }, () => ({ x: Math.random(), h: rnd(0.08, 0.3), z: Math.random(), p: rnd(0, 6.3), cut: 0 }))
    let duel: D = newDuel(), t = 0, slow = 0, freeze = 0, shake = 0, shatter = 0, finish = 0, lose = 0
    let foe: { s: 'idle' | 'windup' | 'recover' | 'stagger'; until: number; from: number; impact: number; combo: number } = { s: 'idle', until: 1400, from: 0, impact: 0, combo: 0 }
    let press: number | null = null, pressLock = 0, swing = 0, guard = 0, atkLock = 0, resolved = true, opening = true
    const sparks: { x: number; y: number; vx: number; vy: number; l: number }[] = []
    const spark = (n: number) => { if (!still) for (let i = 0; i < n; i++) sparks.push({ x: W / 2, y: H * 0.6, vx: rnd(-320, 320), vy: rnd(-380, 60), l: rnd(0.25, 0.6) }) }
    const strike = (v: ReturnType<typeof judge>) => {
      resolved = true
      const before = duel
      duel = afterStrike(duel, v)
      if (v === 'clean' || v === 'deflect') {
        sfx('clash'); spark(v === 'clean' ? 26 : 14); guard = t + 160
        if (!still) { freeze = 60; shake = v === 'clean' ? 3 : 1.5 }
        if (duel.streak > 0 && duel.streak % 3 === 0 && !still) { slow = 1000; setSay('Three clean deflects. Time slows.') } else setSay(`${v === 'clean' ? 'Clean deflect' : 'Deflect'}. Balance broken ${Math.round(duel.balance * 100)}%.`)
        foe = { ...foe, s: foe.combo > 0 ? 'recover' : 'stagger', from: t, until: t + (foe.combo > 0 ? 130 : 640) }
      } else {
        sfx('paper'); if (!still) shake = 3
        setSay(`${v === 'early' ? 'Too early' : 'Struck'}. ${MAX_HITS - duel.hits} left.`)
        foe = { ...foe, s: 'recover', from: t, until: t + 620, combo: 0 }
      }
      if (duel.state === 'broken') { sfx('bell'); shatter = 0.001; setSay('The moon breaks. Attack to finish.') }
      if (duel.state === 'lost' && before.state === 'fight') { setSay('Ink floods in.'); lose = 0.001; window.setTimeout(() => setScreen('lost'), still ? 0 : 900) }
    }
    act.current.deflect = () => {
      if (!live.current || duel.state !== 'fight' || t < pressLock) return
      guard = t + 180
      // The first press of a wind-up is the one that counts, so hammering the key is always too early.
      if (press === null) press = t
      const good = foe.s === 'windup' && !resolved && t >= foe.impact
      if (good) strike(judge(press, foe.impact, modeRef.current))
      // A wasted press costs a moment, so hammering the key cannot win.
      pressLock = t + (foe.s === 'windup' && Math.abs(t - foe.impact) <= WINDOWS[modeRef.current].deflect ? 150 : 460)
    }
    act.current.attack = () => {
      if (!live.current || t < atkLock) return
      if (duel.state === 'broken') {
        duel = afterAttack(duel, true); swing = t + 200; sfx('draw'); sfx('clash'); finish = 0.001
        if (!still) freeze = 200
        reeds.forEach((r) => { r.cut = 0.001 })
        setUi({ duelWon: true })
        window.setTimeout(() => setScreen('won'), still ? 200 : 1900)
        return
      }
      if (duel.state !== 'fight') return
      atkLock = t + 380; swing = t + 180; sfx('draw')
      const open = (foe.s === 'recover' || foe.s === 'stagger') && opening
      if (open) opening = false
      duel = afterAttack(duel, open)
      if (open) { spark(8); setSay(`Hit. Balance broken ${Math.round(duel.balance * 100)}%.`) }
      if (duel.state === ('broken' as D['state'])) { sfx('bell'); shatter = 0.001; setSay('The moon breaks. Attack to finish.') }
    }
    const img = (src: string) => { const i = new Image(); i.src = src; return i }
    const bgImg = img(`/art/duel-${innerWidth < 768 ? 800 : 1600}.webp`), moonImg = img('/sprites/moon.webp')
    const sprites = Object.fromEntries(POSES.map((p) => [p, img(`/sprites/${p}.webp`)]))
    const shadows = new Map<string, HTMLCanvasElement>()
    const black = (p: string) => {
      const i = sprites[p]
      if (!shadows.has(p)) { const o = document.createElement('canvas'); o.width = o.height = 480; const q = o.getContext('2d')!; q.drawImage(i, 0, 0, 480, 480); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#04060c'; q.fillRect(0, 0, 480, 480); shadows.set(p, o) }
      return shadows.get(p)!
    }
    // Sprites are 3.6 m square with the ground 87.5% of the way down.
    function fighter(pose: string, x: number, g: number, dir: number, k: number, mono: boolean) {
      const i = sprites[pose], s = 500 * k
      if (!i.complete || !i.naturalWidth) return
      c.save(); c.translate(x, g); c.scale(dir, 1); c.drawImage(mono ? black(pose) : i, -s / 2, -s * 0.875 + Math.sin(t * 0.002 + dir) * 1.5, s, s); c.restore()
    }
    const tick = (_: number, ms: number) => {
      if (document.hidden) return
      ms = Math.min(50, ms)
      if (freeze > 0) { freeze -= ms; ms = 0 }
      const dt = ms * (slow > 0 ? 0.35 : 1)
      slow = Math.max(0, slow - ms)
      t += dt
      // opponent
      if (live.current && duel.state === 'fight') {
        if (foe.s === 'windup') {
          if (!resolved && t >= foe.impact && press !== null && press >= foe.impact - WINDOWS[modeRef.current].deflect) strike(judge(press, foe.impact, modeRef.current))
          else if (!resolved && t > foe.impact + WINDOWS[modeRef.current].deflect) strike(judge(press !== null && press > foe.from ? press : null, foe.impact, modeRef.current) === 'early' ? 'early' : 'miss')
        } else if (t >= foe.until) {
          const chain = foe.combo > 0, wind = chain ? rnd(400, 520) : rnd(560, 860)
          foe = { s: 'windup', from: t, until: 0, impact: t + wind, combo: chain ? foe.combo - 1 : Math.random() < 0.35 + duel.balance * 0.3 ? (Math.random() < 0.4 ? 2 : 1) : 0 }
          press = null; resolved = false; opening = true
        }
        if (foe.s === 'stagger' && t >= foe.until - 1) foe = { ...foe, s: 'recover', until: t + rnd(350, 900) }
      }
      // what the opponent is doing, for anything that cannot read the canvas (tests included)
      cv.current!.dataset.phase = duel.state !== 'fight' ? duel.state : foe.s === 'windup' && foe.impact - t < 45 ? 'strike' : foe.s
      if (shatter > 0) shatter = Math.min(1, shatter + ms / 1400)
      if (finish > 0) finish = Math.min(1, finish + ms / 1500)
      if (lose > 0) lose = Math.min(1, lose + ms / 800)
      shake *= 0.86
      // ---------- draw ----------
      c.save()
      if (shake > 0.2) c.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2)
      const mono = finish > 0 && finish < 0.28, g = H * 0.84, R = Math.min(W * 0.42, H * 0.36), mxp = W / 2, myp = H * 0.42
      c.fillStyle = mono ? '#dfe5ec' : '#070b18'; c.fillRect(-9, -9, W + 18, H + 18)
      if (!mono && bgImg.complete && bgImg.naturalWidth) { const q = Math.max((W + 18) / 16, (H + 18) / 9), bw = q * 16, bh = q * 9; c.drawImage(bgImg, (W - bw) / 2, (H - bh) * 0.42, bw, bh) }
      const moon = () => { if (moonImg.complete && moonImg.naturalWidth && !mono) c.drawImage(moonImg, mxp - R, myp - R, R * 2, R * 2); else { c.fillStyle = '#f1f4f8'; c.beginPath(); c.arc(mxp, myp, R, 0, 7); c.fill() } }
      if (shatter <= 0) moon()
      else for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28, q = shatter * shatter; c.save(); c.translate(Math.cos(a + 0.35) * q * R * 0.9, Math.sin(a + 0.35) * q * R * 0.5 + q * H * 0.5); c.translate(mxp, myp); c.rotate((i - 4) * q * 0.3); c.translate(-mxp, -myp); c.globalAlpha = (1 - q) * 0.95; c.beginPath(); c.moveTo(mxp, myp); c.arc(mxp, myp, R, a, a + 0.71); c.closePath(); c.clip(); moon(); c.restore() }
      if (duel.balance > 0 && shatter <= 0) {
        c.strokeStyle = '#0B1020'; c.lineWidth = 2.5; c.lineJoin = 'round'
        for (const pts of CRACKS) { const n = Math.ceil(pts.length * duel.balance); c.beginPath(); pts.slice(0, n).forEach(([x, y], i) => (i ? c.lineTo(mxp + x * R, myp + y * R) : c.moveTo(mxp + x * R, myp + y * R))); c.stroke() }
      }
      const gd = c.createLinearGradient(0, g - 40, 0, H); gd.addColorStop(0, mono ? 'rgba(4,6,12,0)' : 'rgba(6,10,20,0)'); gd.addColorStop(0.35, mono ? '#04060c' : 'rgba(5,8,16,.92)'); gd.addColorStop(1, '#03050a'); c.fillStyle = gd; c.fillRect(-9, g - 40, W + 18, H - g + 49)
      const k = Math.min(1.35, Math.max(0.62, Math.min(H / 620, W / 620))), gap = Math.min(W * 0.2, 118 * k)
      let pose = 'foe-idle', fl = 0
      if (foe.s === 'windup') { const q = Math.min(1, (t - foe.from) / Math.max(1, foe.impact - foe.from)); pose = q > 0.93 ? 'foe-strike' : q > 0.16 ? 'foe-windup' : 'foe-idle'; fl = q > 0.93 ? 0.5 : -0.1 * q }
      if (foe.s === 'recover') { pose = 'foe-recover'; fl = 0.25 }
      if (foe.s === 'stagger') { pose = 'foe-stagger'; fl = -0.3 }
      if (duel.state === 'broken') pose = 'foe-stagger'
      if (finish > 0.1) { c.globalAlpha = Math.max(0, 1 - (finish - 0.1) / 0.9); pose = 'foe-recover' }
      fighter(pose, mxp + gap - fl * 60 * k, g + 6, -1, k, mono)
      c.globalAlpha = 1
      fighter(t < swing || finish > 0.02 ? 'hero-attack' : t < guard ? 'hero-deflect' : 'hero-guard', mxp - gap + (t < swing ? 34 * k : 0) + (finish > 0.02 ? gap * 2.1 : 0), g + 6, 1, k, mono)
      // moonlight runs down the blade as it rises: the tell
      if (foe.s === 'windup') { const q = (t - foe.from) / (foe.impact - foe.from); if (q > 0.12 && q < 0.5) { c.fillStyle = `rgba(255,244,210,${1 - Math.abs(q - 0.3) * 5})`; const x = mxp + gap + 20 * k, y = g - 250 * k; c.beginPath(); c.moveTo(x - 24, y); c.lineTo(x, y - 3); c.lineTo(x + 24, y); c.lineTo(x, y + 3); c.fill() } }
      c.lineCap = 'round'
      for (const r of reeds) {
        const near = r.z > 0.5, x = r.x * W, base = g + (near ? 20 + r.z * 40 : 4), h = r.h * H * (near ? 1.1 : 0.7), sway = (Math.sin(t * 0.0016 + r.p) * 0.12 + u.wind * 0.22) * h, lineY = H * 0.78 - (x / W - 0.5) * H * 0.14
        c.strokeStyle = near ? '#04070d' : '#16233c'; c.lineWidth = near ? 2.4 + r.z * 1.6 : 1.4
        if (finish > 0.14 && base - h < lineY) { const q = (finish - 0.14) / 0.86; c.beginPath(); c.moveTo(x, base); c.lineTo(x + sway * 0.4, lineY); c.stroke(); c.save(); c.translate(x + sway * 0.4 + q * 40, lineY + q * q * H * 0.4); c.rotate(q * 1.6); c.beginPath(); c.moveTo(0, 0); c.lineTo(sway * 0.6, base - h - lineY); c.stroke(); c.restore() }
        else { c.beginPath(); c.moveTo(x, base); c.quadraticCurveTo(x + sway * 0.2, base - h * 0.6, x + sway, base - h); c.stroke() }
      }
      c.fillStyle = '#ffe0a0'
      for (let i = sparks.length; i--;) { const s = sparks[i]; s.l -= dt / 1000; if (s.l <= 0) { sparks.splice(i, 1); continue } s.vy += 900 * dt / 1000; s.x += s.vx * dt / 1000; s.y += s.vy * dt / 1000; c.fillRect(s.x, s.y, 3, 3) }
      if (finish > 0 && finish < 0.4) { c.strokeStyle = '#fff6da'; c.lineWidth = 5 * (1 - finish / 0.4); c.beginPath(); c.moveTo(0, H * 0.85); c.lineTo(W, H * 0.71); c.stroke() }
      // ink closes in from the edges as you are struck
      const ink = duel.hits / MAX_HITS * 0.7 + lose * 2.4
      if (ink > 0 && finish <= 0) { const v = c.createRadialGradient(W / 2, H / 2, Math.max(0, Math.hypot(W, H) * (0.5 - ink * 0.22)), W / 2, H / 2, Math.hypot(W, H) * 0.56); v.addColorStop(0, `rgba(3,5,10,${Math.min(1, lose * 1.4)})`); v.addColorStop(1, 'rgba(3,5,10,1)'); c.fillStyle = v; c.fillRect(-9, -9, W + 18, H + 18) }
      c.restore()
    }
    gsap.ticker.add(tick)
    const key = (e: KeyboardEvent) => { if (e.repeat || e.ctrlKey || e.metaKey) return; const q = e.key.toLowerCase(); if (q === 'j') act.current.attack(); if (q === 'k') act.current.deflect() }
    addEventListener('keydown', key)
    return () => { gsap.ticker.remove(tick); removeEventListener('keydown', key); ro.disconnect() }
  }, [round])
  const start = () => { setSay('Watch the blade. Deflect as it lands.'); setScreen('fight'); setRound(round + 1) }
  const tap = (f: 'attack' | 'deflect') => ({ onPointerDown: () => act.current[f](), onClick: (e: React.MouseEvent) => { if (e.detail === 0) act.current[f]() } })
  const over = screen !== 'fight'
  return (
    <Dialog title="The duel" hideTitle kind="" onClose={onClose} className="h-dvh w-screen bg-night">
      <div className="flex flex-wrap items-center gap-x-4 border-b border-gold/40 bg-night px-3">
        <h2 className="display text-xl">The duel</h2>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={mode === 'practice'} onChange={(e) => setMode(e.target.checked ? 'practice' : 'normal')} />Practice timing</label>
        <button className="lnk ml-auto" onClick={() => setScreen('skipped')}>Skip the duel</button>
        <button className="icon-btn" aria-label="Leave the duel" onClick={onClose}><X aria-hidden /></button>
      </div>
      <div className="relative min-h-0 flex-1">
        <canvas ref={cv} className="absolute inset-0 h-full w-full" role="img" aria-label="Two swordsmen facing each other in moonlit grass" />
        {over && (
          <div className="absolute inset-0 grid place-items-center bg-night/60 p-4">
            <div className="paper fade-in w-full max-w-md p-7 text-center">
              {screen === 'ready' && <><h3 className="display text-3xl">Under the moon</h3><p className="mt-2">A glint runs along the blade before each strike. Deflect just as it lands. Attack in the opening after. Break the moon, then finish.</p><p className="data mt-3">J attack, K deflect, or the buttons below.</p><button className="btn btn-dark mt-5" autoFocus onClick={start}>Begin</button></>}
              {screen === 'lost' && <><h3 className="display text-3xl">The ink takes you</h3><p className="mt-2">Nothing is lost. Try again, or switch on practice timing.</p><button className="btn btn-dark mt-5" autoFocus onClick={start}>Rise again</button></>}
              {(screen === 'won' || screen === 'skipped') && <><h3 className="display text-3xl">{screen === 'won' ? 'The moon is yours' : 'Walked past in peace'}</h3>{portfolio.secret && <><p className="mt-3">A secret about {portfolio.name.first}:</p><p className="head mt-1 text-xl">{portfolio.secret}</p></>}<div className="mt-5 flex flex-wrap justify-center gap-3"><button className="btn btn-dark" autoFocus onClick={start}>Fight again</button><button className="btn" onClick={onClose}>Return</button></div></>}
            </div>
          </div>
        )}
      </div>
      <div className="border-t border-gold/40 bg-night p-3">
        <p role="status" className="min-h-7 text-center">{screen === 'fight' ? say : ''}</p>
        <div className="mx-auto grid max-w-lg grid-cols-2 gap-3">
          <button className="btn btn-dark touch-none select-none !min-h-14" disabled={over} {...tap('attack')}>Attack <span className="data text-mist">J</span></button>
          <button className="btn btn-gold touch-none select-none !min-h-14" disabled={over} {...tap('deflect')}>Deflect <span className="data">K</span></button>
        </div>
      </div>
    </Dialog>
  )
}
