import { describe, expect, it } from 'vitest'
import { manova } from '../manova'

describe('MANOVA', () => {
  it('fits two groups across two response variables', () => {
    const result = manova(
      [
        [1, 2, 4, 7, 9, 11],
        [2, 5, 3, 8, 11, 9],
      ],
      ['A', 'A', 'A', 'B', 'B', 'B'],
    )

    expect(result.count).toBe(6)
    expect(result.responseCount).toBe(2)
    expect(result.groupCount).toBe(2)
    expect(result.wilksLambda).toBeGreaterThanOrEqual(0)
    expect(result.wilksLambda).toBeLessThanOrEqual(1)
    expect(result.converged).toBe(true)
  })

  it('rejects missing group structure or insufficient response variables', () => {
    expect(() => manova([[1, 2, 3]], ['A', 'A', 'A'])).toThrow('at least two')
    expect(() =>
      manova(
        [
          [1, 2, 3],
          [1, 2, 3],
        ],
        ['A', 'A', 'A'],
      ),
    ).toThrow('at least two groups')
  })
})
