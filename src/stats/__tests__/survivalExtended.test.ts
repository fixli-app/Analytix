import { describe, expect, it } from 'vitest'
import { acceleratedLognormalLife, censoringSummary, multiGroupLogRank } from '../survivalExtended'

describe('extended survival', () => {
  it('summarizes event and censoring types', () => {
    const result = censoringSummary([1, 0, 0, 1], ['event', 'right', 'left', 'interval'])
    expect(result.events).toBe(1)
    expect(result.rightCensored).toBe(1)
    expect(result.leftCensored).toBe(1)
    expect(result.intervalCensored).toBe(1)
  })

  it('runs a two or more group log-rank test', () => {
    const result = multiGroupLogRank(
      [1, 2, 3, 4, 5, 6, 7, 8],
      [1, 1, 1, 1, 1, 1, 1, 1],
      ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'],
    )
    expect(result.groupCount).toBe(2)
    expect(result.degreesOfFreedom).toBe(1)
    expect(result.statistic).toBeGreaterThanOrEqual(0)
  })

  it('fits an accelerated lognormal event-only life model', () => {
    const result = acceleratedLognormalLife(
      [10, 12, 15, 18, 20, 22],
      [1, 1, 1, 1, 1, 1],
      [{ name: 'Stress', values: [1, 2, 3, 4, 5, 6] }],
    )
    expect(result.count).toBe(6)
    expect(result.coefficients).toHaveLength(1)
    expect(result.residualStandardDeviation).toBeGreaterThanOrEqual(0)
  })
})
