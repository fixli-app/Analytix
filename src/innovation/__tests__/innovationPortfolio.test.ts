import { describe, expect, it } from 'vitest'
import {
  innovationScore,
  innovationPriority,
  rankInnovationIdeas,
  nextInnovationStage,
  defaultStageGates,
  type TechnologySignal,
  type InnovationIdea,
} from '../innovationPortfolio'

const idea = (overrides: Partial<InnovationIdea>): InnovationIdea => ({
  id: 'idea-1',
  title: 'Test idea',
  description: 'Test description',
  category: 'Product',
  impact: 80,
  feasibility: 70,
  strategicFit: 90,
  confidence: 60,
  owner: 'Team',
  stage: 'Discover',
  createdAt: '2026-12-15T10:00:00.000Z',
  updatedAt: '2026-12-15T10:00:00.000Z',
  ...overrides,
})

describe('innovation portfolio model', () => {
  it('scores and prioritizes ideas', () => {
    const sample = idea({})
    expect(innovationScore(sample)).toBe(77)
    expect(innovationPriority(sample)).toBe('High')
  })

  it('ranks higher-scoring ideas first deterministically', () => {
    const ranked = rankInnovationIdeas([
      idea({ id: 'low', impact: 20, feasibility: 20, strategicFit: 20, confidence: 20 }),
      idea({ id: 'high', impact: 90, feasibility: 90, strategicFit: 90, confidence: 90 }),
    ])
    expect(ranked[0].id).toBe('high')
  })

  it('advances stages without passing Scale', () => {
    expect(nextInnovationStage('Discover')).toBe('Select')
    expect(nextInnovationStage('Validate')).toBe('Scale')
    expect(nextInnovationStage('Scale')).toBe('Scale')
  })

  it('supports technology scout signal records', () => {
    const signal: TechnologySignal = {
      id: 'signal-1',
      title: 'Solid-state battery',
      source: 'Industry report',
      signal: 'Growing',
      relevance: 88,
      horizon: '3–5 years',
      note: '',
    }
    expect(signal.relevance).toBe(88)
    expect(signal.horizon).toBe('3–5 years')
  })

  it('creates stage gates for the selected stage', () => {
    expect(defaultStageGates('Develop')).toHaveLength(3)
    expect(defaultStageGates('Develop').every((gate) => !gate.complete)).toBe(true)
  })
})
