import { describe, expect, it } from 'vitest'
import { analyzeTimeSeries } from '../timeSeries'

describe('analyzeTimeSeries', () => {
  it('fits a linear trend with QR and forecasts future observations', () => {
    const values = Array.from({ length: 10 }, (_, index) => 4 + 2 * (index + 1))
    const result = analyzeTimeSeries(values, {
      method: 'linearTrend',
      forecastHorizon: 2,
    })

    expect(result.trendCoefficients?.intercept).toBeCloseTo(4, 12)
    expect(result.trendCoefficients?.slope).toBeCloseTo(2, 12)
    expect(result.rSquared).toBeCloseTo(1, 12)
    expect(result.forecasts.map((point) => point.value)).toEqual([
      expect.closeTo(26, 12),
      expect.closeTo(28, 12),
    ])
  })

  it('fits a constrained ARIMA(1,1,0) method and returns forecasts', () => {
    const result = analyzeTimeSeries([1, 3, 6, 10, 15, 21], {
      method: 'arima110',
      forecastHorizon: 2,
    })

    expect(result.method).toBe('arima110')
    expect(result.forecasts).toHaveLength(2)
    expect(result.forecasts[0].lower).toBeLessThanOrEqual(result.forecasts[0].value)
    expect(result.forecasts[0].upper).toBeGreaterThanOrEqual(result.forecasts[0].value)
  })

  it('integrates generalized ARIMA and seasonal decomposition methods', () => {
    const arima = analyzeTimeSeries([1, 3, 6, 10, 15, 21, 28], {
      method: 'arima',
      p: 2,
      d: 1,
      q: 1,
      forecastHorizon: 3,
    })
    expect(arima.method).toBe('arima')
    expect(arima.forecasts).toHaveLength(3)

    const decomposition = analyzeTimeSeries([10, 12, 14, 16, 12, 14, 16, 18], {
      method: 'seasonalDecomposition',
      seasonLength: 4,
    })
    expect(decomposition.method).toBe('seasonalDecomposition')
    expect(decomposition.points).toHaveLength(8)
  })

  it('integrates cross-correlation for an uninterrupted second series', () => {
    const result = analyzeTimeSeries([1, 2, 3, 4, 5], {
      method: 'crossCorrelation',
      secondColumn: [2, 3, 4, 5, 6],
      maxLag: 2,
    })
    expect(result.method).toBe('crossCorrelation')
    expect(result.lagCorrelations).toHaveLength(5)
  })

  it('computes a trailing moving average without changing source row indices', () => {
    const result = analyzeTimeSeries([1, 2, null, 4, 5, 6], {
      method: 'movingAverage',
      window: 2,
    })

    expect(result.omittedCount).toBe(1)
    expect(result.points.map((point) => point.observation)).toEqual([1, 2, 4, 5, 6])
    expect(result.points.map((point) => point.fitted)).toEqual([null, 1.5, null, 4.5, 5.5])
  })

  it('computes simple and Holt exponential forecasts', () => {
    const simple = analyzeTimeSeries([10, 12, 14], {
      method: 'simpleExponential',
      alpha: 0.5,
      forecastHorizon: 2,
    })
    expect(simple.points.map((point) => point.fitted)).toEqual([null, 10, 11])
    expect(simple.forecasts.map((point) => point.value)).toEqual([12.5, 12.5])

    const holt = analyzeTimeSeries([10, 12, 14], {
      method: 'holt',
      alpha: 1,
      beta: 1,
      forecastHorizon: 2,
    })
    expect(holt.forecasts.map((point) => point.value)).toEqual([16, 18])
  })

  it('includes approximate 95 percent forecast intervals and validates forecast and lag settings', () => {
    const trend = analyzeTimeSeries([10, 13, 13, 18, 17], {
      method: 'linearTrend',
      forecastHorizon: 2,
    })
    expect(trend.forecasts).toHaveLength(2)
    trend.forecasts.forEach((forecast) => {
      expect(forecast.lower).toBeLessThan(forecast.value)
      expect(forecast.upper).toBeGreaterThan(forecast.value)
    })

    const result = analyzeTimeSeries([1, -1, 1, -1, 1, -1], {
      method: 'acf',
      maxLag: 3,
    })
    expect(result.lagCorrelations[0].acf).toBe(1)
    expect(result.lagCorrelations[1].acf).toBeCloseTo(-5 / 6, 12)
    expect(result.lagCorrelations[1].pacf).toBeCloseTo(-5 / 6, 12)
    expect(result.lagCorrelations).toHaveLength(4)
    expect(() => analyzeTimeSeries([1, 2, 3], { method: 'holt', forecastHorizon: 0 })).toThrow(
      'Enter a forecast horizon',
    )
    expect(() => analyzeTimeSeries([1, 2, 3], { method: 'acf', maxLag: 3 })).toThrow(
      'Maximum lag must be',
    )
    expect(() => analyzeTimeSeries([1, null, 2, 3], { method: 'acf', maxLag: 1 })).toThrow(
      'ACF and PACF require an uninterrupted series',
    )
    expect(() =>
      analyzeTimeSeries([1, null, 2, 3, 4, 5, 6, 7, 8], {
        method: 'winters',
        seasonLength: 4,
        forecastHorizon: 2,
      }),
    ).toThrow('Winters smoothing requires an uninterrupted series')
  })
})
