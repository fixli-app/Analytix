import { describe, expect, it } from 'vitest'
import { linearRegression } from '../linearRegression'
import { regressionDiagnostics } from '../regressionDiagnostics'

describe('regression diagnostics', () => {
  it('builds four residual diagnostic views and influence measures', () => {
    const response = [2.1, 3.9, 6.1, 7.8, 10.2, 12.1]
    const predictor = [1, 2, 3, 4, 5, 6]
    const result = linearRegression(response, [{ name: 'X', values: predictor }])
    const observations = result.observations.map((observation) => ({
      sourceRow: observation.sourceRow,
      fitted: observation.fitted,
      residual: observation.residual,
      standardizedResidual: observation.standardizedResidual,
      studentizedResidual: observation.studentizedResidual,
      leverage: observation.leverage,
      cooksDistance: observation.cooksDistance,
      dfits: observation.dfits,
    }))

    const diagnostics = regressionDiagnostics(observations)

    expect(diagnostics.residualVsFitted).toHaveLength(6)
    expect(diagnostics.normalProbability).toHaveLength(6)
    expect(diagnostics.residualHistogram.length).toBeGreaterThanOrEqual(5)
    expect(diagnostics.residualVsOrder.map((point) => point.x)).toEqual([1, 2, 3, 4, 5, 6])
    expect(diagnostics.maximumCooksDistance).toBeGreaterThanOrEqual(0)
    expect(diagnostics.maximumDfits).toBeGreaterThanOrEqual(0)
  })

  it('rejects too few observations', () => {
    expect(() =>
      regressionDiagnostics([
        {
          sourceRow: 1,
          fitted: 1,
          residual: 0,
          standardizedResidual: 0,
          studentizedResidual: 0,
          leverage: 0.2,
          cooksDistance: 0,
          dfits: 0,
        },
        {
          sourceRow: 2,
          fitted: 2,
          residual: 0,
          standardizedResidual: 0,
          studentizedResidual: 0,
          leverage: 0.2,
          cooksDistance: 0,
          dfits: 0,
        },
      ]),
    ).toThrow('at least three')
  })
})
