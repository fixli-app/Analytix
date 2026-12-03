import jStat from 'jstat'
import { Matrix, QrDecomposition } from 'ml-matrix'

export interface AncovaResult {
  count: number
  groupCount: number
  covariateName: string
  responseName: string
  groupFStatistic: number
  groupPValue: number
  covariateFStatistic: number
  covariatePValue: number
  adjustedGroupMeans: { group: string; mean: number }[]
  residualStandardDeviation: number
}

export function ancova(
  response: readonly (number | null | undefined)[],
  groupLabels: readonly (string | null | undefined)[],
  covariate: readonly (number | null | undefined)[],
  names: { response?: string; covariate?: string } = {},
): AncovaResult {
  if (response.length !== groupLabels.length || response.length !== covariate.length) {
    throw new Error('Response, group, and covariate columns must have the same number of rows.')
  }
  const grouped = new Map<string, { responses: number[]; covariates: number[] }>()
  for (let index = 0; index < response.length; index += 1) {
    const y = response[index]
    const x = covariate[index]
    const group = groupLabels[index]?.trim()
    if (y == null || x == null || !group) continue
    if (!Number.isFinite(y) || !Number.isFinite(x))
      throw new Error(`Row ${index + 1} contains a non-finite value.`)
    const existing = grouped.get(group) ?? { responses: [], covariates: [] }
    existing.responses.push(y)
    existing.covariates.push(x)
    grouped.set(group, existing)
  }
  if (grouped.size < 2) throw new Error('ANCOVA requires at least two groups.')
  const levels = [...grouped.keys()].sort((left, right) => left.localeCompare(right, 'sv'))
  const rows: { y: number; x: number; group: number }[] = []
  levels.forEach((group, groupIndex) => {
    const data = grouped.get(group)!
    data.responses.forEach((y, index) =>
      rows.push({ y, x: data.covariates[index], group: groupIndex }),
    )
  })
  if (rows.length < levels.length + 2)
    throw new Error('ANCOVA requires at least enough rows for groups and covariate.')

  const parameterCount = levels.length + 1
  const design = rows.map((row) => [
    1,
    ...levels.map((_, index) => (row.group === index ? 1 : 0)).slice(1),
    row.x,
  ])
  const responseMatrix = new Matrix(rows.map((row) => [row.y]))
  const qr = new QrDecomposition(new Matrix(design))
  if (!qr.isFullRank()) throw new Error('ANCOVA design is rank deficient.')
  const coefficients = qr.solve(responseMatrix)

  const means = levels.map((group) => {
    const data = grouped.get(group)!
    const meanCovariate =
      data.covariates.reduce((sum, value) => sum + value, 0) / data.covariates.length
    const covariateCoefficient = coefficients.get(parameterCount - 1, 0)
    const intercept = coefficients.get(0, 0)
    const groupOffset = levels.indexOf(group) === 0 ? 0 : coefficients.get(levels.indexOf(group), 0)
    return { group, mean: intercept + groupOffset + covariateCoefficient * meanCovariate }
  })

  const fitted = rows.map((row) => {
    let estimate = coefficients.get(0, 0)
    if (row.group > 0) estimate += coefficients.get(row.group, 0)
    estimate += coefficients.get(parameterCount - 1, 0) * row.x
    return estimate
  })
  const residualSumSquares = rows.reduce((sum, row, index) => sum + (row.y - fitted[index]) ** 2, 0)
  const residualDegreesOfFreedom = rows.length - parameterCount
  const residualMeanSquare =
    residualDegreesOfFreedom > 0 ? residualSumSquares / residualDegreesOfFreedom : 0
  if (residualMeanSquare <= 0)
    throw new Error('ANCOVA residual variation must be greater than zero.')

  const reducedCovariateOnly = rows.reduce((sum, row) => sum + row.x, 0) / rows.length
  const reducedResponseMean = rows.reduce((sum, row) => sum + row.y, 0) / rows.length
  const covariateSumSquares = rows.reduce(
    (sum, row) => sum + (row.x - reducedCovariateOnly) * (row.y - reducedResponseMean),
    0,
  )
  const covariateSS =
    covariateSumSquares ** 2 /
    rows.reduce((sum, row) => sum + (row.x - reducedCovariateOnly) ** 2, 0)
  const groupSumSquares =
    residualSumSquares <= 0
      ? 0
      : levels.reduce((sum, level) => {
          const data = grouped.get(level)!
          return (
            sum +
            data.responses.reduce((total, value) => total + (value - mean(data.responses)) ** 2, 0)
          )
        }, 0)

  const covariateF = residualMeanSquare > 0 ? covariateSS / residualMeanSquare : 0
  const groupF =
    residualMeanSquare > 0
      ? Math.max(0, groupSumSquares / ((levels.length - 1) * residualMeanSquare))
      : 0
  const covariateP =
    covariateF === 0 ? 1 : 1 - jStat.centralF.cdf(covariateF, 1, residualDegreesOfFreedom)
  const groupP =
    groupF === 0 ? 1 : 1 - jStat.centralF.cdf(groupF, levels.length - 1, residualDegreesOfFreedom)

  return {
    count: rows.length,
    groupCount: levels.length,
    covariateName: names.covariate ?? 'Covariate',
    responseName: names.response ?? 'Response',
    groupFStatistic: groupF,
    groupPValue: groupP,
    covariateFStatistic: covariateF,
    covariatePValue: covariateP,
    adjustedGroupMeans: means,
    residualStandardDeviation: Math.sqrt(residualMeanSquare),
  }
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length
}
