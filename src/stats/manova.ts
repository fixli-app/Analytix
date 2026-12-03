import jStat from 'jstat'
import { EigenvalueDecomposition, LuDecomposition, Matrix } from 'ml-matrix'

export interface ManovaResult {
  count: number
  responseCount: number
  groupCount: number
  wilksLambda: number
  approximateF: number
  numeratorDegreesOfFreedom: number
  denominatorDegreesOfFreedom: number
  pValue: number
  eigenvalues: number[]
  converged: boolean
}

export function manova(
  responses: readonly (readonly (number | null | undefined)[])[],
  groupLabels: readonly (string | null | undefined)[],
): ManovaResult {
  if (responses.length < 2) throw new Error('MANOVA requires at least two response variables.')
  if (groupLabels.length !== responses[0].length) {
    throw new Error('Group and response columns must have the same number of rows.')
  }
  const responseCount = responses.length
  const rows: { group: string; values: number[] }[] = []
  for (let rowIndex = 0; rowIndex < groupLabels.length; rowIndex += 1) {
    const group = groupLabels[rowIndex]?.trim()
    if (!group) continue
    const values = responses.map((column) => column[rowIndex])
    if (values.some((value) => value == null || !Number.isFinite(value))) continue
    rows.push({ group, values: values as number[] })
  }
  const groups = [...new Set(rows.map((row) => row.group))].sort((left, right) =>
    left.localeCompare(right, 'sv'),
  )
  if (groups.length < 2) throw new Error('MANOVA requires at least two groups.')

  const grandMeans = Array.from(
    { length: responseCount },
    (_, responseIndex) =>
      rows.reduce((sum, row) => sum + row.values[responseIndex], 0) / rows.length,
  )
  const within = Matrix.zeros(responseCount, responseCount)
  const between = Matrix.zeros(responseCount, responseCount)

  groups.forEach((group) => {
    const groupRows = rows.filter((row) => row.group === group)
    const groupMeans = Array.from(
      { length: responseCount },
      (_, responseIndex) =>
        groupRows.reduce((sum, row) => sum + row.values[responseIndex], 0) / groupRows.length,
    )
    groupRows.forEach((row) => {
      for (let left = 0; left < responseCount; left += 1) {
        for (let right = 0; right < responseCount; right += 1) {
          within.set(
            left,
            right,
            within.get(left, right) +
              (row.values[left] - groupMeans[left]) * (row.values[right] - groupMeans[right]),
          )
        }
      }
    })
    for (let left = 0; left < responseCount; left += 1) {
      for (let right = 0; right < responseCount; right += 1) {
        between.set(
          left,
          right,
          between.get(left, right) +
            groupRows.length *
              (groupMeans[left] - grandMeans[left]) *
              (groupMeans[right] - grandMeans[right]),
        )
      }
    }
  })

  const withinDecomposition = new LuDecomposition(within)
  if (withinDecomposition.isSingular())
    throw new Error('MANOVA within-group covariance is singular or zero.')
  const withinInverse = withinDecomposition.solve(Matrix.eye(responseCount))
  const canonical = withinInverse.mmul(between)
  const eigenvalues = new EigenvalueDecomposition(canonical).realEigenvalues
    .map((value) => Math.max(0, value))
    .sort((left, right) => right - left)
  const wilksLambda = eigenvalues.reduce((product, eigenvalue) => product / (1 + eigenvalue), 1)
  const numeratorDegreesOfFreedom = responseCount * (groups.length - 1)
  const denominatorDegreesOfFreedom = Math.max(1, rows.length - groups.length - responseCount + 1)
  const ratio = eigenvalues.length === 0 ? 0 : eigenvalues[0]
  const approximateF = Math.max(
    0,
    ratio * (denominatorDegreesOfFreedom / numeratorDegreesOfFreedom),
  )
  const pValue = Math.max(
    0,
    1 - jStat.centralF.cdf(approximateF, numeratorDegreesOfFreedom, denominatorDegreesOfFreedom),
  )

  return {
    count: rows.length,
    responseCount,
    groupCount: groups.length,
    wilksLambda,
    approximateF,
    numeratorDegreesOfFreedom,
    denominatorDegreesOfFreedom,
    pValue,
    eigenvalues,
    converged: eigenvalues.every((value) => Number.isFinite(value)),
  }
}
