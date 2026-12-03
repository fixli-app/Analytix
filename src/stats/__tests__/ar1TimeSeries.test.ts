import { describe, expect, it } from 'vitest'
import { analyzeTimeSeries } from '../timeSeries'

describe('AR(1) time-series precursor', () => {
  it('fits and forecasts a stable AR(1)-like series', () => {
    const result = analyzeTimeSeries([10, 11, 12, 13, 12, 11, 10, 11], {
      method: 'ar1',
      forecastHorizon: 3,
    })

    expect(result.method).toBe('ar1')
    expect(result.forecasts).toHaveLength(3)
    expect(result.rootMeanSquareError).not.toBeNull()
  })

  it('rejects short series and invalid horizons', () => {
    expect(() => analyzeTimeSeries([1, 2, 3], { method: 'ar1', forecastHorizon: 2 })).toThrow(
      'at least four',
    )
    expect(() => analyzeTimeSeries([1, 2, 3, 4], { method: 'ar1', forecastHorizon: 101 })).toThrow(
      'horizon',
    )
  })
})
