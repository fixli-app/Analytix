import { describe, expect, it } from 'vitest'
import { createFractionalFactorial } from '../fractionalFactorial'
import { analyzeFractionalFactorial } from '../fractionalFactorialAnalysis'

const factors = [
  { name: 'A', low: -1, high: 1 },
  { name: 'B', low: -1, high: 1 },
  { name: 'C', low: -1, high: 1 },
]

describe('fractional factorial effect screening', () => {
  it('reports the aliased contrast rather than presenting it as an isolated main effect', () => {
    const design = createFractionalFactorial(factors)
    const rows = design.rows.map((row) => {
      const a = Number(row.C3)
      const b = Number(row.C4)
      const c = Number(row.C5)
      return { ...row, C6: String(10 + 2 * a + 3 * b * c) }
    })
    const result = analyzeFractionalFactorial(rows, design.columns, 'C6', ['C3', 'C4', 'C5'])

    expect(result.standardRuns).toBe(4)
    expect(result.fractionLevel).toBe(2)
    expect(result.resolution).toBe(3)
    expect(result.definingRelation).toEqual(['I = A*B*C'])
    expect(result.mainEffects[0]).toMatchObject({
      factor: 'A',
      aliasEquation: 'A = B*C',
      coefficient: 5,
      effect: 10,
    })
    expect(result.mainEffects[1].coefficient).toBe(0)
    expect(result.mainEffects[2].coefficient).toBe(0)
  })

  it('supports replicated regular quarter fractions and retains an unverified, descriptive scope', () => {
    const design = createFractionalFactorial(
      [...factors, { name: 'D', low: -1, high: 1 }, { name: 'E', low: -1, high: 1 }],
      3,
    )
    const repeatedRows = [...design.rows, ...design.rows].map((row, index) => {
      const response = Number(row.C3) + Number(row.C4) * Number(row.C5)
      return { ...row, C8: String(response + (index < design.rows.length ? -1 : 1)) }
    })
    const result = analyzeFractionalFactorial(repeatedRows, design.columns, 'C8', [
      'C3',
      'C4',
      'C5',
      'C6',
      'C7',
    ])

    expect(result.standardRuns).toBe(8)
    expect(result.fractionLevel).toBe(3)
    expect(result.replicates).toBe(2)
    expect(result.count).toBe(16)
    expect(result.mainEffects[0].aliasEquation).toContain('A =')
  })

  it('rejects constant responses and numerically unstable response scales', () => {
    const design = createFractionalFactorial(factors)
    const constantRows = design.rows.map((row) => ({ ...row, C6: '5' }))
    expect(() =>
      analyzeFractionalFactorial(constantRows, design.columns, 'C6', ['C3', 'C4', 'C5']),
    ).toThrow('Response must vary')

    const extremeRows = design.rows.map((row, index) => ({
      ...row,
      C6: index % 2 === 0 ? '1e308' : '-1e308',
    }))
    expect(() =>
      analyzeFractionalFactorial(extremeRows, design.columns, 'C6', ['C3', 'C4', 'C5']),
    ).toThrow('Response scale is too large')

    const underflowRows = design.rows.map((row, index) => ({
      ...row,
      C6: index % 2 === 0 ? '1e-200' : '0',
    }))
    expect(() =>
      analyzeFractionalFactorial(underflowRows, design.columns, 'C6', ['C3', 'C4', 'C5']),
    ).toThrow('Response scale is too large')
  })

  it('rejects incomplete or nonregular run patterns rather than estimating misleading contrasts', () => {
    const design = createFractionalFactorial([...factors, { name: 'D', low: -1, high: 1 }])
    const rows = design.rows.map((row, index) => ({
      ...row,
      C7: index === 0 ? '' : String(index),
    }))

    expect(() =>
      analyzeFractionalFactorial(rows, design.columns, 'C7', ['C3', 'C4', 'C5', 'C6']),
    ).toThrow('Missing response or factor value')

    const nonregularRows = design.rows.map((row, index) => ({
      ...row,
      C6: index === 0 ? (row.C6 === '1' ? '-1' : '1') : row.C6,
      C7: String(index),
    }))
    expect(() =>
      analyzeFractionalFactorial(nonregularRows, design.columns, 'C7', ['C3', 'C4', 'C5', 'C6']),
    ).toThrow(/regular/)
  })
})
