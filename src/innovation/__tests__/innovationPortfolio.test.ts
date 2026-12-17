import { describe, expect, it } from 'vitest'
import {
  innovationScore,
  innovationPriority,
  rankInnovationIdeas,
  nextInnovationStage,
  defaultStageGates,
  calculatePortfolioSummary,
  findDuplicateIdeas,
  recommendPipelineRoute,
  calculateInnovationScenario,
  findRoadmapConflicts,
  calculateNetPresentValue,
  calculateReturnOnInvestment,
  calculatePaybackPeriod,
  defaultInnovationWorkflowTemplates,
  calculateGoalProgress,
  calculateResourceUtilization,
  clusterSubmissions,
  createPortfolioSnapshot,
  getIdeaLeaderboard,
  calculateStageAging,
  getOvercapacityResources,
  getOverdueMilestones,
  calculateCriticalPath,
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

  it('summarizes weighted value, budgets and stage distribution', () => {
    const summary = calculatePortfolioSummary([
      idea({
        stage: 'Discover',
        expectedValue: 1000,
        budget: 200,
        actualValue: 100,
      }),
      idea({
        id: 'idea-2',
        stage: 'Scale',
        expectedValue: 3000,
        budget: 500,
        actualValue: 700,
        impact: 90,
        feasibility: 90,
        strategicFit: 90,
        confidence: 90,
      }),
    ])
    expect(summary.ideaCount).toBe(2)
    expect(summary.investedBudget).toBe(700)
    expect(summary.realizedValue).toBe(800)
    expect(summary.stageCounts.Discover).toBe(1)
    expect(summary.stageCounts.Scale).toBe(1)
  })

  it('finds likely duplicate ideas by meaningful title and description terms', () => {
    const pairs = findDuplicateIdeas([
      idea({ id: 'a', title: 'Battery recycling', description: 'Improve battery material reuse' }),
      idea({ id: 'b', title: 'Battery recovery', description: 'Improve battery material reuse' }),
      idea({ id: 'c', title: 'New office lighting', description: 'Reduce energy use' }),
    ])
    expect(pairs.some(([left, right]) => left.id === 'a' && right.id === 'b')).toBe(true)
  })

  it('routes high-risk funded ideas to strategic projects', () => {
    expect(
      recommendPipelineRoute(
        idea({
          impact: 90,
          feasibility: 80,
          strategicFit: 90,
          confidence: 80,
          budget: 12000,
          risk: 70,
        }),
      ),
    ).toBe('Strategic project')
  })

  it('produces distinct portfolio scenario allocations', () => {
    const ideas = [
      idea({ id: 'a', budget: 1000, impact: 90 }),
      idea({ id: 'b', budget: 500, impact: 70 }),
      idea({ id: 'c', budget: 300, impact: 40 }),
      idea({ id: 'd', budget: 900, impact: 85 }),
      idea({ id: 'e', budget: 600, impact: 60 }),
    ]
    const top = calculateInnovationScenario(ideas, 'Fund top priorities')
    const constrained = calculateInnovationScenario(ideas, 'Constrain spend')
    expect(top.fundedCount).toBeLessThan(constrained.fundedCount)
  })

  it('flags roadmap conflicts with at least three shared meaningful terms', () => {
    const conflicts = findRoadmapConflicts([
      idea({
        id: 'a',
        title: 'Battery thermal cooling',
        description: 'Battery thermal cooling system',
      }),
      idea({
        id: 'b',
        title: 'Battery thermal cooling',
        description: 'Battery thermal cooling design',
      }),
    ])
    expect(conflicts).toHaveLength(1)
  })

  it('calculates NPV, ROI and payback for a simple financial case', () => {
    const financialCase = {
      ideaId: 'a',
      initialInvestment: 100,
      annualCashFlows: [60, 60],
      discountRate: 10,
    }
    expect(calculateNetPresentValue(financialCase)).toBeCloseTo(4.132, 2)
    expect(calculateReturnOnInvestment(financialCase)).toBeCloseTo(20)
    expect(calculatePaybackPeriod(financialCase)).toBeCloseTo(1.6667, 3)
  })

  it('provides reusable local workflow templates', () => {
    const templates = defaultInnovationWorkflowTemplates()
    expect(templates).toHaveLength(3)
    expect(templates.find((template) => template.id === 'strategic-program')?.stages).toContain(
      'Scale',
    )
  })

  it('calculates goal progress and resource utilization explicitly', () => {
    expect(
      calculateGoalProgress({
        id: 'goal',
        title: 'Reduce scrap',
        description: '',
        horizon: '1–3 years',
        target: 100,
        unit: '%',
        current: 25,
        owner: 'Team',
        ideaIds: [],
      }),
    ).toBe(25)
    expect(
      calculateResourceUtilization({
        id: 'resource',
        name: 'Engineer',
        team: 'R&D',
        capacity: 100,
        allocated: 80,
        period: '2027-Q1',
      }),
    ).toBe(80)
  })

  it('clusters submissions with shared title or problem terms', () => {
    const clusters = clusterSubmissions([
      {
        id: 'one',
        campaignId: 'campaign',
        title: 'Battery cooling',
        description: 'Improve thermal cooling',
        submitter: 'A',
        source: 'Internal',
        createdAt: '2026-12-15',
        reviewed: false,
      },
      {
        id: 'two',
        campaignId: 'campaign',
        title: 'Battery cooling fan',
        description: 'Improve thermal cooling',
        submitter: 'B',
        source: 'External',
        createdAt: '2026-12-15',
        reviewed: false,
      },
    ])
    expect(clusters).toHaveLength(1)
  })

  it('creates a dated portfolio KPI snapshot', () => {
    const snapshot = createPortfolioSnapshot([idea({})], [])
    expect(snapshot.ideaCount).toBe(1)
    expect(snapshot.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('ranks local engagement and detects stalled stages', () => {
    const leaderboard = getIdeaLeaderboard([
      idea({ id: 'a', votes: 5, comments: 4, impact: 90 }),
      idea({ id: 'b', votes: 1, comments: 0, impact: 40 }),
    ])
    expect(leaderboard[0].ideaId).toBe('a')
    const aging = calculateStageAging(
      [idea({ id: 'old', updatedAt: '2025-01-01T00:00:00.000Z' })],
      new Date('2026-12-15T00:00:00.000Z'),
    )
    expect(aging[0].status).toBe('Stalled')
  })

  it('finds overcapacity resources and overdue milestones', () => {
    expect(
      getOvercapacityResources([
        { id: 'a', name: 'Team A', team: 'R&D', capacity: 100, allocated: 130, period: 'Q1' },
        { id: 'b', name: 'Team B', team: 'R&D', capacity: 100, allocated: 70, period: 'Q1' },
      ]),
    ).toHaveLength(1)
    expect(
      getOverdueMilestones(
        [
          { id: 'a', title: 'Due', date: '2026-01-01', owner: 'Team', complete: false },
          { id: 'b', title: 'Done', date: '2026-01-01', owner: 'Team', complete: true },
        ],
        new Date('2026-12-15T00:00:00.000Z'),
      ),
    ).toHaveLength(1)
  })

  it('calculates a deterministic local critical path', () => {
    const schedule = calculateCriticalPath([
      { id: 'a', title: 'Prototype', durationDays: 3, dependencyIds: [] },
      { id: 'b', title: 'Validate', durationDays: 2, dependencyIds: ['a'] },
      { id: 'c', title: 'Optional review', durationDays: 1, dependencyIds: [] },
    ])
    expect(schedule.criticalTaskIds).toContain('a')
    expect(schedule.criticalTaskIds).toContain('b')
    expect(schedule.cycleDetected).toBe(false)
  })
})
