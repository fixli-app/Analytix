import { describe, expect, it } from 'vitest'
import { ancova } from '../ancova'

describe('ANCOVA', () => {
  it('fits group and covariate effects for a balanced fixture', () => {
    const result = ancova(
      [10, 12, 14, 16, 20, 22, 24, 26, 30, 32, 34, 36],
      ['A', 'A', 'A', 'A', 'A', 'A', 'B', 'B', 'B', 'B', 'B', 'B'],
      [1, 2, 3, 4, 5, 6, 2, 3, 4, 5, 6, 7],
      { response: 'Yield', covariate: 'Speed' },
    )

    expect(result.count).toBe(12)
    expect(result.groupCount).toBe(2)
    expect(result.groupFStatistic).toBeGreaterThanOrEqual(0)
    expect(result.covariateFStatistic).toBeGreaterThanOrEqual(0)
    expect(result.adjustedGroupMeans).toHaveLength(2)
  })

  it('rejects invalid group structure and undersized data', () => {
    expect(() => ancova([1, 2, 3], ['A', 'A', 'A'], [1, 2, 3])).toThrow('at least two groups')
    expect(() => ancova([1, 2], ['A', 'B'], [1, 2])).toThrow('enough rows')
  })
})
