export type V3 = [number, number, number]
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

/** The plane a stroke sweeps: through the eye and both ends of the stroke. Null when the ends coincide. */
export function strokePlane(eye: V3, r0: V3, r1: V3): { n: V3; d: number } | null {
  const c = cross(norm(r0), norm(r1))
  if (Math.hypot(...c) < 1e-4) return null
  const n = norm(c)
  return { n, d: dot(n, eye) }
}
/** Where a line from o along a meets the plane, as a distance along a. Null when they run nearly parallel. */
export function axisCut(o: V3, a: V3, n: V3, d: number): number | null {
  const k = dot(n, a)
  return Math.abs(k) < 0.12 ? null : (d - dot(n, o)) / k
}
/** How far along the stroke a screen point lies: 0 at its start, 1 at its end. */
export function along(x: number, y: number, s: [number, number], e: [number, number]) {
  const dx = e[0] - s[0], dy = e[1] - s[1]
  return ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy)
}
