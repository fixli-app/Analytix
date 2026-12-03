import { describe, expect, it } from 'vitest'
import { recommendAnalyses } from '../decisionGuide'

describe('analysis decision guide', () => {
  it('recommends one-sample, two-sample, and ANOVA methods by group count', () => {
    expect(recommendAnalyses('compare-means', 1)[0].id).toBe('one-sample-t')
    expect(recommendAnalyses('compare-means', 2)[0].id).toBe('two-sample-t')
    expect(recommendAnalyses('compare-means', 3)[0].id).toBe('one-way-anova')
  })

  it('recommends Six Sigma methods for control, capability and MSA goals', () => {
    expect(recommendAnalyses('control', 1)[0].id).toBe('imr')
    expect(recommendAnalyses('capability', 1)[0].id).toBe('process-capability')
    expect(recommendAnalyses('msa', 1)[0].id).toBe('crossed-gage-rr')
  })
})
