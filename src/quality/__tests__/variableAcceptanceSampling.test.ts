import { describe, expect, it } from 'vitest'
import { findVariableSamplingPlan } from '../acceptanceSampling'

describe('known-sigma variable acceptance sampling', () => {
  it('finds a bounded upper-specification plan and OC curve', () => {
    const plan = findVariableSamplingPlan({
      upperSpecLimit: 100,
      knownStandardDeviation: 2,
      aql: 0.01,
      rql: 0.05,
      producerRisk: 0.05,
      consumerRisk: 0.1,
      maxSampleSize: 200,
    })

    expect(plan.sampleSize).toBeGreaterThanOrEqual(2)
    expect(plan.acceptanceConstant).toBeGreaterThan(0)
    expect(plan.probabilityAtAql).toBeGreaterThanOrEqual(0.95)
    expect(plan.probabilityAtRql).toBeLessThanOrEqual(0.1)
    expect(plan.ocCurve.length).toBeGreaterThan(10)
  })

  it('rejects invalid standard deviation and reversed quality levels', () => {
    expect(() =>
      findVariableSamplingPlan({
        upperSpecLimit: 100,
        knownStandardDeviation: 0,
        aql: 0.01,
        rql: 0.05,
        producerRisk: 0.05,
        consumerRisk: 0.1,
      }),
    ).toThrow('Known standard deviation must be greater than 0.')

    expect(() =>
      findVariableSamplingPlan({
        upperSpecLimit: 100,
        knownStandardDeviation: 2,
        aql: 0.05,
        rql: 0.01,
        producerRisk: 0.05,
        consumerRisk: 0.1,
      }),
    ).toThrow('AQL must be lower than RQL.')
  })
})
