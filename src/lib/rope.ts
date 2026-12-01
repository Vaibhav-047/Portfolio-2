export type Pt = { x: number; y: number; px: number; py: number }
export const makeRope = (n: number, x: number, y: number): Pt[] => Array.from({ length: n }, () => ({ x, y, px: x, py: y }))
/** One Verlet step. The first point stays on `head`; the last follows `tip`, or falls freely when it is null. */
export function stepRope(r: Pt[], head: { x: number; y: number }, tip: { x: number; y: number } | null, length: number, gravity: number, dt: number) {
  const seg = length / (r.length - 1), last = r.length - 1
  const pin = () => {
    r[0].x = head.x; r[0].y = head.y
    if (tip) { r[last].x = tip.x; r[last].y = tip.y }
  }
  for (const p of r) {
    const vx = (p.x - p.px) * 0.99, vy = (p.y - p.py) * 0.99
    p.px = p.x; p.py = p.y
    p.x += vx; p.y += vy + gravity * dt * dt
  }
  for (let k = 0; k < 24; k++) {
    pin()
    for (let i = 0; i < last; i++) {
      const a = r[i], b = r[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6
      if (d <= seg) continue // a rope pulls but never pushes
      const q = (d - seg) / d / 2
      a.x += dx * q; a.y += dy * q; b.x -= dx * q; b.y -= dy * q
    }
  }
  pin()
}
