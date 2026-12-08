import jStat from 'jstat'
import { LuDecomposition, Matrix } from 'ml-matrix'

export interface CoxRegressionPredictor {
  name: string
  values: readonly (number | null | undefined)[]
}

export interface CoxRegressionCoefficient {
  term: string
  estimate: number
  standardError: number
  zStatistic: number
  pValue: number
  hazardRatio: number
  confidenceInterval: [number, number]
}

export interface CoxRegressionResult {
  count: number
  droppedCount: number
  eventCount: number
  coefficients: CoxRegressionCoefficient[]
  concordance: number
  logLikelihood: number
  alpha: number
  converged: boolean
  iterations: number
  tiedEventCount: number
  residualStandardDeviation: number
  martingaleResidualRange: [number, number]
}

export function coxProportionalHazards(
  times: readonly (number | null | undefined)[],
  statuses: readonly (number | null | undefined)[],
  predictors: readonly CoxRegressionPredictor[],
  alpha = 0.05,
): CoxRegressionResult {
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha >= 1)
    throw new Error('Alpha must be between 0 and 1.')
  if (predictors.length < 1 || predictors.length > 12)
    throw new Error('Cox regression requires 1 to 12 predictors.')
  if (
    times.length !== statuses.length ||
    predictors.some((predictor) => predictor.values.length !== times.length)
  ) {
    throw new Error('Time, status, and predictor columns must have the same number of rows.')
  }

  const complete: { time: number; event: boolean; predictors: number[] }[] = []
  for (let index = 0; index < times.length; index += 1) {
    const time = times[index]
    const status = statuses[index]
    const predictorValues = predictors.map((predictor) => predictor.values[index])
    if (time == null || status == null || predictorValues.some((value) => value == null)) continue
    if (!Number.isFinite(time) || time < 0)
      throw new Error(`Survival time on row ${index + 1} must be finite and nonnegative.`)
    if (status !== 0 && status !== 1)
      throw new Error(`Event status on row ${index + 1} must be 0 or 1.`)
    if (predictorValues.some((value) => !Number.isFinite(value)))
      throw new Error(`Predictor value on row ${index + 1} is non-finite.`)
    complete.push({ time, event: status === 1, predictors: predictorValues as number[] })
  }
  const eventCount = complete.filter((observation) => observation.event).length
  if (eventCount === 0) throw new Error('Cox regression requires at least one event.')
  if (complete.length < predictors.length + 2)
    throw new Error('Cox regression requires at least one more complete row than predictors.')

  const parameterCount = predictors.length
  let beta = Array.from({ length: parameterCount }, () => 0)
  let converged = false
  let iterations = 0
  let logLikelihood = 0

  for (let iteration = 0; iteration < 50; iteration += 1) {
    iterations = iteration + 1
    const score = Array.from({ length: parameterCount }, () => 0)
    const information = Matrix.zeros(parameterCount, parameterCount)
    logLikelihood = 0
    const eventTimes = [
      ...new Set(
        complete.filter((observation) => observation.event).map((observation) => observation.time),
      ),
    ].sort((left, right) => left - right)

    eventTimes.forEach((eventTime) => {
      const riskSet = complete.filter((observation) => observation.time >= eventTime)
      const events = complete.filter(
        (observation) => observation.event && observation.time === eventTime,
      )
      if (riskSet.length === 0) return
      const weights = riskSet.map((observation) => {
        const linear = beta.reduce(
          (sum, coefficient, index) => sum + coefficient * observation.predictors[index],
          0,
        )
        return Math.exp(Math.max(-30, Math.min(30, linear)))
      })
      const weightTotal = weights.reduce((sum, weight) => sum + weight, 0)
      const weightedMeans = Array.from(
        { length: parameterCount },
        (_, predictorIndex) =>
          riskSet.reduce(
            (sum, observation, index) =>
              sum + weights[index] * observation.predictors[predictorIndex],
            0,
          ) / weightTotal,
      )
      events.forEach((event) => {
        const linear = beta.reduce(
          (sum, coefficient, index) => sum + coefficient * event.predictors[index],
          0,
        )
        logLikelihood += linear
        event.predictors.forEach((value, predictorIndex) => {
          score[predictorIndex] += value - weightedMeans[predictorIndex]
        })
      })
      logLikelihood -= events.length * Math.log(weightTotal)
      riskSet.forEach((observation, riskIndex) => {
        const weight = weights[riskIndex]
        for (let left = 0; left < parameterCount; left += 1) {
          for (let right = 0; right < parameterCount; right += 1) {
            information.set(
              left,
              right,
              information.get(left, right) -
                (events.length *
                  weight *
                  (observation.predictors[left] - weightedMeans[left]) *
                  (observation.predictors[right] - weightedMeans[right])) /
                  weightTotal,
            )
          }
        }
      })
    })

    for (let left = 0; left < parameterCount; left += 1) {
      for (let right = 0; right < parameterCount; right += 1) {
        information.set(left, right, -information.get(left, right))
      }
    }
    const decomposition = new LuDecomposition(information)
    if (decomposition.isSingular())
      throw new Error('Cox regression design matrix is singular or perfectly separated.')
    const scoreMatrix = new Matrix(parameterCount, 1)
    score.forEach((value, index) => scoreMatrix.set(index, 0, value))
    const delta = decomposition.solve(scoreMatrix)
    const next = beta.map((value, index) => value + delta.get(index, 0))
    const change = next.reduce(
      (maximum, value, index) => Math.max(maximum, Math.abs(value - beta[index])),
      0,
    )
    beta = next
    if (change < 1e-7) {
      converged = true
      break
    }
  }
  if (!converged) throw new Error('Cox regression failed to converge.')

  const covariance = Matrix.zeros(parameterCount, parameterCount)
  const eventTimes = [
    ...new Set(
      complete.filter((observation) => observation.event).map((observation) => observation.time),
    ),
  ].sort((left, right) => left - right)
  eventTimes.forEach((eventTime) => {
    const riskSet = complete.filter((observation) => observation.time >= eventTime)
    const events = complete.filter(
      (observation) => observation.event && observation.time === eventTime,
    )
    const weights = riskSet.map((observation) => {
      const linear = beta.reduce(
        (sum, coefficient, index) => sum + coefficient * observation.predictors[index],
        0,
      )
      return Math.exp(Math.max(-30, Math.min(30, linear)))
    })
    const weightTotal = weights.reduce((sum, weight) => sum + weight, 0)
    const means = Array.from(
      { length: parameterCount },
      (_, predictorIndex) =>
        riskSet.reduce(
          (sum, observation, index) =>
            sum + weights[index] * observation.predictors[predictorIndex],
          0,
        ) / weightTotal,
    )
    riskSet.forEach((observation, index) => {
      for (let left = 0; left < parameterCount; left += 1) {
        for (let right = 0; right < parameterCount; right += 1) {
          covariance.set(
            left,
            right,
            covariance.get(left, right) +
              (events.length *
                weights[index] *
                (observation.predictors[left] - means[left]) *
                (observation.predictors[right] - means[right])) /
                weightTotal,
          )
        }
      }
    })
  })
  const covarianceDecomposition = new LuDecomposition(covariance)
  if (covarianceDecomposition.isSingular())
    throw new Error('Cox regression covariance matrix is singular.')
  const inverse = covarianceDecomposition.solve(Matrix.eye(parameterCount))
  const critical = jStat.normal.inv(1 - alpha / 2, 0, 1)

  const coefficients = beta.map((estimate, index) => {
    const standardError = Math.sqrt(Math.max(0, inverse.get(index, index)))
    const zStatistic = standardError === 0 ? 0 : estimate / standardError
    const pValue = 2 * (1 - jStat.normal.cdf(Math.abs(zStatistic), 0, 1))
    return {
      term: predictors[index].name,
      estimate,
      standardError,
      zStatistic,
      pValue,
      hazardRatio: Math.exp(Math.max(-30, Math.min(30, estimate))),
      confidenceInterval: [
        estimate - critical * standardError,
        estimate + critical * standardError,
      ] as [number, number],
    }
  })

  let concordant = 0
  let comparable = 0
  for (let left = 0; left < complete.length; left += 1) {
    if (!complete[left].event) continue
    for (let right = 0; right < complete.length; right += 1) {
      if (complete[left].time >= complete[right].time) continue
      if (!complete[right].event && complete[right].time < complete[left].time) continue
      comparable += 1
      const riskLeft = beta.reduce(
        (sum, coefficient, index) => sum + coefficient * complete[left].predictors[index],
        0,
      )
      const riskRight = beta.reduce(
        (sum, coefficient, index) => sum + coefficient * complete[right].predictors[index],
        0,
      )
      if (riskLeft > riskRight) concordant += 1
      else if (riskLeft === riskRight) concordant += 0.5
    }
  }

  const tiedEventCount = eventTimes.reduce((sum, eventTime) => {
    const count = complete.filter(
      (observation) => observation.event && observation.time === eventTime,
    ).length
    return sum + (count > 1 ? count : 0)
  }, 0)
  const residuals = complete.map((observation) => {
    const cumulativeRisk = eventTimes
      .filter((eventTime) => observation.time >= eventTime)
      .reduce((sum, eventTime) => {
        const riskSet = complete.filter((candidate) => candidate.time >= eventTime)
        const weights = riskSet.map((candidate) => {
          const linear = beta.reduce(
            (total, coefficient, index) => total + coefficient * candidate.predictors[index],
            0,
          )
          return Math.exp(Math.max(-30, Math.min(30, linear)))
        })
        const denominator = weights.reduce((total, weight) => total + weight, 0)
        const eventCountAtTime = complete.filter(
          (candidate) => candidate.event && candidate.time === eventTime,
        ).length
        const linear = beta.reduce(
          (total, coefficient, index) => total + coefficient * observation.predictors[index],
          0,
        )
        const ownWeight = Math.exp(Math.max(-30, Math.min(30, linear)))
        return sum + (denominator === 0 ? 0 : (eventCountAtTime * ownWeight) / denominator)
      }, 0)
    return (observation.event ? 1 : 0) - cumulativeRisk
  })
  const residualMean = residuals.reduce((sum, value) => sum + value, 0) / residuals.length
  const residualStandardDeviation =
    residuals.length < 2
      ? 0
      : Math.sqrt(
          residuals.reduce((sum, value) => sum + (value - residualMean) ** 2, 0) /
            (residuals.length - 1),
        )
  const martingaleResidualRange: [number, number] =
    residuals.length === 0 ? [0, 0] : [Math.min(...residuals), Math.max(...residuals)]

  return {
    count: complete.length,
    droppedCount: times.length - complete.length,
    eventCount,
    coefficients,
    concordance: comparable === 0 ? 0.5 : concordant / comparable,
    logLikelihood,
    alpha,
    converged,
    iterations,
    tiedEventCount,
    residualStandardDeviation,
    martingaleResidualRange,
  }
}
