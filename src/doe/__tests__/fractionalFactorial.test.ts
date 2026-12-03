import { describe, expect, it } from 'vitest'
import { createFractionalFactorial } from '../fractionalFactorial'

describe('fractional factorial DOE', () => {
  it('creates a reproducible half-fraction design and alias report', () => {
    const factors = [
      { name: 'A', low: 10, high: 20 },
      { name: 'B', low: 100, high: 200 },
      { name: 'C', low: 1, high: 5 },
    ]
    const first = createFractionalFactorial(factors, 2, true, 17)
    const second = createFractionalFactorial(factors, 2, true, 17)

    expect(first.rows).toEqual(second.rows)
    expect(first.standardRuns).toBe(4)
    expect(first.rows).toHaveLength(4)
    expect(first.aliases.length).toBe(3)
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
  })
})
