import { describe, expect, it } from 'vitest'
import innovationIllustrations from '../innovationIllustrations.json'
import {
  defaultInnovationProject,
  innovationCompletion,
  trizPrinciples,
  innovationApplications,
  generateInnovationConcepts,
  rankInnovationIllustrations,
} from '../innovationWorkbench'

describe('Innovation Studio model', () => {
  it('indexes the complete illustration library with images and descriptions', () => {
    expect(innovationIllustrations.length).toBeGreaterThanOrEqual(900)
    expect(
      innovationIllustrations.every((item) => item.title && item.description && item.image),
    ).toBe(true)
    expect(innovationIllustrations.some((item) => item.title === 'Active noise suppression')).toBe(
      true,
    )
  })

  it('ranks smart illustration matches ahead of unrelated cases', () => {
    const project = {
      ...defaultInnovationProject(),
      problem: 'Acoustic noise harms the operator',
      improvingParameter: 'Noise reduction',
      worseningParameter: 'Cost',
      selectedPrinciples: ['Feedback'],
      resourceCategories: ['Information', 'Field or energy'],
    }
    const activeNoise = innovationIllustrations.find(
      (item) => item.title === 'Active noise suppression',
    )!
    const unrelated = innovationIllustrations.find(
      (item) => item.title !== 'Active noise suppression',
    )!
    const ranked = rankInnovationIllustrations([unrelated, activeNoise], project, '', 'relevant')
    expect(ranked[0].illustration.title).toBe('Active noise suppression')
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score)
    expect(ranked[0].illustration.matchReasons.length).toBeGreaterThan(0)
  })

  it('starts a project with a pending decision', () => {
    const project = defaultInnovationProject()
    expect(project.title).toBe('New innovation project')
    expect(project.decision).toBe('pending')
    expect(innovationCompletion(project)).toBeGreaterThanOrEqual(11)
  })

  it('increases completion as evidence and decisions are added', () => {
    const project = {
      ...defaultInnovationProject(),
      title: 'Improve cooling',
      problem: 'Cooling is uneven',
      desiredOutcome: 'Stable temperature',
      harmfulEffect: 'Sensitive components overheat',
      improvingParameter: 'Cooling speed',
      worseningParameter: 'Energy use',
      selectedPrinciples: ['Segmentation'],
      resources: ['Existing airflow'],
      experiment: 'Test a removable cooling plate',
      evidence: 'Temperature variation reduced',
      resourceCategories: ['Substance', 'Information'],
      failureMode: 'Cooling plate does not engage',
      failureCause: 'Sensor threshold too high',
      failureDetection: 'Temperature log',
      failureSeverity: 5,
      failureLikelihood: 3,
      failureRisk: 15,
      decision: 'adopt' as const,
    }
    expect(innovationCompletion(project)).toBe(100)
  })

  it('exposes the complete 40-principle catalog and 10 applications', () => {
    expect(trizPrinciples).toHaveLength(40)
    expect(new Set(trizPrinciples.map((principle) => principle.number)).size).toBe(40)
    expect(innovationApplications).toHaveLength(10)
  })

  it('generates ranked local solution concepts from project context', () => {
    const project = {
      ...defaultInnovationProject(),
      problem: 'Changeover takes too long',
      desiredOutcome: 'Changeover below 10 minutes',
      improvingParameter: 'Speed',
      worseningParameter: 'Accuracy',
      selectedPrinciples: ['Segmentation', 'Feedback'],
    }
    const concepts = generateInnovationConcepts(project)
    expect(concepts).toHaveLength(3)
    expect(concepts.every((concept) => concept.experiment.includes('5–10 observations'))).toBe(true)
    expect(concepts.map((concept) => concept.principleName)).toContain('Segmentation')
  })

  it('exposes named principle prompts and examples', () => {
    expect(trizPrinciples.length).toBeGreaterThanOrEqual(7)
    expect(trizPrinciples.find((principle) => principle.name === 'Segmentation')).toMatchObject({
      number: 1,
      examples: expect.any(Array),
    })
  })
})
