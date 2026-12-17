import { describe, expect, it } from 'vitest'
import { pairedT } from '../pairedT'
import reference from './fixtures/t-test-scipy.json'

describe('pairedT', () => {
  it('tests within-row differences and returns a confidence interval', () => {
    const result = pairedT([8, 6, 9, 7, 10], [6, 5, 7, 5, 8])

    expect(result.pairCount).toBe(5)
    expect(result.meanDifference).toBeCloseTo(1.8, 12)
    expect(result.standardDeviation).toBeCloseTo(Math.sqrt(0.2), 12)
    expect(result.statistic).toBeCloseTo(9, 12)
    expect(result.degreesOfFreedom).toBe(4)
    expect(result.pValue).toBeCloseTo(0.000842, 5)
    expect(result.confidenceInterval[0]).toBeCloseTo(1.244711, 5)
    expect(result.confidenceInterval[1]).toBeCloseTo(2.355289, 5)
  })

  it('omits a pair if either observation is missing', () => {
    const result = pairedT([8, null, 9, 7, 10], [6, 5, 6, 5, 8])

    expect(result.pairCount).toBe(4)
    expect(result.meanDifference).toBe(2.25)
  })

  it('matches SciPy 1.18.1 for complete pairs, a nonzero null and 90% interval', () => {
    const fixture = reference.paired
    const result = pairedT(fixture.first, fixture.second, fixture.nullDifference, fixture.alpha)

    expect(result.pairCount).toBe(6)
    expect(result.statistic).toBeCloseTo(fixture.statistic, 11)
    expect(result.degreesOfFreedom).toBe(fixture.degreesOfFreedom)
    expect(result.pValue).toBeCloseTo(fixture.pValue, 8)
    expect(result.confidenceInterval[0]).toBeCloseTo(fixture.confidenceInterval[0], 6)
    expect(result.confidenceInterval[1]).toBeCloseTo(fixture.confidenceInterval[1], 6)
  })

  it('retains the SciPy 1.18.1 small two-sided tail for paired differences', () => {
    const fixture = reference.oneTail
    const result = pairedT(
      fixture.values,
      fixture.values.map(() => 0),
    )

    expect(Math.abs(result.pValue / fixture.pValue - 1)).toBeLessThan(1e-9)
  })

  it('rejects mismatched column lengths and non-finite observations', () => {
    expect(() => pairedT([1, 2], [1])).toThrow('Paired columns must have the same number of rows.')
    expect(() => pairedT([1, Number.NaN], [1, 2])).toThrow(
      'Paired columns contain non-finite values.',
    )
  })

  it('rejects undersized and constant difference samples', () => {
    expect(() => pairedT([1, 2], [0, 1])).toThrow('A one-sample t-test requires varying values.')
    expect(() => pairedT([1], [1])).toThrow(
      'At least two observations are required for a one-sample t-test.',
    )
  })
})
