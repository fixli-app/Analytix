import { describe, expect, it } from 'vitest'
import { chiSquareIndependence } from '../chiSquare'
import reference from './fixtures/contingency-tables-scipy.json'

function makeTable(): [string[], string[]] {
  const first: string[] = []
  const second: string[] = []
  for (const [row, column, count] of [
    ['A', 'X', 10],
    ['A', 'Y', 20],
    ['B', 'X', 20],
    ['B', 'Y', 10],
  ] as const) {
    for (let index = 0; index < count; index += 1) {
      first.push(row)
      second.push(column)
    }
  }
  return [first, second]
}

describe('chiSquareIndependence', () => {
  it('calculates Pearson chi-square expected counts and Cramér V', () => {
    const [first, second] = makeTable()
    const result = chiSquareIndependence(first, second)

    expect(result.count).toBe(60)
    expect(result.observed).toEqual([
      [10, 20],
      [20, 10],
    ])
    expect(result.expected).toEqual([
      [15, 15],
      [15, 15],
    ])
    expect(result.statistic).toBeCloseTo(6.666666666666667, 12)
    expect(result.degreesOfFreedom).toBe(1)
    expect(result.pValue).toBeCloseTo(0.009823274507519247, 10)
    expect(result.cramersV).toBeCloseTo(1 / 3, 12)
    expect(result.cellsBelowFive).toBe(0)
  })

  it('omits incomplete pairs and counts small expected cells', () => {
    const result = chiSquareIndependence(
      ['A', 'A', 'A', 'B', 'B', 'B', null],
      ['X', 'X', 'Y', 'X', 'Y', 'Y', 'X'],
    )

    expect(result.count).toBe(6)
    expect(result.cellsBelowFive).toBe(4)
  })

  it('matches selected SciPy 1.18.1 independence references', () => {
    for (const fixture of reference.cases) {
      const first: string[] = []
      const second: string[] = []
      fixture.observed.forEach((row, rowIndex) => {
        row.forEach((count, columnIndex) => {
          for (let observation = 0; observation < count; observation += 1) {
            first.push(`Row ${rowIndex + 1}`)
            second.push(`Column ${columnIndex + 1}`)
          }
        })
      })

      const result = chiSquareIndependence(first, second)
      expect(result.count).toBe(fixture.grandTotal)
      expect(result.observed).toEqual(fixture.observed)
      expect(result.expected).toEqual(fixture.expected)
      expect(result.statistic).toBeCloseTo(fixture.statistic, 11)
      expect(result.degreesOfFreedom).toBe(fixture.degreesOfFreedom)
      if (fixture.pValue < 1e-8) {
        expect(Math.abs(result.pValue / fixture.pValue - 1)).toBeLessThan(1e-9)
      } else {
        expect(result.pValue).toBeCloseTo(fixture.pValue, 11)
      }
    }
  })

  it('rejects mismatched, empty, single-category, and non-finite data', () => {
    expect(() => chiSquareIndependence(['A'], ['A', 'B'])).toThrow(
      'Contingency table columns must have the same number of rows.',
    )
    expect(() => chiSquareIndependence([null], ['A'])).toThrow(
      'There are no complete observations for the contingency table.',
    )
    expect(() => chiSquareIndependence(['A', 'A'], ['X', 'Y'])).toThrow(
      'The chi-square test of independence requires at least two categories in each column.',
    )
    expect(() => chiSquareIndependence([1, Number.NaN], ['A', 'B'])).toThrow(
      'The contingency table contains non-finite values.',
    )
    expect(() => chiSquareIndependence(['A', 'B'], ['X', 'Y'], 1)).toThrow(
      'Alpha must be greater than 0 and less than 1.',
    )
  })
})
