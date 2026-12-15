export type InnovationStage = 'Discover' | 'Select' | 'Develop' | 'Validate' | 'Scale'
export type InnovationPriority = 'High' | 'Medium' | 'Low'

export interface InnovationIdea {
  id: string
  title: string
  description: string
  category: string
  impact: number
  feasibility: number
  strategicFit: number
  confidence: number
  owner: string
  stage: InnovationStage
  createdAt: string
  updatedAt: string
}

export interface TechnologySignal {
  id: string
  title: string
  source: string
  signal: 'Emerging' | 'Growing' | 'Established' | 'Declining'
  relevance: number
  horizon: '0–1 year' | '1–3 years' | '3–5 years' | '5+ years'
  note: string
}

export interface StageGate {
  id: string
  stage: InnovationStage
  name: string
  complete: boolean
}

export function innovationPriority(idea: InnovationIdea): InnovationPriority {
  const score = innovationScore(idea)
  if (score >= 72) return 'High'
  if (score >= 48) return 'Medium'
  return 'Low'
}

export function innovationScore(
  idea: Pick<InnovationIdea, 'impact' | 'feasibility' | 'strategicFit' | 'confidence'>,
): number {
  const impact = clampScore(idea.impact)
  const feasibility = clampScore(idea.feasibility)
  const strategicFit = clampScore(idea.strategicFit)
  const confidence = clampScore(idea.confidence)
  return Math.round(impact * 0.35 + feasibility * 0.25 + strategicFit * 0.25 + confidence * 0.15)
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(100, value))
}

export function rankInnovationIdeas(ideas: readonly InnovationIdea[]): InnovationIdea[] {
  return [...ideas].sort((left, right) => {
    const scoreDifference = innovationScore(right) - innovationScore(left)
    if (scoreDifference !== 0) return scoreDifference
    return right.updatedAt.localeCompare(left.updatedAt)
  })
}

export const innovationStages: readonly InnovationStage[] = [
  'Discover',
  'Select',
  'Develop',
  'Validate',
  'Scale',
]

export function nextInnovationStage(stage: InnovationStage): InnovationStage {
  const index = innovationStages.indexOf(stage)
  return innovationStages[Math.min(index + 1, innovationStages.length - 1)]
}

export function defaultStageGates(stage: InnovationStage): StageGate[] {
  const gates: Record<InnovationStage, string[]> = {
    Discover: ['Problem evidence', 'Stakeholder need', 'Initial idea'],
    Select: ['Value hypothesis', 'Risk review', 'Resource fit'],
    Develop: ['Prototype', 'Success metric', 'Owner assigned'],
    Validate: ['Evidence result', 'Customer feedback', 'Decision review'],
    Scale: ['Implementation plan', 'ROI case', 'Scale owner'],
  }
  return gates[stage].map((name, index) => ({
    id: `${stage}-${index}`,
    stage,
    name,
    complete: false,
  }))
}
