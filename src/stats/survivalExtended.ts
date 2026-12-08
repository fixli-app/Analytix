import jStat from 'jstat'
import { LuDecomposition, Matrix, QrDecomposition } from 'ml-matrix'

export interface CensoringSummary {
  count: number
  events: number
  rightCensored: number
  leftCensored: number
  intervalCensored: number
  unknown: number
}

export function censoringSummary(
  statuses: readonly (number | string | null | undefined)[],
  censorTypes: readonly ('right' | 'left' | 'interval' | 'event')[] | null = null,
): CensoringSummary {
  const summary: CensoringSummary = {
    count: statuses.length,
    events: 0,
    rightCensored: 0,
    leftCensored: 0,
    intervalCensored: 0,
    unknown: 0,
  }
  statuses.forEach((status, index) => {
    const type = censorTypes?.[index]
    if (type === 'event') summary.events += 1
    else if (type === 'right') summary.rightCensored += 1
    else if (type === 'left') summary.leftCensored += 1
    else if (type === 'interval') summary.intervalCensored += 1
    else if (status === 1 || status === 'event') summary.events += 1
    else if (status === 0 || status === 'right') summary.rightCensored += 1
    else if (type === 'left' || status === 'left') summary.leftCensored += 1
    else if (type === 'interval' || status === 'interval') summary.intervalCensored += 1
    else summary.unknown += 1
  })
  return summary
}

export interface MultiGroupLogRankResult {
  groupCount: number
  groups: string[]
  statistic: number
  degreesOfFreedom: number
  pValue: number
}

export function multiGroupLogRank(
  times: readonly (number | null | undefined)[],
  statuses: readonly (number | null | undefined)[],
  groups: readonly (string | null | undefined)[],
): MultiGroupLogRankResult {
  if (times.length !== statuses.length || times.length !== groups.length) {
    throw new Error('Time, status, and group columns must have equal length.')
  }
  const rows: { time: number; status: number; group: string }[] = []
  for (let index = 0; index < times.length; index += 1) {
    const time = times[index]
    const status = statuses[index]
    const group = groups[index]?.trim()
    if (time == null || status == null || !group) continue
    if (!Number.isFinite(time) || time < 0)
      throw new Error(`Invalid survival time on row ${index + 1}.`)
    if (status !== 0 && status !== 1) throw new Error(`Invalid event status on row ${index + 1}.`)
    rows.push({ time, status, group })
  }
  const labels = [...new Set(rows.map((row) => row.group))].sort((left, right) =>
    left.localeCompare(right, 'sv'),
  )
  if (labels.length < 2) throw new Error('Multi-group log-rank requires at least two groups.')
  const eventTimes = [
    ...new Set(rows.filter((row) => row.status === 1).map((row) => row.time)),
  ].sort((left, right) => left - right)
  if (eventTimes.length === 0) throw new Error('Multi-group log-rank requires at least one event.')

  const observed = labels.map(() => 0)
  const expected = labels.map(() => 0)
  const variances = labels.map(() => labels.map(() => 0))
  eventTimes.forEach((eventTime) => {
    const tiedEvents = rows.filter((row) => row.time === eventTime && row.status === 1)
    const atRisk = rows.filter((row) => row.time >= eventTime)
    if (tiedEvents.length === 0 || atRisk.length === 0) return
    const eventCount = tiedEvents.length
    const riskCount = atRisk.length
    labels.forEach((label, index) => {
      const groupRisk = atRisk.filter((row) => row.group === label).length
      const groupEvents = tiedEvents.filter((row) => row.group === label).length
      observed[index] += groupEvents
      expected[index] += (groupRisk / riskCount) * eventCount
    })
    labels.forEach((leftIndexLabel, left) => {
      const leftRisk = atRisk.filter((row) => row.group === leftIndexLabel).length
      labels.forEach((rightIndexLabel, right) => {
        const rightRisk = atRisk.filter((row) => row.group === rightIndexLabel).length
        const covariance =
          riskCount === 1
            ? 0
            : (eventCount *
                (riskCount - eventCount) *
                leftRisk *
                (right === left ? riskCount - rightRisk : -rightRisk)) /
              (riskCount * riskCount * (riskCount - 1))
        variances[left][right] += covariance
      })
    })
  })

  const groupCount = labels.length
  const differences = observed
    .map((value, index) => value - expected[index])
    .slice(0, groupCount - 1)
  const covariance = variances
    .slice(0, groupCount - 1)
    .map((row) => row.slice(0, groupCount - 1).map((value) => value))
  const covarianceMatrix = new Matrix(covariance)
  const decomposition = new LuDecomposition(covarianceMatrix)
  let statistic = 0
  if (!decomposition.isSingular()) {
    const inverse = decomposition.solve(Matrix.eye(covarianceMatrix.rows))
    for (let left = 0; left < differences.length; left += 1) {
      for (let right = 0; right < differences.length; right += 1) {
        statistic += differences[left] * inverse.get(left, right) * differences[right]
      }
    }
  }
  const degreesOfFreedom = groupCount - 1
  return {
    groupCount,
    groups: labels,
    statistic,
    degreesOfFreedom,
    pValue: 1 - jStat.chisquare.cdf(statistic, degreesOfFreedom),
  }
}

