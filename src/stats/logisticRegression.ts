import jStat from 'jstat'
import { LuDecomposition, Matrix } from 'ml-matrix'

export interface LogisticRegressionPredictor {
  name: string
  values: readonly (number | null | undefined)[]
}

export interface LogisticRegressionCoefficient {
  term: string
  estimate: number
  standardError: number
  zStatistic: number
  pValue: number
  confidenceInterval: [number, number]
}

export interface LogisticRegressionResult {
  count: number
  droppedCount: number
  coefficients: LogisticRegressionCoefficient[]
  nullDeviance: number
  residualDeviance: number
  rSquared: number
  accuracy: number
  iterations: number
  converged: boolean
  predictions: number[]
  roc: { threshold: number; sensitivity: number; specificity: number }[]
  auc: number
}

export function logisticRegression(
  response: readonly (number | null | undefined)[],
  predictors: readonly LogisticRegressionPredictor[],
  alpha = 0.05,
): LogisticRegressionResult {
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha >= 1)
    throw new Error('Alpha must be between 0 and 1.')
  if (predictors.length < 1 || predictors.length > 12)
    throw new Error('Logistic regression requires 1 to 12 predictors.')
  if (predictors.some((predictor) => predictor.values.length !== response.length)) {
    throw new Error('Response and predictor columns must have the same number of rows.')
  }
  const rows: { response: number; predictors: number[] }[] = []
  for (let rowIndex = 0; rowIndex < response.length; rowIndex += 1) {
    const outcome = response[rowIndex]
    const values = predictors.map((predictor) => predictor.values[rowIndex])
    if (outcome == null || values.some((value) => value == null)) continue
    if (outcome !== 0 && outcome !== 1)
      throw new Error(`Row ${rowIndex + 1} must contain a binary 0 or 1 response.`)
    if (values.some((value) => !Number.isFinite(value)))
      throw new Error(`Row ${rowIndex + 1} contains a non-finite predictor.`)
    rows.push({ response: outcome, predictors: values as number[] })
  }
  if (rows.length < predictors.length + 2)
    throw new Error(
      'Logistic regression requires at least one more row than the number of predictors.',
    )
  const positives = rows.filter((row) => row.response === 1).length
  const negatives = rows.length - positives
  if (positives === 0 || negatives === 0)
    throw new Error('Logistic regression requires both 0 and 1 outcomes.')

  const parameterCount = predictors.length + 1
  const design = rows.map((row) => [1, ...row.predictors])
  let beta = Array.from({ length: parameterCount }, () => 0)
  let converged = false
  let iterations = 0
  for (let iteration = 0; iteration < 50; iteration += 1) {
    iterations = iteration + 1
    const weights = design.map((_, rowIndex) => {
      const linear = beta.reduce(
        (sum, coefficient, index) => sum + coefficient * design[rowIndex][index],
        0,
      )
      const probability = 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, linear))))
      return Math.max(1e-8, probability * (1 - probability))
    })
    const information = Matrix.zeros(parameterCount, parameterCount)
    const gradient = Array.from({ length: parameterCount }, () => 0)
    rows.forEach((row, rowIndex) => {
      const linear = beta.reduce(
        (sum, coefficient, index) => sum + coefficient * design[rowIndex][index],
        0,
      )
      const probability = 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, linear))))
      for (let left = 0; left < parameterCount; left += 1) {
        gradient[left] += design[rowIndex][left] * (row.response - probability)
        for (let right = 0; right < parameterCount; right += 1) {
          information.set(
            left,
            right,
            information.get(left, right) +
              weights[rowIndex] * design[rowIndex][left] * design[rowIndex][right],
          )
        }
      }
    })
    const decomposition = new LuDecomposition(information)
    if (decomposition.isSingular())
      throw new Error('Logistic regression design matrix is singular or perfectly separated.')
    const gradientMatrix = new Matrix(parameterCount, 1)
    gradient.forEach((value, index) => gradientMatrix.set(index, 0, value))
    const delta = decomposition.solve(gradientMatrix)
    const next = beta.map((value, index) => value + delta.get(index, 0))
    const change = next.reduce(
      (max, value, index) => Math.max(max, Math.abs(value - beta[index])),
      0,
    )
    beta = next
    if (change < 1e-8) {
      converged = true
      break
    }
  }
  if (!converged) throw new Error('Logistic regression failed to converge.')

  const information = Matrix.zeros(parameterCount, parameterCount)
  const predictions = rows.map((_, rowIndex) => {
    const linear = beta.reduce(
      (sum, coefficient, index) => sum + coefficient * design[rowIndex][index],
      0,
    )
    const probability = 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, linear))))
    for (let left = 0; left < parameterCount; left += 1) {
      for (let right = 0; right < parameterCount; right += 1) {
        information.set(
          left,
          right,
          information.get(left, right) +
            probability * (1 - probability) * design[rowIndex][left] * design[rowIndex][right],
        )
      }
    }
    return probability
  })
  const covariance = new LuDecomposition(information).solve(Matrix.eye(parameterCount))
  const critical = jStat.normal.inv(1 - alpha / 2, 0, 1)
  const terms = ['Intercept', ...predictors.map((predictor) => predictor.name)]
  const coefficients = beta.map((estimate, index) => {
    const standardError = Math.sqrt(Math.max(0, covariance.get(index, index)))
    const zStatistic = standardError === 0 ? 0 : estimate / standardError
    const pValue = 2 * (1 - jStat.normal.cdf(Math.abs(zStatistic), 0, 1))
    return {
      term: terms[index],
      estimate,
      standardError,
      zStatistic,
      pValue,
      confidenceInterval: [
        estimate - critical * standardError,
        estimate + critical * standardError,
      ] as [number, number],
    }
  })

  const interceptProbability = positives / rows.length
  const nullDeviance =
    -2 *
    (positives * Math.log(interceptProbability) + negatives * Math.log1p(-interceptProbability))
  const residualDeviance =
    -2 *
    rows.reduce((sum, row, index) => {
      const probability = Math.max(1e-12, Math.min(1 - 1e-12, predictions[index]))
      return sum + (row.response === 1 ? Math.log(probability) : Math.log1p(-probability))
    }, 0)
  const correct = rows.reduce(
    (count, row, index) => count + ((predictions[index] >= 0.5 ? 1 : 0) === row.response ? 1 : 0),
    0,
  )
  const positiveRows = rows.filter((row) => row.response === 1)
  const negativeRows = rows.filter((row) => row.response === 0)
  const roc = Array.from({ length: 101 }, (_, index) => {
    const threshold = index / 100
    const sensitivity =
      positiveRows.length === 0
        ? 0
        : positiveRows.filter((row) => {
            const rowIndex = rows.indexOf(row)
            return predictions[rowIndex] >= threshold
          }).length / positiveRows.length
    const specificity =
      negativeRows.length === 0
        ? 0
        : negativeRows.filter((row) => {
            const rowIndex = rows.indexOf(row)
            return predictions[rowIndex] < threshold
          }).length / negativeRows.length
    return { threshold, sensitivity, specificity }
  })
  let auc = 0
  for (let index = 1; index < roc.length; index += 1) {
    auc +=
      ((roc[index].threshold - roc[index - 1].threshold) *
        (roc[index].sensitivity + roc[index - 1].sensitivity)) /
      2
  }

  return {
    count: rows.length,
    droppedCount: response.length - rows.length,
    coefficients,
    nullDeviance,
    residualDeviance,
    rSquared: nullDeviance === 0 ? 1 : 1 - residualDeviance / nullDeviance,
    accuracy: correct / rows.length,
    iterations,
    converged,
    predictions,
    roc,
    auc,
  }
}
