import { describe, expect, it } from 'vitest'
import {
  cronbachAlpha,
  hierarchicalClustering,
  linearDiscriminantAnalysis,
  factorAnalysis,
} from '../multivariateExtended'

describe('extended multivariate analysis', () => {
  it('fits factor loadings and communality summaries', () => {
    const result = factorAnalysis(
      [
        [1, 2, 3, 4],
        [2, 4, 6, 8],
      ],
      1,
    )
    expect(result.factorCount).toBe(1)
    expect(result.communalities).toHaveLength(2)
  })

  it('performs hierarchical clustering and linear discriminant classification', () => {
    const clustering = hierarchicalClustering(
      [
        [1, 1],
        [1, 2],
        [9, 9],
        [9, 10],
      ],
      2,
    )
    expect(clustering).toHaveLength(2)

    const lda = linearDiscriminantAnalysis(
      [
        [1, 1, 2],
        [2, 2, 3],
        [3, 4, 1],
        [4, 3, 4],
        [5, 6, 2],
        [6, 5, 5],
        [11, 10, 12],
        [12, 13, 11],
        [13, 12, 14],
        [14, 15, 13],
        [15, 14, 16],
        [16, 17, 15],
      ],
      ['A', 'A', 'A', 'A', 'A', 'A', 'B', 'B', 'B', 'B', 'B', 'B'],
    )
    expect(lda.accuracy).toBe(1)
  })

  it('calculates Cronbach alpha for complete item rows', () => {
    const alpha = cronbachAlpha([
      [1, 2, 3, 4],
      [2, 3, 4, 5],
    ])
    expect(alpha).toBeGreaterThan(0.9)
  })
})
