import { describe, expect, it } from 'vitest'
import jStat from 'jstat'
import { oneWayAnova, studentizedRangeCdf, studentizedRangeSurvival } from '../oneWayAnova'
import reference from './fixtures/one-way-anova-scipy.json'

describe('oneWayAnova', () => {
  it('computes hand-checked sums of squares, F statistic, and effect sizes', () => {
    const result = oneWayAnova(
      [8, 9, 10, 11, 12, 13, 14, 15, 16],
      ['A', 'A', 'A', 'B', 'B', 'B', 'C', 'C', 'C'],
    )

    expect(result.groups.map((group) => group.mean)).toEqual([9, 12, 15])
    expect(result.betweenGroupSumSquares).toBe(54)
    expect(result.withinGroupSumSquares).toBe(6)
    expect(result.betweenGroupDegreesOfFreedom).toBe(2)
    expect(result.withinGroupDegreesOfFreedom).toBe(6)
    expect(result.fStatistic).toBe(27)
    expect(result.etaSquared).toBeCloseTo(0.9, 12)
    expect(result.omegaSquared).toBeCloseTo(52 / 61, 12)
    expect(result.pValue).toBeCloseTo(0.001, 10)
  })

  it.each([
    ['unequal group sizes', reference.unequal],
    ['low degrees of freedom', reference.lowDf],
    ['equal group sizes', reference.equal],
  ])('matches SciPy 1.18.1 ANOVA and Tukey-Kramer for %s', (_name, fixture) => {
    const values = fixture.groups.flat()
    const labels = fixture.groups.flatMap((group, index) =>
      group.map(() => String.fromCharCode(65 + index)),
    )
    const result = oneWayAnova(values, labels)
    expect(result.fStatistic).toBeCloseTo(fixture.fStatistic, 10)
    expect(result.pValue).toBeCloseTo(fixture.pValue, 8)
    for (const [index, expected] of fixture.pairs.entries()) {
      const actual = result.pairwise[index]
      expect([actual.group1, actual.group2]).toEqual([
        ['A', 'A', 'B'][index],
        ['B', 'C', 'C'][index],
      ])
      expect(actual.meanDifference).toBeCloseTo(expected.difference, 10)
      expect(actual.adjustedPValue).toBeCloseTo(expected.pValue, 4)
      expect(actual.confidenceInterval[0]).toBeCloseTo(expected.interval[0], 4)
      expect(actual.confidenceInterval[1]).toBeCloseTo(expected.interval[1], 4)
    }
  })

  it('matches SciPy 90% intervals while excluding incomplete rows', () => {
    const fixture = reference.unequal
    const values = [...fixture.groups.flat(), null, 123]
    const labels = [
      ...fixture.groups.flatMap((group, index) => group.map(() => String.fromCharCode(65 + index))),
      'A',
      null,
    ]
    const result = oneWayAnova(values, labels, 0.1)
    expect(result.count).toBe(15)
    expect(result.fStatistic).toBeCloseTo(fixture.fStatistic, 10)
    for (const [index, expected] of fixture.pairs.entries()) {
      expect(result.pairwise[index].confidenceInterval[0]).toBeCloseTo(expected.interval90[0], 4)
      expect(result.pairwise[index].confidenceInterval[1]).toBeCloseTo(expected.interval90[1], 4)
    }
  })

  it('matches the SciPy 99.99% Tukey interval at low degrees of freedom', () => {
    const fixture = reference.lowDf
    const labels = fixture.groups.flatMap((group, index) =>
      group.map(() => String.fromCharCode(65 + index)),
    )
    const result = oneWayAnova(fixture.groups.flat(), labels, 0.0001)
    expect(result.pairwise[0].confidenceInterval[0]).toBeCloseTo(fixture.firstInterval9999[0], 3)
    expect(result.pairwise[0].confidenceInterval[1]).toBeCloseTo(fixture.firstInterval9999[1], 3)
  })

  it('retains the SciPy 1.18.1 small F and two-group Tukey tail', () => {
    const fixture = reference.tail
    const result = oneWayAnova(
      fixture.groups.flat(),
      fixture.groups.flatMap((group, index) => group.map(() => String(index))),
    )
    expect(result.fStatistic).toBeCloseTo(fixture.fStatistic, 10)
    expect(Math.abs(result.pValue / fixture.pValue - 1)).toBeLessThan(1e-8)
    expect(Math.abs(result.pairwise[0].adjustedPValue / fixture.pValue - 1)).toBeLessThan(1e-8)
  })

  it('returns a p-value of one when group means are equal', () => {
    const result = oneWayAnova([1, 2, 3, 1, 2, 3], ['A', 'A', 'A', 'B', 'B', 'B'])
    expect(result.fStatistic).toBe(0)
    expect(result.pValue).toBe(1)
  })

  it('matches Tukey-Kramer with a two-sided pooled t test for two groups', () => {
    const result = oneWayAnova([1, 2, 3, 5, 6, 8], ['A', 'A', 'A', 'B', 'B', 'B'])
    const pair = result.pairwise[0]
    const pooledTTwoSided =
      2 *
      (1 - jStat.studentt.cdf(pair.qStatistic / Math.sqrt(2), result.withinGroupDegreesOfFreedom))

    expect(pair.adjustedPValue).toBeCloseTo(pooledTTwoSided, 12)
    expect(pair.confidenceInterval[0]).toBeLessThan(pair.meanDifference)
    expect(pair.confidenceInterval[1]).toBeGreaterThan(pair.meanDifference)
  })

  it('computes monotone studentized-range probabilities and rejects invalid designs', () => {
    const lower = studentizedRangeCdf(2, 3, 12)
    const upper = studentizedRangeCdf(4, 3, 12)
    expect(lower).toBeGreaterThan(0)
    expect(upper).toBeGreaterThan(lower)
    expect(upper).toBeLessThan(1)

    expect(() => oneWayAnova([1, 2], ['A', 'A'])).toThrow(
      'One-way ANOVA requires at least two groups.',
    )
    expect(() => oneWayAnova([1, null, 2], ['A', 'A', 'B'])).toThrow(
      'Every group must contain at least two complete observations.',
    )
    expect(() => oneWayAnova([1, 1, 2, 2], ['A', 'A', 'B', 'B'])).toThrow(
      'Within-group variation must be greater than zero for ANOVA.',
    )
    expect(() => oneWayAnova([1, 2, 3, 4], ['A', 'A', 'B', 'B'], 0)).toThrow(
      'Alpha must be greater than 0 and less than 1.',
    )
    expect(() => oneWayAnova([1, 2, Number.NaN, 4], ['A', 'A', 'B', 'B'])).toThrow(
      'Measurement on row 3 is not finite.',
    )
    expect(() => oneWayAnova([1, 2], ['A'])).toThrow(
      'Measurement and group columns must have the same number of rows.',
    )
    expect(() => oneWayAnova([1e308, 1e308, 1, 2], ['A', 'A', 'B', 'B'])).toThrow(
      'Values are too large to calculate a finite ANOVA result.',
    )
    expect(() => oneWayAnova([1, 3, 2, 5, 6, 9], ['A', 'A', 'B', 'B', 'C', 'C'], 1e-6)).toThrow(
      'The requested confidence level exceeds the supported numerical range.',
    )
  })

  it('matches SciPy for a small three-group studentized-range tail', () => {
    const fixture = reference.rangeTail
    const probability =
      1 - studentizedRangeCdf(fixture.q, fixture.groupCount, fixture.degreesOfFreedom)
    expect(Math.abs(probability / fixture.pValue - 1)).toBeLessThan(1e-4)
  })

  it.each(reference.integratedRangeTails)(
    'matches independently integrated tail for q=$q, groups=$groupCount, df=$degreesOfFreedom',
    ({ q, groupCount, degreesOfFreedom, pValue }) => {
      const actual = studentizedRangeSurvival(q, groupCount, degreesOfFreedom)
      expect(Math.abs(actual / pValue - 1)).toBeLessThan(1e-3)
    },
  )

  it('retains the independently integrated multi-group Tukey tail in ANOVA output', () => {
    const fixture = reference.integratedAnovaTail
    const values = fixture.offsets.flatMap((offset) =>
      Array.from({ length: fixture.groupSize }, (_, index) => index + offset),
    )
    const labels = fixture.offsets.flatMap((_, index) =>
      Array.from({ length: fixture.groupSize }, () => String(index)),
    )
    const result = oneWayAnova(values, labels)
    expect(Math.abs(result.pairwise[1].adjustedPValue / fixture.pValue - 1)).toBeLessThan(1e-3)
  })

  it('handles equal means and rejects an unrepresentable Tukey tail', () => {
    const result = oneWayAnova([1, 2, 1, 2, 1, 2], ['A', 'A', 'B', 'B', 'C', 'C'])
    expect(result.pairwise.map((pair) => pair.adjustedPValue)).toEqual([1, 1, 1])
    expect(() => studentizedRangeSurvival(1e100, 3, 30)).toThrow(
      'The Tukey p-value exceeds the supported numerical range.',
    )
  })
})
