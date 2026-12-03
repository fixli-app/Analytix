import { describe, expect, it } from 'vitest'
import { parametricSurvival } from '../parametricSurvival'

describe('extended parametric survival', () => {
  it('returns exponential, Weibull, lognormal and loglogistic candidate fits', () => {
    const result = parametricSurvival([1, 2, 3, 4, 5, 6], [1, 1, 0, 1, 1, 0])

    expect(result.count).toBe(6)
    expect(result.groups).toHaveLength(1)
    expect(result.groups[0].fits.length).toBeGreaterThanOrEqual(2)
    expect(result.groups[0].fits.some((fit) => fit.distribution === 'lognormal')).toBe(true)
  })

  it('requires at least one event and positive times for estimable fits', () => {
    expect(() => parametricSurvival([1, 2, 3], [0, 0, 0])).not.toThrow()
    expect(() => parametricSurvival([-1, 2, 3], [1, 1, 1])).toThrow('Parametric survival time')
  })
})
