import { expect, it } from 'vitest'
import { along, axisCut, strokePlane } from './cut'

it('sweeps a plane through the eye, and none for a stroke with no length', () => {
  const p = strokePlane([0, 2, 5], [-1, 0, -1], [1, 0, -1])!
  expect(Math.abs(p.n[1])).toBeCloseTo(1)
  expect(p.d * p.n[1]).toBeCloseTo(2)
  expect(strokePlane([0, 0, 0], [0, 0, -1], [0, 0, -2])).toBeNull()
})
it('finds the height of a cut, level and slanted, and refuses a blade running along the stalk', () => {
  expect(axisCut([3, 0, -4], [0, 1, 0], [0, 1, 0], 2)).toBeCloseTo(2)
  const s = Math.SQRT1_2
  expect(axisCut([1, 0, 0], [0, 1, 0], [s, s, 0], 3 * s)).toBeCloseTo(2)
  expect(axisCut([0, 0, 0], [0, 1, 0], [1, 0, 0], 1)).toBeNull()
})
it('only reaches as far as the stroke', () => {
  expect(along(50, 9, [0, 0], [100, 0])).toBeCloseTo(0.5)
  expect(along(130, 0, [0, 0], [100, 0])).toBeCloseTo(1.3)
})
