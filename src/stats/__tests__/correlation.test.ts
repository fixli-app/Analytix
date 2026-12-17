import { describe, expect, it } from 'vitest'
import { correlation } from '../correlation'
import reference from './fixtures/pearson-correlation-scipy.json'

describe('correlation', () => {
  it.each(Object.entries(reference.cases))(
    'matches SciPy 1.18.1 Pearson outputs for %s',
    (_name, fixture) => {
      const result = correlation(fixture.first, fixture.second, fixture.alpha)

      expect(result.count).toBe(fixture.count)
      expect(result.correlation).toBeCloseTo(fixture.correlation, 10)
      expect(result.covariance).toBeCloseTo(fixture.covariance, 10)
      if (fixture.statistic === null) {
        expect(result.statistic).toBe(Number.POSITIVE_INFINITY)
      } else {
        expect(result.statistic).toBeCloseTo(fixture.statistic, 10)
      }
      expect(result.degreesOfFreedom).toBe(fixture.degreesOfFreedom)
      if (fixture.pValue > 0 && fixture.pValue < 1e-8) {
        expect(Math.abs(result.pValue / fixture.pValue - 1)).toBeLessThan(1e-8)
      } else {
        expect(result.pValue).toBeCloseTo(fixture.pValue, 8)
      }
      expect(result.alpha).toBe(fixture.alpha)
      expect(result.confidenceInterval[0]).toBeCloseTo(fixture.confidenceInterval[0], 6)
      expect(result.confidenceInterval[1]).toBeCloseTo(fixture.confidenceInterval[1], 6)
    },
  )

  it('matches a five-pair Pearson correlation fixture', () => {
    const result = correlation([1, 2, 3, 4, 5], [5, 3, 4, 1, 2])

    expect(result.count).toBe(5)
    expect(result.correlation).toBeCloseTo(-0.8, 12)
    expect(result.covariance).toBe(-2)
    expect(result.statistic).toBeCloseTo(-2.3094010767585034, 12)
    expect(result.degreesOfFreedom).toBe(3)
    expect(result.pValue).toBeCloseTo(0.10408803867428995, 12)
    expect(result.confidenceInterval[0]).toBeCloseTo(-0.9861961933012714, 12)
    expect(result.confidenceInterval[1]).toBeCloseTo(0.27964004196935505, 12)
  })

  it('omits a pair if either observation is missing', () => {
    const result = correlation([1, 2, null, 4, 5, 6], [1, 3, 3, 2, 5, 4])

    expect(result.count).toBe(5)
  })

  it('handles perfect positive correlation explicitly', () => {
    const result = correlation([1, 2, 3, 4], [2, 4, 6, 8])

    expect(result.correlation).toBe(1)
    expect(result.pValue).toBe(0)
    expect(result.confidenceInterval).toEqual([1, 1])
  })

  it('rejects mismatched, undersized, non-finite, constant, and invalid-alpha inputs', () => {
    expect(() => correlation([1, 2], [1])).toThrow(
      'Correlation columns must have the same number of rows.',
    )
    expect(() => correlation([1, 2, 3], [2, 1, 4])).toThrow(
      'At least four complete pairs are required for correlation and confidence intervals.',
    )
    expect(() => correlation([1, 2, Number.NaN, 4], [2, 1, 3, 4])).toThrow(
      'Correlation columns contain non-finite values.',
    )
    expect(() => correlation([1, 1, 1, 1], [1, 2, 3, 4])).toThrow('Correlation columns must vary.')
    expect(() => correlation([1, 2, 3, 4], [4, 3, 2, 1], 0)).toThrow(
      'Alpha must be greater than 0 and less than 1.',
    )
  })
})
