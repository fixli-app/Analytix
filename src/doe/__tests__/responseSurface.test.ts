import { describe, expect, it } from 'vitest'
import { fitSecondOrderResponseSurface } from '../responseSurface'

describe('second-order response surface', () => {
  it('fits an exact quadratic plane and reports R-squared', () => {
    const x1 = [-1, -1, -1, 0, 0, 0, 1, 1, 1]
    const x2 = [-1, 0, 1, -1, 0, 1, -1, 0, 1]
    const response = x1.map(
      (x, index) => 10 + 2 * x + 3 * x2[index] + 0.5 * x * x2[index] + x ** 2 + 2 * x2[index] ** 2,
    )

    const result = fitSecondOrderResponseSurface({ x1, x2, response })

    expect(result.count).toBe(9)
    expect(result.rSquared).toBeCloseTo(1, 12)
    expect(result.rootMeanSquareError).toBeCloseTo(0, 12)
    expect(result.coefficients.intercept).toBeCloseTo(10, 10)
  })

  it('rejects incomplete, undersized, and rank-deficient data', () => {
    expect(() =>
      fitSecondOrderResponseSurface({ x1: [1, 2], x2: [1, 2], response: [1, 2] }),
    ).toThrow('at least six')
    expect(() =>
      fitSecondOrderResponseSurface({
        x1: [1, 2, 3, 4, 5, 6],
        x2: [1, 1, 1, 1, 1, 1],
        response: [1, 2, 3, 4, 5, 6],
      }),
    ).toThrow('rank deficient')
  })
})
