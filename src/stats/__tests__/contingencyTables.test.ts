import { describe, expect, it } from 'vitest'
import { contingencyTable } from '../contingencyTables'

describe('contingency tables', () => {
  it('builds marginal totals, percentages, residuals, and chi-square', () => {
    const result = contingencyTable(
      ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'],
      ['X', 'X', 'Y', 'Y', 'X', 'Y', 'Y', 'Y'],
    )
    expect(result.rowTotals).toEqual([4, 4])
    expect(result.columnTotals).toEqual([3, 5])
    expect(result.grandTotal).toBe(8)
    expect(result.cells).toHaveLength(4)
    expect(result.statistic).toBeGreaterThanOrEqual(0)
  })

  it('rejects missing margins and low-level tables', () => {
    expect(() => contingencyTable(['A', null], ['X', 'Y'])).toThrow('at least four')
  })
})
