import { describe, expect, it } from 'vitest'
import { coxProportionalHazards } from '../coxRegression'

describe('Cox proportional hazards', () => {
  it('fits a one-predictor Cox model and reports hazard ratio', () => {
    const result = coxProportionalHazards(
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      [1, 1, 1, 1, 0, 1, 1, 0, 1, 1],
      [{ name: 'Risk score', values: [0, 0, 0, 1, 1, 1, 1, 0, 1, 0] }],
    )

    expect(result.count).toBe(10)
    expect(result.eventCount).toBe(8)
    expect(result.coefficients).toHaveLength(1)
    expect(result.coefficients[0].hazardRatio).toBeGreaterThan(0)
    expect(result.concordance).toBeGreaterThanOrEqual(0)
    expect(result.concordance).toBeLessThanOrEqual(1)
  })

  it('reports tied-event and martingale residual diagnostics', () => {
    const result = coxProportionalHazards(
      [1, 1, 2, 3, 4],
      [1, 1, 1, 0, 1],
      [{ name: 'X', values: [0, 1, 0, 1, 0] }],
    )
    expect(result.tiedEventCount).toBeGreaterThanOrEqual(2)
    expect(result.residualStandardDeviation).toBeGreaterThanOrEqual(0)
    expect(result.martingaleResidualRange[0]).toBeLessThanOrEqual(result.martingaleResidualRange[1])
  })

  it('rejects missing event or invalid survival/status data', () => {
    expect(() => coxProportionalHazards([1, 2], [0, 0], [{ name: 'X', values: [0, 1] }])).toThrow(
      'Cox regression requires at least one event.',
    )
    expect(() =>
      coxProportionalHazards([1, -2, 3], [1, 1, 1], [{ name: 'X', values: [0, 1, 2] }]),
    ).toThrow('Survival time')
  })
})
