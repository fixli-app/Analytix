import { describe } from './descriptive'

export interface StandardizationResult {
  values: (number | null)[]
  mean: number
  standardDeviation: number
}

export interface BoxCoxResult {
  lambda: number
  values: (number | null)[]
  logLikelihood: number
}

export function boxCoxTransform(values: readonly (number | null | undefined)[]): BoxCoxResult {
  const observations = values.filter(
    (value): value is number => value !== null && value !== undefined && Number.isFinite(value),
  )
  if (observations.length < 3)
    throw new Error('Box-Cox transformation requires at least three observations.')
  if (observations.some((value) => value <= 0)) {
    throw new Error('Box-Cox transformation requires strictly positive observations.')
  }

  let bestLambda = 1
  let bestLogLikelihood = Number.NEGATIVE_INFINITY
  for (let lambda = -2; lambda <= 2; lambda += 0.001) {
    const transformed = observations.map((value) =>
      Math.abs(lambda) < 1e-10 ? Math.log(value) : (value ** lambda - 1) / lambda,
    )
    const mean = transformed.reduce((sum, value) => sum + value, 0) / transformed.length
    const variance =
      transformed.reduce((sum, value) => sum + (value - mean) ** 2, 0) / transformed.length
    if (variance <= 0) continue
    const logJacobian = (lambda - 1) * observations.reduce((sum, value) => sum + Math.log(value), 0)
    const logLikelihood =
      logJacobian -
      (observations.length / 2) * Math.log(2 * Math.PI * variance) -
      observations.length / 2
    if (logLikelihood > bestLogLikelihood) {
      bestLogLikelihood = logLikelihood
      bestLambda = lambda
    }
  }

  const transformedValues = values.map((value) =>
    value === null || value === undefined || !Number.isFinite(value)
      ? null
      : Math.abs(bestLambda) < 1e-10
        ? Math.log(value)
        : (value ** bestLambda - 1) / bestLambda,
  )
  if (transformedValues.some((value) => value !== null && !Number.isFinite(value))) {
    throw new Error('Box-Cox transformation produced a non-finite value.')
  }
  return { lambda: bestLambda, values: transformedValues, logLikelihood: bestLogLikelihood }
}

export function standardize(values: readonly (number | null | undefined)[]): StandardizationResult {
  const summary = describe(values)
  if (summary.count < 2) {
    throw new Error('Minst två numeriska värden krävs för standardisering.')
  }
  if (summary.standardDeviation === 0) {
    throw new Error('Kolumnen måste variera för att kunna standardiseras.')
  }

  return {
    values: values.map((value) =>
      value !== null && value !== undefined && Number.isFinite(value)
        ? (value - summary.mean) / summary.standardDeviation
        : null,
    ),
    mean: summary.mean,
    standardDeviation: summary.standardDeviation,
  }
}
