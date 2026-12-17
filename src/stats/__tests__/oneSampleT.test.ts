import { describe, expect, it } from 'vitest'
import { oneSampleT } from '../oneSampleT'
import reference from './fixtures/t-test-scipy.json'

describe('oneSampleT', () => {
  it('matches a hand-calculated five-observation reference fixture', () => {
    const result = oneSampleT([2, 3, 5, 4, 6], 3)

    expect(result.count).toBe(5)
    expect(result.mean).toBe(4)
    expect(result.standardDeviation).toBeCloseTo(Math.sqrt(2.5), 12)
    expect(result.statistic).toBeCloseTo(Math.SQRT2, 12)
    expect(result.degreesOfFreedom).toBe(4)
    expect(result.pValue).toBeCloseTo(0.2301996410804992, 12)
    expect(result.confidenceInterval[0]).toBeCloseTo(2.036756, 5)
    expect(result.confidenceInterval[1]).toBeCloseTo(5.963244, 5)
  })

  it('omits explicitly missing observations and reports the analyzed count', () => {
    const result = oneSampleT([2, null, 3, 5, undefined, 4, 6], 3)

    expect(result.count).toBe(5)
    expect(result.statistic).toBeCloseTo(Math.SQRT2, 12)
  })

  it('supports a caller-selected significance level', () => {
    const result = oneSampleT([2, 3, 5, 4, 6], 3, 0.1)

    expect(result.alpha).toBe(0.1)
    expect(result.confidenceInterval[0]).toBeGreaterThan(2.036756)
  })

  it('matches SciPy 1.18.1 for a nonzero null mean and 90% confidence interval', () => {
    const fixture = reference.one
    const result = oneSampleT(fixture.values, fixture.nullMean, fixture.alpha)

    expect(result.statistic).toBeCloseTo(fixture.statistic, 11)
    expect(result.degreesOfFreedom).toBe(fixture.degreesOfFreedom)
    expect(result.pValue).toBeCloseTo(fixture.pValue, 8)
    expect(result.confidenceInterval[0]).toBeCloseTo(fixture.confidenceInterval[0], 6)
    expect(result.confidenceInterval[1]).toBeCloseTo(fixture.confidenceInterval[1], 6)
  })

  it('matches the SciPy 1.18.1 small two-sided tail for either sign', () => {
    const fixture = reference.oneTail
    const values = fixture.values

    for (const sample of [values, values.map((value) => -value)]) {
      const result = oneSampleT(sample)
      expect(Math.abs(result.statistic)).toBeCloseTo(fixture.statistic, 11)
      expect(result.degreesOfFreedom).toBe(fixture.degreesOfFreedom)
      expect(Math.abs(result.pValue / fixture.pValue - 1)).toBeLessThan(1e-9)
    }
  })

  it('rejects invalid alpha and non-finite observations', () => {
    expect(() => oneSampleT([1, 2], 0, 1)).toThrow('Alpha must be greater than 0 and less than 1.')
    expect(() => oneSampleT([1, Number.NaN], 0)).toThrow('The column contains non-finite values.')
  })

  it('rejects undersized, empty, and constant samples', () => {
    expect(() => oneSampleT([2])).toThrow(
      'At least two observations are required for a one-sample t-test.',
    )
    expect(() => oneSampleT([null, undefined])).toThrow('The column contains no numeric values.')
    expect(() => oneSampleT([4, 4, 4])).toThrow('A one-sample t-test requires varying values.')
  })
})
