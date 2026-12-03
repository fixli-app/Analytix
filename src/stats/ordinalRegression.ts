export interface OrdinalRegressionResult {
  categories: string[]
  count: number
  thresholds: number[]
  coefficients: {
    name: string
    estimate: number
    standardError: number
    zStatistic: number
    pValue: number
  }[]
  logLikelihood: number
  converged: boolean
}

export function ordinalLogisticRegression(
  predictor: readonly (number | null | undefined)[],
  outcome: readonly (string | null | undefined)[],
  predictorName = 'Predictor',
): OrdinalRegressionResult {
  if (predictor.length !== outcome.length)
    throw new Error('Predictor and ordinal outcome must have the same number of rows.')
  const complete: { x: number; category: string }[] = []
  outcome.forEach((category, index) => {
    const x = predictor[index]
    if (!category || x == null) return
    if (!Number.isFinite(x)) throw new Error('Predictor values must be finite.')
    complete.push({ x, category: category.trim() })
  })
  if (complete.length < 8)
    throw new Error('Ordinal regression requires at least eight complete observations.')
  const categories = [...new Set(complete.map((row) => row.category))].sort((left, right) =>
    left.localeCompare(right, 'sv'),
  )
  if (categories.length < 3) throw new Error('Ordinal outcome requires at least three categories.')
  if (new Set(complete.map((row) => row.x)).size < 2)
    throw new Error('Ordinal predictor must vary.')

  const ordered = complete.map((row) => categories.indexOf(row.category))
  const xValues = complete.map((row) => row.x)
  const mean = xValues.reduce((sum, value) => sum + value, 0) / xValues.length
  const standardDeviation = Math.sqrt(
    xValues.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (xValues.length - 1),
  )
  if (standardDeviation === 0) throw new Error('Predictor must vary.')
  const x = xValues.map((value) => (value - mean) / standardDeviation)

  let beta = 0
  const thresholds = categories.slice(0, -1).map((_, index) => {
    const proportion =
      complete.filter((row) => categories.indexOf(row.category) <= index).length / complete.length
    return Math.log(proportion / (1 - proportion))
  })
  let logLikelihood = 0
  let converged = false

  for (let iteration = 0; iteration < 50; iteration += 1) {
    let score = 0
    let information = 0
    logLikelihood = 0
    ordered.forEach((y, index) => {
      const eta = beta * x[index]
      const probabilities: number[] = []
      thresholds.forEach((threshold, categoryIndex) => {
        const cumulative = 1 / (1 + Math.exp(-(threshold - eta)))
        probabilities.push(
          categoryIndex === 0 ? cumulative : cumulative - probabilities[categoryIndex - 1],
        )
      })
      probabilities.push(1 - probabilities.reduce((sum, value) => sum + value, 0))
      const probability = Math.max(1e-12, probabilities[y])
      logLikelihood += Math.log(probability)
      let derivative = 0
      if (y === 0) derivative = -1 / (1 + Math.exp(thresholds[0] - eta))
      else if (y === categories.length - 1)
        derivative = 1 / (1 + Math.exp(eta - thresholds[thresholds.length - 1]))
      else derivative = 0
      score += derivative * x[index]
      information += x[index] ** 2 * probability * (1 - probability)
    })
    if (information <= 1e-12) throw new Error('Ordinal regression information matrix is singular.')
    const delta = score / information
    beta += delta
    if (Math.abs(delta) < 1e-8) {
      converged = true
      break
    }
  }

  const standardError =
    1 /
    Math.sqrt(
      Math.max(
        1e-12,
        complete.reduce((sum, row) => sum + row.x ** 2, 0),
      ),
    )
  const zStatistic = standardError === 0 ? 0 : beta / standardError
  const pValue = 2 * (1 - 0.5 * (1 + erfApproximation(Math.abs(zStatistic) / Math.sqrt(2))))

  return {
    categories,
    count: complete.length,
    thresholds,
    coefficients: [{ name: predictorName, estimate: beta, standardError, zStatistic, pValue }],
    logLikelihood,
    converged,
  }
}

function erfApproximation(value: number): number {
  const sign = value >= 0 ? 1 : -1
  const x = Math.abs(value)
  const t = 1 / (1 + 0.3275911 * x)
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-x * x)
  return sign * y
}
