import { describe, expect, it } from 'vitest'
import { createFractionalFactorial } from '../fractionalFactorial'

describe('fractional factorial DOE', () => {
  const factors = [
    { name: 'A', low: 10, high: 20 },
    { name: 'B', low: 100, high: 200 },
    { name: 'C', low: 1, high: 5 },
  ]

  it('creates a reproducible half-fraction with a real generator and alias report', () => {
    const first = createFractionalFactorial(factors, 2, true, 17)
    const second = createFractionalFactorial(factors, 2, true, 17)

    expect(first.rows).toEqual(second.rows)
    expect(first.standardRuns).toBe(4)
    expect(first.rows).toHaveLength(4)
    expect(first.resolution).toBe(3)
    expect(first.generators).toEqual(['C = A*B'])
    expect(first.definingRelation).toEqual(['I = A*B*C'])
    expect(first.aliases).toEqual([
      'A aliased with B*C',
      'B aliased with A*C',
      'C aliased with A*B',
    ])
    first.rows.forEach((row) => {
      const codedA = Number(row.C3) === 20 ? 1 : -1
      const codedB = Number(row.C4) === 200 ? 1 : -1
      expect(Number(row.C5)).toBe(codedA * codedB > 0 ? 5 : 1)
    })
  })

  it('selects a resolution IV generator for a four-factor half fraction', () => {
    const design = createFractionalFactorial(
      [...factors, { name: 'D', low: -10, high: 10 }],
      2,
      false,
    )

    expect(design.standardRuns).toBe(8)
    expect(design.resolution).toBe(4)
    expect(design.generators).toEqual(['D = A*B*C'])
    expect(design.definingRelation).toEqual(['I = A*B*C*D'])
    expect(design.aliases).toEqual([
      'A aliased with B*C*D',
      'B aliased with A*C*D',
      'C aliased with A*B*D',
      'D aliased with A*B*C',
    ])
  })

  it('selects a valid quarter fraction and rejects fractions without distinct columns', () => {
    const fiveFactors = [
      ...factors,
      { name: 'D', low: -10, high: 10 },
      { name: 'E', low: 0, high: 1 },
    ]
    const design = createFractionalFactorial(fiveFactors, 3, false)

    expect(design.standardRuns).toBe(8)
    expect(design.generators).toHaveLength(2)
    expect(design.definingRelation).toHaveLength(3)
    expect(design.resolution).toBe(3)
    expect(() => createFractionalFactorial(fiveFactors.slice(0, 4), 3)).toThrow(
      'cannot provide distinct columns',
    )
    expect(() => createFractionalFactorial(factors, 4)).toThrow('too small')
  })

  it('rejects invalid factor count, levels and fraction level', () => {
    expect(() => createFractionalFactorial([{ name: 'A', low: 0, high: 1 }], 2)).toThrow(
      'Fractional factorial requires 3 to 8 factors.',
    )
    expect(() =>
      createFractionalFactorial(
        [
          { name: 'A', low: 0, high: 1 },
          { name: 'B', low: 0, high: 1 },
          { name: 'C', low: 1, high: 0 },
        ],
        2,
      ),
    ).toThrow('Each factor low level must be less than its high level.')
    expect(() => createFractionalFactorial(factors, 5)).toThrow(
      'Fraction level must be an integer from 2 to 4.',
    )
  })
})
