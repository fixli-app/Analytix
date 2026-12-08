import { describe, expect, it } from 'vitest'
import { binomialProcessCapability, poissonProcessCapability } from '../attributeCapability'

describe('attribute process capability', () => {
  it('calculates binomial defects and PPM', () => {
    const result = binomialProcessCapability([0, 1, 0, 2, 0], 10)
    expect(result.units).toBe(5)
    expect(result.defectCount).toBe(3)
    expect(result.defectRate).toBeCloseTo(0.06, 12)
    expect(result.ppm).toBeCloseTo(60_000, 12)
  })

  it('calculates exposed Poisson DPU and PPM', () => {
    const result = poissonProcessCapability([1, 2, 3], [100, 100, 100])
    expect(result.dpu).toBeCloseTo(0.02, 12)
    expect(result.ppm).toBeCloseTo(20_000, 12)
  })

  it('rejects invalid counts and exposures', () => {
    expect(() => binomialProcessCapability([11], 10)).toThrow('integer')
    expect(() => poissonProcessCapability([1.5], [10])).toThrow('integer')
  })
})
