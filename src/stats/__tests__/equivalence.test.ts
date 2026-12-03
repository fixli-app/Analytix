import { describe, expect, it } from 'vitest'
import { oneSampleEquivalence, pairedEquivalence, twoSampleEquivalence } from '../equivalence'

describe('equivalence tests', () => {
  it('calculates a one-sample TOST result with both sides', () => {
    const result = oneSampleEquivalence([2, 3, 5, 4, 6], 3, -1, 1)

    expect(result.mode).toBe('one-sample')
    expect(result.difference).toBe(1)
    expect(result.degreesOfFreedom).toBe(4)
    expect(result.pValue).toBeGreaterThan(0)
    expect(result.pValue).toBeLessThan(1)
    expect(result.confidenceInterval).toHaveLength(2)
  })

  it('calculates a paired TOST result', () => {
    const result = pairedEquivalence([10, 11, 13, 14, 16], [9, 11, 12, 13, 15], -1, 1)

    expect(result.mode).toBe('paired')
    expect(result.difference).toBeCloseTo(0.8, 12)
    expect(result.lowerTestStatistic).toBeGreaterThan(0)
  })

  it('calculates a Welch-style two-sample TOST result', () => {
    const result = twoSampleEquivalence([2, 3, 5, 4, 6], [3, 4, 6, 5, 7], -1.5, 1.5)

    expect(result.mode).toBe('two-sample')
    expect(result.difference).toBeCloseTo(-1, 12)
    expect(result.degreesOfFreedom).toBeGreaterThan(0)
  })

  it('rejects invalid bounds and undersized samples', () => {
    expect(() => oneSampleEquivalence([1, 2, 3], 2, 1, -1)).toThrow(
      'Equivalence bounds must be finite and the lower bound must be below the upper bound.',
    )
    expect(() => oneSampleEquivalence([1], 1, -1, 1)).toThrow(
      'At least two observations are required.',
    )
  })
})
