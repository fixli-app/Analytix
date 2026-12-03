import { describe, expect, it } from 'vitest'
import { ryanJoiner } from '../ryanJoiner'

describe('Ryan-Joiner normality', () => {
  it('calculates a normal probability correlation statistic', () => {
    const result = ryanJoiner([1, 2, 3, 4, 5])
    expect(result.count).toBe(5)
    expect(result.statistic).toBeGreaterThan(0.99)
    expect(result.criticalValue).toBeGreaterThan(0)
  })

  it('rejects undersized, constant, and non-finite data', () => {
    expect(() => ryanJoiner([1, 2])).toThrow(
      'Ryan-Joiner normality requires at least 3 observations.',
    )
    expect(() => ryanJoiner([4, 4, 4])).toThrow('The observations must vary.')
    expect(() => ryanJoiner([1, 2, Number.NaN])).toThrow('Values contain non-finite observations.')
  })
})
