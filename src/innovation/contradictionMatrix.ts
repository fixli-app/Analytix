export interface ContradictionParameter {
  id: string
  label: string
  keywords: string[]
}

export interface ContradictionRecommendation {
  principleNumbers: number[]
  reason: string
}

export const contradictionParameters: ContradictionParameter[] = [
  { id: 'weight', label: 'Weight', keywords: ['weight', 'mass', 'load', 'heaviness'] },
  { id: 'strength', label: 'Strength', keywords: ['strength', 'durability', 'stiffness', 'wear'] },
  { id: 'speed', label: 'Speed', keywords: ['speed', 'cycle time', 'throughput', 'latency'] },
  {
    id: 'accuracy',
    label: 'Accuracy',
    keywords: ['accuracy', 'precision', 'repeatability', 'stability'],
  },
  { id: 'complexity', label: 'Complexity', keywords: ['complexity', 'parts', 'steps', 'assembly'] },
  { id: 'cost', label: 'Cost', keywords: ['cost', 'price', 'energy', 'material use'] },
  {
    id: 'reliability',
    label: 'Reliability',
    keywords: ['reliability', 'failure', 'downtime', 'quality'],
  },
  {
    id: 'adaptability',
    label: 'Adaptability',
    keywords: ['adaptability', 'flexibility', 'changeover', 'variant'],
  },
]

export function matchContradictionParameter(value: string): ContradictionParameter | null {
  const normalized = value.trim().toLowerCase()
  if (!normalized) return null
  return (
    contradictionParameters.find((parameter) =>
      parameter.keywords.some((keyword) => normalized.includes(keyword)),
    ) ?? null
  )
}

export function recommendContradictionPrinciples(
  improving: string,
  worsening: string,
): ContradictionRecommendation {
  const improvingParameter = matchContradictionParameter(improving)
  const worseningParameter = matchContradictionParameter(worsening)

  if (!improvingParameter && !worseningParameter) {
    return {
      principleNumbers: [1, 13, 35],
      reason: 'No exact parameter match. Start with segmentation, inversion, and parameter change.',
    }
  }

  const key = `${improvingParameter?.id ?? 'general'}-${worseningParameter?.id ?? 'general'}`
  const matrix: Record<string, number[]> = {
    'weight-strength': [1, 2, 15, 35],
    'speed-accuracy': [13, 35, 15, 28],
    'strength-cost': [1, 13, 15, 35],
    'complexity-reliability': [1, 13, 25, 35],
    'speed-cost': [10, 13, 15, 35],
    'accuracy-reliability': [10, 15, 28, 35],
  }

  return {
    principleNumbers: matrix[key] ?? [1, 10, 13, 35],
    reason: 'Principles are ranked as starting directions for the stated contradiction.',
  }
}
