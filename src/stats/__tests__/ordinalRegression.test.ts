import { describe, expect, it } from 'vitest'
import { ordinalLogisticRegression } from '../ordinalRegression'

describe('ordinal logistic regression', () => {
  it('fits an ordered three-category response', () => {
    const predictor = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
    const outcome = [
      'low',
      'low',
      'low',
      'low',
      'medium',
      'medium',
      'medium',
      'medium',
      'high',
      'high',
      'high',
      'high',
    ]

    const result = ordinalLogisticRegression(predictor, outcome, 'Score')

    expect(result.categories).toEqual(['high', 'low', 'medium'])
    expect(result.count).toBe(12)
    expect(result.thresholds).toHaveLength(2)
    expect(result.coefficients).toHaveLength(1)
  })

  it('rejects undersized and binary outcomes', () => {
    expect(() => ordinalLogisticRegression([1, 2, 3], ['low', 'medium', 'high'])).toThrow(
      'at least eight',
    )
    expect(() =>
      ordinalLogisticRegression(
        [1, 2, 3, 4, 5, 6, 7, 8],
        ['low', 'low', 'low', 'low', 'high', 'high', 'high', 'high'],
      ),
    ).toThrow('at least three categories')
  })
})
