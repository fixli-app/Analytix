import { describe, expect, it } from 'vitest'
import {
  matchContradictionParameter,
  recommendContradictionPrinciples,
} from '../contradictionMatrix'

describe('innovation contradiction matrix', () => {
  it('matches common improving and worsening parameters', () => {
    expect(matchContradictionParameter('Higher strength')).toMatchObject({ id: 'strength' })
    expect(matchContradictionParameter('Lower cycle time')).toMatchObject({ id: 'speed' })
  })

  it('returns a deterministic fallback for unknown parameters', () => {
    expect(recommendContradictionPrinciples('emotion', 'approval')).toEqual({
      principleNumbers: [1, 13, 35],
      reason: 'No exact parameter match. Start with segmentation, inversion, and parameter change.',
    })
  })

  it('uses a matrix recommendation for a known speed-accuracy contradiction', () => {
    expect(recommendContradictionPrinciples('Cycle time', 'Accuracy')).toMatchObject({
      principleNumbers: [13, 35, 15, 28],
    })
  })
})
