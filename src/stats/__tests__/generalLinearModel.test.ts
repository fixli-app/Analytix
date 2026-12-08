import { describe, expect, it } from 'vitest'
import { generalLinearModel } from '../generalLinearModel'

describe('generalLinearModel', () => {
  it('supports an unbalanced two-way design with interaction and covariate', () => {
    const response = [5, 7, 8, 10, 11, 15, 18, 20]
    const factor1 = ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B']
    const factor2 = ['low', 'low', 'high', 'high', 'low', 'low', 'high', 'high']
    const covariate = [1, 2, 2, 4, 2, 3, 4, 6]

    const result = generalLinearModel(response, factor1, factor2, covariate)

    expect(result.count).toBe(8)
    expect(result.factor1Levels).toEqual(['A', 'B'])
    expect(result.factor2Levels).toEqual(['high', 'low'])
    expect(result.table.map((row) => row.source)).toContain('factor1')
    expect(result.table.map((row) => row.source)).toContain('factor2')
    expect(result.table.map((row) => row.source)).toContain('interaction')
    expect(result.table.map((row) => row.source)).toContain('covariate')
    expect(result.residualMeanSquare).toBeGreaterThan(0)
    expect(result.rSquared).toBeGreaterThanOrEqual(0)
    expect(result.rSquared).toBeLessThanOrEqual(1)
  })

  it('rejects invalid or overparameterized designs', () => {
    expect(() => generalLinearModel([1, 2], ['A', 'B'])).toThrow('at least three')
    expect(() => generalLinearModel([1, 2, 3], ['A', 'A', 'A'])).toThrow('at least two levels')
  })
})
