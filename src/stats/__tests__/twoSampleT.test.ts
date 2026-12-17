import { describe, expect, it } from 'vitest'
import { twoSampleT } from '../twoSampleT'
import reference from './fixtures/t-test-scipy.json'

describe('twoSampleT', () => {
  it('matches a hand-calculated equal-size Welch fixture', () => {
    const result = twoSampleT([5, 7, 8, 6, 9], [2, 3, 4, 5, 6])

    expect(result.count1).toBe(5)
    expect(result.count2).toBe(5)
    expect(result.mean1).toBe(7)
    expect(result.mean2).toBe(4)
    expect(result.standardError).toBe(1)
    expect(result.statistic).toBe(3)
    expect(result.degreesOfFreedom).toBe(8)
    expect(result.pValue).toBeCloseTo(0.01707168123378411, 12)
    expect(result.confidenceInterval[0]).toBeCloseTo(0.69399586665, 10)
    expect(result.confidenceInterval[1]).toBeCloseTo(5.30600413335, 10)
  })

  it('omits explicitly missing values independently in each group', () => {
    const result = twoSampleT([5, 7, null, 8, 6, 9], [2, 3, 4, undefined, 5, 6])

    expect(result.count1).toBe(5)
    expect(result.count2).toBe(5)
    expect(result.statistic).toBe(3)
  })

  it('allows one constant group when the other group varies', () => {
    const result = twoSampleT([4, 4, 4], [1, 2, 3])

    expect(result.standardDeviation1).toBe(0)
    expect(Number.isFinite(result.statistic)).toBe(true)
  })

  it('matches SciPy 1.18.1 for unequal sizes, nonzero null difference and 90% interval', () => {
    const fixture = reference.welch
    const result = twoSampleT(fixture.first, fixture.second, fixture.nullDifference, fixture.alpha)

    expect(result.statistic).toBeCloseTo(fixture.statistic, 11)
    expect(result.degreesOfFreedom).toBeCloseTo(fixture.degreesOfFreedom, 11)
    expect(result.pValue).toBeCloseTo(fixture.pValue, 10)
    expect(result.confidenceInterval[0]).toBeCloseTo(fixture.confidenceInterval[0], 6)
    expect(result.confidenceInterval[1]).toBeCloseTo(fixture.confidenceInterval[1], 6)
  })

  it('matches the SciPy 1.18.1 small two-sided Welch tail', () => {
    const first = reference.oneTail.values
    const fixture = reference.welchTail
    const second = fixture.second

    for (const [left, right] of [
      [first, second],
      [second, first],
    ]) {
      const result = twoSampleT(left, right)
      expect(Math.abs(result.statistic)).toBeCloseTo(fixture.statistic, 11)
      expect(result.degreesOfFreedom).toBe(fixture.degreesOfFreedom)
      expect(Math.abs(result.pValue / fixture.pValue - 1)).toBeLessThan(1e-9)
    }
  })

  it('rejects invalid alpha, non-finite observations, undersized, and constant groups', () => {
    expect(() => twoSampleT([1, 2], [3, 4], 0, 0)).toThrow(
      'Alpha must be greater than 0 and less than 1.',
    )
    expect(() => twoSampleT([1, Number.NaN], [3, 4])).toThrow(
      'The groups contain non-finite values.',
    )
    expect(() => twoSampleT([1], [3, 4])).toThrow(
      'At least two observations are required in each group.',
    )
    expect(() => twoSampleT([4, 4], [8, 8])).toThrow(
      'Both groups are constant; the t-test cannot be calculated.',
    )
  })
})
