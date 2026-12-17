import { chiSquareSurvival } from './chiSquareDistribution'

export interface ChiSquareGoodnessOfFitResult {
  count: number
  categories: string[]
  probabilities: number[]
  probabilitySource: 'equal' | 'specified'
  observed: number[]
  expected: number[]
  statistic: number
  degreesOfFreedom: number
  pValue: number
  minimumExpectedCount: number
  cellsBelowFive: number
  alpha: number
}

export interface CategoryProbability {
  category: string
  probability: number
}

export function chiSquareGoodnessOfFit(
  values: readonly (string | number | null | undefined)[],
  categoryProbabilities: readonly CategoryProbability[],
  alpha = 0.05,
): ChiSquareGoodnessOfFitResult {
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
    throw new Error('Alpha must be greater than 0 and less than 1.')
  }
  if (categoryProbabilities.length < 2) {
    throw new Error('The goodness-of-fit test requires at least two expected categories.')
  }
  const categories = categoryProbabilities.map(({ category }) => category.trim())
  const probabilities = categoryProbabilities.map(({ probability }) => probability)
  if (
    categories.some((category) => category.trim() === '') ||
    new Set(categories).size !== categories.length
  ) {
    throw new Error('Expected categories must be unique and non-empty.')
  }
  if (
    probabilities.some((probability) => !Number.isFinite(probability) || probability <= 0) ||
    Math.abs(probabilities.reduce((total, probability) => total + probability, 0) - 1) > 1e-8
  ) {
    throw new Error('Expected probabilities must be positive and sum to 1.')
  }
  const observations = values.filter((value) => value !== null && value !== undefined)
  if (
    observations.some(
      (value) =>
        (typeof value === 'number' && !Number.isFinite(value)) ||
        (typeof value === 'string' && value.trim() === ''),
    )
  ) {
    throw new Error('The category column contains invalid values.')
  }
  if (observations.length === 0) {
    throw new Error('There are no observations for the goodness-of-fit test.')
  }
  const categorySet = new Set(categories)
  if (observations.some((value) => !categorySet.has(String(value).trim()))) {
    throw new Error('An observation has a category without a specified probability.')
  }
  const counts = new Map(categories.map((category) => [category, 0]))
  observations.forEach((value) => {
    const category = String(value).trim()
    counts.set(category, counts.get(category)! + 1)
  })
  const observed = categories.map((category) => counts.get(category)!)
  const expected = probabilities.map((probability) => observations.length * probability)
  const statistic = observed.reduce(
    (total, observedCount, index) =>
      total + (observedCount - expected[index]) ** 2 / expected[index],
    0,
  )
  const degreesOfFreedom = categories.length - 1

  return {
    count: observations.length,
    categories,
    probabilities,
    probabilitySource: 'specified',
    observed,
    expected,
    statistic,
    degreesOfFreedom,
    pValue: chiSquareSurvival(statistic, degreesOfFreedom),
    minimumExpectedCount: Math.min(...expected),
    cellsBelowFive: expected.filter((count) => count < 5).length,
    alpha,
  }
}

export function chiSquareUniformGoodnessOfFit(
  values: readonly (string | number | null | undefined)[],
  alpha = 0.05,
): ChiSquareGoodnessOfFitResult {
  const observations = values.filter((value) => value !== null && value !== undefined)
  if (
    observations.some(
      (value) =>
        (typeof value === 'number' && !Number.isFinite(value)) ||
        (typeof value === 'string' && value.trim() === ''),
    )
  ) {
    throw new Error('The category column contains invalid values.')
  }
  if (observations.length === 0) {
    throw new Error('There are no observations for the goodness-of-fit test.')
  }
  const categories = [...new Set(observations.map((value) => String(value).trim()))].sort((a, b) =>
    a.localeCompare(b, 'sv'),
  )
  if (categories.length < 2) {
    throw new Error('The goodness-of-fit test requires at least two categories.')
  }
  const probability = 1 / categories.length
  const result = chiSquareGoodnessOfFit(
    values,
    categories.map((category) => ({ category, probability })),
    alpha,
  )
  return { ...result, probabilitySource: 'equal' }
}
