import { describe, expect, it } from 'vitest'
import { contingencyTable } from '../contingencyTables'
import reference from './fixtures/contingency-tables-scipy.json'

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

  it('matches selected SciPy 1.18.1 contingency-table references', () => {
    for (const fixture of reference.cases) {
      const rowValues: string[] = []
      const columnValues: string[] = []
      fixture.observed.forEach((row, rowIndex) => {
        row.forEach((count, columnIndex) => {
          for (let observation = 0; observation < count; observation += 1) {
            rowValues.push(`Row ${rowIndex + 1}`)
            columnValues.push(`Column ${columnIndex + 1}`)
          }
        })
      })

      const result = contingencyTable(rowValues, columnValues)
      expect(result.rowTotals).toEqual(fixture.rowTotals)
      expect(result.columnTotals).toEqual(fixture.columnTotals)
      expect(result.grandTotal).toBe(fixture.grandTotal)
      expect(result.statistic).toBeCloseTo(fixture.statistic, 11)
      expect(result.degreesOfFreedom).toBe(fixture.degreesOfFreedom)
      if (fixture.pValue < 1e-8) {
        expect(Math.abs(result.pValue / fixture.pValue - 1)).toBeLessThan(1e-9)
      } else {
        expect(result.pValue).toBeCloseTo(fixture.pValue, 11)
      }

      fixture.observed.forEach((row, rowIndex) => {
        row.forEach((observed, columnIndex) => {
          const cell = result.cells[rowIndex * fixture.columnTotals.length + columnIndex]
          expect(cell.observed).toBe(observed)
          expect(cell.expected).toBeCloseTo(fixture.expected[rowIndex][columnIndex], 11)
          expect(cell.rowPercent).toBeCloseTo(fixture.rowPercent[rowIndex][columnIndex], 11)
          expect(cell.columnPercent).toBeCloseTo(fixture.columnPercent[rowIndex][columnIndex], 11)
          expect(cell.standardizedResidual).toBeCloseTo(
            fixture.standardizedResidual[rowIndex][columnIndex],
            11,
          )
        })
      })
    }
  })
})
