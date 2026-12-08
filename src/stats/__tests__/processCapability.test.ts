import { describe, expect, it } from 'vitest'
import {
  normalProcessCapability,
  subgroupProcessCapability,
  nonNormalProcessCapability,
} from '../processCapability'

describe('subgroupProcessCapability', () => {
  it('uses pooled within-subgroup variation for within capability', () => {
    const result = subgroupProcessCapability([1, 2, 2, 3, 4, 5, 5, 6], 4, 0, 7, 3.5)

    expect(result.count).toBe(8)
    expect(result.mean).toBe(3.5)
    expect(result.withinStandardDeviation).toBeGreaterThan(0)
    expect(result.overallStandardDeviation).toBeGreaterThan(0)
    expect(result.cp).toBeGreaterThan(0)
    expect(result.cpm).not.toBeNull()
  })

  it('rejects incomplete or non-equal subgroup batches', () => {
    expect(() => subgroupProcessCapability([1, 2, 3], 2, 0, 4)).toThrow(
      'Subgroup capability requires at least two complete, equal-sized subgroups.',
    )
  })
})

describe('nonNormalProcessCapability', () => {
  it('calculates lognormal and Weibull capability summaries', () => {
    const lognormal = nonNormalProcessCapability([1, 1.2, 1.5, 2, 2.5], 'lognormal', 0.5, 3)
    const weibull = nonNormalProcessCapability([1, 1.2, 1.5, 2, 2.5], 'weibull', 0.5, 3)
    const exponential = nonNormalProcessCapability([1, 1.2, 1.5, 2, 2.5], 'exponential', 0.5, 3)
    const gamma = nonNormalProcessCapability([1, 1.2, 1.5, 2, 2.5], 'gamma', 0.5, 3)

    expect(lognormal.count).toBe(5)
    expect(lognormal.expectedPpm).toBeGreaterThanOrEqual(0)
    expect(lognormal.ppk).toBeGreaterThanOrEqual(0)
    expect(weibull.distribution).toBe('weibull')
    expect(weibull.expectedPpm).toBeGreaterThanOrEqual(0)
    expect(weibull.shape).not.toBeNull()
    expect(weibull.shape as number).toBeGreaterThan(0)
    expect(weibull.scale).toBeGreaterThan(0)

    const fitted = nonNormalProcessCapability([1, 2, 3, 4, 5], 'weibull', 0, 6)
    expect(fitted.shape).toBeCloseTo(2.293806670712317, 12)
    expect(fitted.scale).toBeCloseTo(3.394290718109487, 12)
    expect(exponential.distribution).toBe('exponential')
    expect(exponential.shape).toBe(1)
    expect(exponential.expectedPpm).toBeGreaterThanOrEqual(0)
    expect(gamma.distribution).toBe('gamma')
    expect(gamma.shape).toBeGreaterThan(0)
    expect(gamma.expectedPpm).toBeGreaterThanOrEqual(0)
  })

  it('rejects nonpositive data for non-normal distributions and undersized samples', () => {
    expect(() => nonNormalProcessCapability([1, 0, 2], 'lognormal', 0.5, 3)).toThrow('positive')
    expect(() => nonNormalProcessCapability([1, 2], 'weibull', 0.5, 3)).toThrow('at least three')
  })
})

describe('normalProcessCapability', () => {
  it('separates within and overall capability for individual observations', () => {
    const result = normalProcessCapability([1, 2, 3, 4, 5], 0, 6, 3)

    expect(result.count).toBe(5)
    expect(result.mean).toBe(3)
    expect(result.withinStandardDeviation).toBeCloseTo(1 / 1.128, 12)
    expect(result.overallStandardDeviation).toBeCloseTo(Math.sqrt(2.5), 12)
    expect(result.cp).toBeCloseTo(1.128, 12)
    expect(result.cpk).toBeCloseTo(1.128, 12)
    expect(result.pp).toBeCloseTo(6 / (6 * Math.sqrt(2.5)), 12)
    expect(result.ppk).toBeCloseTo(6 / (6 * Math.sqrt(2.5)), 12)
    expect(result.cpm).toBeCloseTo(6 / (6 * Math.sqrt(2.5)), 12)
    expect(result.observedPpm).toBe(0)
    expect(result.expectedOverallPpm).toBeGreaterThan(0)
    expect(result.zBenchWithin).toBeCloseTo(3.384, 3)
  })

  it('omits missing observations and makes target-based Cpm optional', () => {
    const result = normalProcessCapability([1, null, 2, undefined, 3], 0, 4)

    expect(result.count).toBe(3)
    expect(result.cpm).toBeNull()
    expect(result.observedPpm).toBe(0)
  })

  it('counts values outside the inclusive specification limits', () => {
    const result = normalProcessCapability([-1, 0, 2, 4, 5], 0, 4)

    expect(result.outOfSpecCount).toBe(2)
    expect(result.observedPpm).toBe(400_000)
  })

  it('rejects invalid limits, target, non-finite data, undersized, and constant samples', () => {
    expect(() => normalProcessCapability([1, 2], 3, 2)).toThrow(
      'Nedre specifikationsgränsen måste vara lägre än den övre.',
    )
    expect(() => normalProcessCapability([1, 2], 0, 3, Number.NaN)).toThrow(
      'Målvärdet måste vara ett ändligt tal.',
    )
    expect(() => normalProcessCapability([1, Number.POSITIVE_INFINITY], 0, 3)).toThrow(
      'Kolumnen innehåller värden som inte är ändliga tal.',
    )
    expect(() => normalProcessCapability([1, null], 0, 3)).toThrow(
      'Minst två numeriska observationer krävs för kapabilitetsanalysen.',
    )
    expect(() => normalProcessCapability([2, 2, 2], 0, 3)).toThrow(
      'Kapabilitet kan inte beräknas för en process utan observerad variation.',
    )
  })
})
