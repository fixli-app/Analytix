import { describe, expect, it } from 'vitest'
import { kMeans, principalComponentAnalysis } from '../multivariate'

describe('multivariate analysis', () => {
  it('calculates PCA components and proportions', () => {
    const result = principalComponentAnalysis(
      [
        [1, 2, 3, 4],
        [2, 4, 6, 8],
      ],
      2,
    )

    expect(result.count).toBe(4)
    expect(result.variables).toBe(2)
    expect(result.components).toHaveLength(2)
    expect(result.components[0].proportion).toBeCloseTo(1, 8)
    expect(result.components[0].scores).toHaveLength(4)
  })

  it('clusters complete numeric points into k groups', () => {
    const result = kMeans(
      [
        [1, 1, 9, 10],
        [1, 2, 9, 10],
      ],
      2,
      20,
    )

    expect(result.count).toBe(4)
    expect(result.clusters).toBe(2)
    expect(result.converged).toBe(true)
    expect(result.centroids).toHaveLength(2)
    expect(result.assignments).toHaveLength(4)
    expect(new Set(result.assignments.map((item) => item.cluster)).size).toBe(2)
  })

  it('rejects undersized and invalid data', () => {
    expect(() => principalComponentAnalysis([[1, 2]])).toThrow(
      'PCA requires at least two numeric variables.',
    )
    expect(() => kMeans([[1]], 2)).toThrow(
      'K-means requires at least as many rows as clusters and equal variable lengths.',
    )
  })
})
