import { describe, expect, it } from 'vitest'
import { analyzeTimeSeries } from '../timeSeries'

describe('Winters seasonal smoothing', () => {
  it('produces fitted values and forecasts for an additive seasonal series', () => {
    const result = analyzeTimeSeries([10, 12, 11, 14, 13, 16, 15, 18], {
      method: 'winters',
      seasonLength: 4,
      forecastHorizon: 4,
      alpha: 0.3,
      beta: 0.2,
      gamma: 0.2,
    })

    expect(result.method).toBe('winters')
    expect(result.count).toBe(8)
    expect(result.forecasts).toHaveLength(4)
    expect(result.window).toBe(4)
    expect(result.rootMeanSquareError).not.toBeNull()
  })

  it('requires at least two complete seasons', () => {
    expect(() =>
      analyzeTimeSeries([1, 2, 3, 4], {
        method: 'winters',
        seasonLength: 4,
        forecastHorizon: 2,
        alpha: 0.3,
        beta: 0.2,
        gamma: 0.2,
      }),
    ).toThrow('Winters smoothing requires at least two complete seasons.')
  })
})