export interface AcceleratedLifeResult {
  count: number
  droppedCount: number
  predictorNames: string[]
  intercept: number
  coefficients: number[]
  residualStandardDeviation: number
  rSquared: number
  medianAccelerationFactor: number[]
}

export function acceleratedLognormalLife(
  times: readonly (number | null | undefined)[],
  statuses: readonly (number | null | undefined)[],
  predictors: readonly { name: string; values: readonly (number | null | undefined)[] }[],
): AcceleratedLifeResult {
  if (predictors.some((predictor) => predictor.values.length !== times.length)) {
    throw new Error('Predictors and survival times must have equal length.')
  }
  const rows: { logTime: number; predictors: number[] }[] = []
  for (let index = 0; index < times.length; index += 1) {
    const time = times[index]
    const status = statuses[index]
    const values = predictors.map((predictor) => predictor.values[index])
    if (time == null || status == null || values.some((value) => value == null)) continue
    if (!Number.isFinite(time) || time <= 0)
      throw new Error(`Row ${index + 1} requires positive survival time.`)
    if (status !== 0 && status !== 1) throw new Error(`Invalid event status on row ${index + 1}.`)
    if (values.some((value) => !Number.isFinite(value)))
      throw new Error(`Non-finite predictor on row ${index + 1}.`)
    if (status === 1) rows.push({ logTime: Math.log(time), predictors: values as number[] })
  }
  if (rows.length < predictors.length + 2) {
    throw new Error('Accelerated-life lognormal model requires enough event observations.')
  }
  const design = rows.map((row) => [1, ...row.predictors])
  const response = new Matrix(rows.map((row) => [row.logTime]))
  const qr = new QrDecomposition(new Matrix(design))
  if (!qr.isFullRank()) throw new Error('Accelerated-life design matrix is rank deficient.')
  const coefficients = qr.solve(response)
  const estimates = Array.from({ length: coefficients.rows }, (_, index) =>
    coefficients.get(index, 0),
  )
  const fitted = rows.map((row) =>
    design[rows.indexOf(row)].reduce((sum, value, index) => sum + value * estimates[index], 0),
  )
  const residuals = rows.map((row, index) => row.logTime - fitted[index])
  const residualSumSquares = residuals.reduce((sum, value) => sum + value ** 2, 0)
  const residualDegreesOfFreedom = rows.length - estimates.length
  if (residualDegreesOfFreedom <= 0)
    throw new Error('Accelerated-life model lacks residual degrees of freedom.')
  const residualVariance = residualSumSquares / residualDegreesOfFreedom
  const responseMean = rows.reduce((sum, row) => sum + row.logTime, 0) / rows.length
  const total = rows.reduce((sum, row) => sum + (row.logTime - responseMean) ** 2, 0)
  const rSquared = total === 0 ? 1 : 1 - residualSumSquares / total
  return {
    count: rows.length,
    droppedCount: times.length - rows.length,
    predictorNames: predictors.map((predictor) => predictor.name),
    intercept: estimates[0],
    coefficients: estimates.slice(1),
    residualStandardDeviation: Math.sqrt(residualVariance),
    rSquared,
    medianAccelerationFactor: estimates.slice(1).map((value) => Math.exp(value)),
  }
}
