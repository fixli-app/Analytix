import { describe, expect, it } from 'vitest'
import {
  crossCorrelation,
  generalizedArimaForecast,
  seasonalDecomposition,
} from '../advancedTimeSeries'

describe('advanced time series', () => {
  it('decomposes additive seasonal observations', () => {
    const result = seasonalDecomposition([10, 12, 14, 16, 12, 14, 16, 18, 14, 16, 18, 20], 4)
    expect(result.seasonLength).toBe(4)
    expect(result.points).toHaveLength(12)
    expect(result.points.filter((point) => point.trend !== null).length).toBeGreaterThan(0)
  })

  it('returns positive and negative lags for cross-correlation', () => {
    const result = crossCorrelation([1, 2, 3, 4, 5], [2, 3, 4, 5, 6], 2)
    expect(result.map((point) => point.lag)).toEqual([-2, -1, 0, 1, 2])
    expect(result.find((point) => point.lag === 0)?.correlation).toBeCloseTo(1, 12)
  })

  it('produces generalized ARIMA forecasts and horizon intervals', () => {
    const result = generalizedArimaForecast([1, 3, 6, 10, 15, 21, 28], 2, 1, 1, 3)
    expect(result).toHaveLength(3)
    expect(result[0].lower).toBeLessThan(result[0].value)
    expect(result[2].upper - result[2].lower).toBeGreaterThan(result[0].upper - result[0].lower)
  })

  it('rejects missing data and invalid ARIMA settings', () => {
    expect(() => seasonalDecomposition([1, null, 3, 4], 2)).toThrow('uninterrupted')
    expect(() => generalizedArimaForecast([1, 2, 3, 4], 0, 0, 0, 2)).toThrow('at least one')
  })
})
