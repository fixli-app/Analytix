import { describe, expect, it } from 'vitest'
import { logisticRegression } from '../logisticRegression'
import { poissonRegression } from '../poissonRegression'

describe('generalized regression', () => {
  it('fits logistic response data and reports accuracy', () => {
    const result = logisticRegression(
      [0, 0, 1, 0, 1, 1],
      [{ name: 'Exposure', values: [1, 2, 3, 4, 5, 6] }],
    )

    expect(result.count).toBe(6)
    expect(result.converged).toBe(true)
    expect(result.predictions).toHaveLength(6)
    expect(result.accuracy).toBeGreaterThanOrEqual(0.5)
    expect(result.roc).toHaveLength(101)
    expect(result.auc).toBeGreaterThanOrEqual(0)
    expect(result.auc).toBeLessThanOrEqual(1)
  })

  it('fits Poisson count data with exposure', () => {
    const result = poissonRegression(
      [1, 2, 3, 5, 7, 10],
      [{ name: 'Time', values: [1, 2, 3, 4, 5, 6] }],
      [1, 1, 1, 1, 1, 1],
    )

    expect(result.count).toBe(6)
    expect(result.converged).toBe(true)
    expect(result.predictions).toHaveLength(6)
  })

  it('rejects invalid binary and count responses', () => {
    expect(() => logisticRegression([0, 1, 2], [{ name: 'X', values: [1, 2, 3] }])).toThrow(
      'must contain a binary 0 or 1 response',
    )
    expect(() => poissonRegression([1, -1, 2], [{ name: 'X', values: [1, 2, 3] }])).toThrow(
      'non-negative integer count',
    )
  })
})
