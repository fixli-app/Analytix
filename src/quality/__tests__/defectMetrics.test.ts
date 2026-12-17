import { describe, expect, it } from 'vitest'
import { calculateDefectMetrics } from '../defectMetrics'

describe('calculateDefectMetrics', () => {
  it('calculates DPU, defective-unit PPM, DPMO, yield, and shifted sigma level', () => {
    const result = calculateDefectMetrics({
      units: 100,
      defectiveUnits: 5,
      defects: 10,
      opportunitiesPerUnit: 2,
      sigmaShift: 1.5,
    })

    expect(result.totalOpportunities).toBe(200)
    expect(result.dpu).toBe(0.1)
    expect(result.ppm).toBe(50_000)
    expect(result.dpmo).toBe(50_000)
    expect(result.firstPassYield).toBe(0.95)
    expect(result.sigmaLevel).toBeCloseTo(3.144853626951, 12)
  })

  it('supports zero defects and returns an infinite ideal sigma estimate', () => {
    const result = calculateDefectMetrics({
      units: 10,
      defectiveUnits: 0,
      defects: 0,
      opportunitiesPerUnit: 3,
      sigmaShift: 0,
    })

    expect(result.ppm).toBe(0)
    expect(result.dpmo).toBe(0)
    expect(result.firstPassYield).toBe(1)
    expect(result.sigmaLevel).toBe(Number.POSITIVE_INFINITY)
  })

  it('returns no sigma estimate when the estimated yield is zero or lower', () => {
    const result = calculateDefectMetrics({
      units: 2,
      defectiveUnits: 2,
      defects: 4,
      opportunitiesPerUnit: 2,
      sigmaShift: 1.5,
    })
    expect(result.sigmaLevel).toBeNull()
  })

  it('rejects invalid counts, opportunities, and shift', () => {
    expect(() =>
      calculateDefectMetrics({
        units: 0,
        defectiveUnits: 0,
        defects: 0,
        opportunitiesPerUnit: 1,
        sigmaShift: 1.5,
      }),
    ).toThrow('Number of units must be a positive integer.')
    expect(() =>
      calculateDefectMetrics({
        units: 10,
        defectiveUnits: 11,
        defects: 11,
        opportunitiesPerUnit: 1,
        sigmaShift: 1.5,
      }),
    ).toThrow('Number of defective units must be an integer between 0 and the number of units.')
    expect(() =>
      calculateDefectMetrics({
        units: 10,
        defectiveUnits: 2,
        defects: 1,
        opportunitiesPerUnit: 1,
        sigmaShift: 1.5,
      }),
    ).toThrow(
      'Number of defects must be an integer at least as large as the number of defective units.',
    )
    expect(() =>
      calculateDefectMetrics({
        units: 10,
        defectiveUnits: 2,
        defects: 4,
        opportunitiesPerUnit: 0,
        sigmaShift: 1.5,
      }),
    ).toThrow('Opportunities per unit must be a positive integer.')
    expect(() =>
      calculateDefectMetrics({
        units: 10,
        defectiveUnits: 2,
        defects: 4,
        opportunitiesPerUnit: 1,
        sigmaShift: -1,
      }),
    ).toThrow('Sigma shift must be a finite, non-negative number.')
  })
})
