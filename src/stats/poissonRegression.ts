import jStat from 'jstat'
import { LuDecomposition, Matrix } from 'ml-matrix'

export interface PoissonRegressionPredictor {
  name: string
  values: readonly (number | null | undefined)[]
}

function logFactorial(value: number): number {
  let result = 0
  for (let index = 2; index <= value; index += 1) result += Math.log(index)
  return result
}

export interface PoissonRegressionCoefficient {
  term: string
  estimate: number
  standardError: number
  zStatistic: number
  pValue: number
  confidenceInterval: [number, number]
}

export interface PoissonRegressionResult {
  count: number
  droppedCount: number
  coefficients: PoissonRegressionCoefficient[]
  deviance: number
  pseudoRSquared: number
  logLikelihood: number
  iterations: number
  converged: boolean
  predictions: number[]
}

export function poissonRegression(
  response: readonly (number | null | undefined)[],
  predictors: readonly PoissonRegressionPredictor[],
  exposure: readonly (number | null | undefined)[] | null = null,
  alpha = 0.05,
): PoissonRegressionResult {
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha >= 1)
    throw new Error('Alpha must be between 0 and 1.')
  if (predictors.length < 1 || predictors.length > 12)
    throw new Error('Poisson regression requires 1 to 12 predictors.')
  if (predictors.some((predictor) => predictor.values.length !== response.length)) {
    throw new Error('Response and predictor columns must have the same number of rows.')
  }
  if (exposure && exposure.length !== response.length)
    throw new Error('Exposure and response columns must have the same number of rows.')

  const rows: { response: number; predictors: number[]; exposure: number }[] = []
  for (let rowIndex = 0; rowIndex < response.length; rowIndex += 1) {
    const count = response[rowIndex]
    const predictorValues = predictors.map((predictor) => predictor.values[rowIndex])
    if (count == null || predictorValues.some((value) => value == null)) continue
    if (!Number.isInteger(count) || count < 0)
      throw new Error(`Row ${rowIndex + 1} must contain a non-negative integer count.`)
    if (predictorValues.some((value) => !Number.isFinite(value)))
      throw new Error(`Row ${rowIndex + 1} contains a non-finite predictor.`)
    const exposureValue = exposure ? exposure[rowIndex] : 1
    if (exposureValue == null || !Number.isFinite(exposureValue) || exposureValue <= 0) {
      throw new Error(`Row ${rowIndex + 1} has invalid exposure.`)
    }
    rows.push({ response: count, predictors: predictorValues as number[], exposure: exposureValue })
  }
  if (rows.length < predictors.length + 2)
    throw new Error(
      'Poisson regression requires at least one more row than the number of predictors.',
    )

  const parameterCount = predictors.length + 1
  const design = rows.map((row) => [1, ...row.predictors])
  let beta = Array.from({ length: parameterCount }, () => 0)
  let converged = false
  let iterations = 0
  for (let iteration = 0; iteration < 50; iteration += 1) {
    iterations = iteration + 1
    const information = Matrix.zeros(parameterCount, parameterCount)
    const gradient = Array.from({ length: parameterCount }, () => 0)
    rows.forEach((row, rowIndex) => {
      const linear = beta.reduce(
        (sum, coefficient, index) => sum + coefficient * design[rowIndex][index],
        0,
      )
      const fitted = Math.exp(Math.max(-30, Math.min(30, linear))) * row.exposure
      for (let left = 0; left < parameterCount; left += 1) {
        gradient[left] += design[rowIndex][left] * (row.response - fitted)
        for (let right = 0; right < parameterCount; right += 1) {
          information.set(
            left,
            right,
            information.get(left, right) +
              fitted * design[rowIndex][left] * design[rowIndex][right],
          )
        }
      }
    })
    const decomposition = new LuDecomposition(information)
    if (decomposition.isSingular()) throw new Error('Poisson regression design matrix is singular.')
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
  if (!converged) throw new Error('Poisson regression failed to converge.')

  const information = Matrix.zeros(parameterCount, parameterCount)
  const predictions = rows.map((row, rowIndex) => {
    const linear = beta.reduce(
      (sum, coefficient, index) => sum + coefficient * design[rowIndex][index],
      0,
    )
    const fitted = Math.exp(Math.max(-30, Math.min(30, linear))) * row.exposure
    for (let left = 0; left < parameterCount; left += 1) {
      for (let right = 0; right < parameterCount; right += 1) {
        information.set(
          left,
          right,
          information.get(left, right) + fitted * design[rowIndex][left] * design[rowIndex][right],
        )
      }
    }
    return fitted
  })
  const covariance = new LuDecomposition(information).solve(Matrix.eye(parameterCount))
  const critical = jStat.normal.inv(1 - alpha / 2, 0, 1)
  const coefficients = beta.map((estimate, index) => {
    const standardError = Math.sqrt(Math.max(0, covariance.get(index, index)))
    const zStatistic = standardError === 0 ? 0 : estimate / standardError
    const pValue = 2 * (1 - jStat.normal.cdf(Math.abs(zStatistic), 0, 1))
    return {
      term: index === 0 ? 'Intercept' : predictors[index - 1].name,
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

  const meanCount = rows.reduce((sum, row) => sum + row.response, 0) / rows.length
  const logLikelihood = rows.reduce((sum, row, index) => {
    const fitted = Math.max(1e-12, predictions[index])
    return sum + row.response * Math.log(fitted) - fitted - logFactorial(row.response)
  }, 0)
  const saturated = rows.reduce((sum, row) => {
    if (row.response === 0) return sum
    return sum + row.response * Math.log(row.response)
  }, 0)
  const nullLogLikelihood = rows.reduce((sum, row) => {
    if (row.response === 0) return sum - meanCount
    return sum + row.response * Math.log(meanCount) - meanCount
  }, 0)
  const residualLogLikelihood = rows.reduce((sum, row, index) => {
    const fitted = Math.max(1e-12, predictions[index])
    if (row.response === 0) return sum - fitted
    return sum + row.response * Math.log(fitted) - fitted - logFactorial(row.response)
  }, 0)
  const deviance = Math.max(0, 2 * (saturated - residualLogLikelihood))
  const pseudoRSquared = nullLogLikelihood === 0 ? 1 : 1 - residualLogLikelihood / nullLogLikelihood

  return {
    count: rows.length,
    droppedCount: response.length - rows.length,
    coefficients,
    deviance,
    pseudoRSquared,
    logLikelihood,
    iterations,
    converged,
    predictions,
  }
}
