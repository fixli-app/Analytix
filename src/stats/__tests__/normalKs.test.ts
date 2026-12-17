import { describe, expect, it } from 'vitest'
import { normalKolmogorovSmirnov } from '../normalKs'

describe('normalKolmogorovSmirnov', () => {
  it('computes a two-sided KS statistic against a fully specified normal CDF', () => {
    const result = normalKolmogorovSmirnov([0, 0.5, 1, 1.5, 2], 1, 1)

    expect(result.count).toBe(5)
    expect(result.dPlus).toBeCloseTo(0.15865525393145707, 12)
    expect(result.dMinus).toBeCloseTo(0.15865525393145707, 12)
    expect(result.statistic).toBeCloseTo(0.15865525393145707, 12)
    expect(result.pValue).toBeGreaterThan(0.5)
  })

  it('ignores explicitly missing observations', () => {
    const result = normalKolmogorovSmirnov([0, null, 1, 2, undefined], 1, 1)

    expect(result.count).toBe(3)
  })

  it('rejects invalid mean, standard deviation, undersized, and non-finite data', () => {
    expect(() => normalKolmogorovSmirnov([1, 2], Number.NaN, 1)).toThrow(
      'The hypothesized mean must be a finite number.',
    )
    expect(() => normalKolmogorovSmirnov([1, 2], 0, 0)).toThrow(
      'The hypothesized standard deviation must be greater than 0.',
    )
    expect(() => normalKolmogorovSmirnov([1], 0, 1)).toThrow(
      'At least two observations are required for the Kolmogorov-Smirnov test.',
    )
    expect(() => normalKolmogorovSmirnov([1, Number.NaN], 0, 1)).toThrow(
      'The column contains non-finite values.',
    )
  })
})
