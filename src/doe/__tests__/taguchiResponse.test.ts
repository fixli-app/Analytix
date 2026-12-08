import { describe, expect, it } from 'vitest'
import { multiResponseDesirability, taguchiSignalToNoise } from '../taguchiResponse'

describe('Taguchi response tools', () => {
  it('calculates larger and smaller is better S/N ratios', () => {
    const larger = taguchiSignalToNoise([10, 10, 10], 'larger-is-better')
    const smaller = taguchiSignalToNoise([1, 2, 3], 'smaller-is-better')
    expect(larger.snRatio).toBeCloseTo(-10 * Math.log10(0.01), 12)
    expect(smaller.snRatio).toBeLessThan(0)
  })

  it('requires nominal target and varying observations', () => {
    expect(() => taguchiSignalToNoise([2, 2], 'nominal-is-best', 2)).toThrow('varying')
    expect(() => taguchiSignalToNoise([1, 2], 'nominal-is-best')).toThrow('target')
  })

  it('calculates geometric mean multi-response desirability', () => {
    const desirability = multiResponseDesirability([
      { value: 15, target: 15, lower: 10, upper: 20, direction: 'maximize' },
      { value: 5, target: 5, lower: 0, upper: 10, direction: 'minimize' },
    ])
    expect(desirability).toBeCloseTo(0.5, 12)
  })
})
