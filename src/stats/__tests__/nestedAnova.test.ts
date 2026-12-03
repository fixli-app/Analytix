import { describe, expect, it } from 'vitest'
import { nestedAnova } from '../nestedAnova'

describe('nested ANOVA', () => {
  it('calculates outer, nested, and residual sums of squares', () => {
    const result = nestedAnova(
      [10, 11, 12, 20, 21, 22, 30, 31, 32, 40, 41, 42],
      ['A', 'A', 'A', 'A', 'A', 'A', 'B', 'B', 'B', 'B', 'B', 'B'],
      ['A1', 'A1', 'A1', 'A2', 'A2', 'A2', 'B1', 'B1', 'B1', 'B2', 'B2', 'B2'],
    )

    expect(result.count).toBe(12)
    expect(result.outerLevelCount).toBe(2)
    expect(result.nestedLevelCount).toBe(4)
    expect(result.outerSumSquares).toBeGreaterThan(0)
    expect(result.nestedSumSquares).toBeGreaterThan(0)
  })

  it('rejects undersized and degenerate nested designs', () => {
    expect(() => nestedAnova([1, 2, 3], ['A', 'A', 'A'], ['A1', 'A1', 'A1'])).toThrow(
      'at least six',
    )
  })
})
