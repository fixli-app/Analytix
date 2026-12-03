import jStat from 'jstat'

export interface NestedAnovaResult {
  count: number
  outerLevelCount: number
  nestedLevelCount: number
  grandMean: number
  outerSumSquares: number
  nestedSumSquares: number
  errorSumSquares: number
  outerDegreesOfFreedom: number
  nestedDegreesOfFreedom: number
  errorDegreesOfFreedom: number
  outerFStatistic: number
  outerPValue: number
  nestedFStatistic: number
  nestedPValue: number
}

export function nestedAnova(
  response: readonly (number | null | undefined)[],
  outerLabels: readonly (string | null | undefined)[],
  nestedLabels: readonly (string | null | undefined)[],
): NestedAnovaResult {
  if (response.length !== outerLabels.length || response.length !== nestedLabels.length) {
    throw new Error(
      'Response, outer factor, and nested factor columns must have the same number of rows.',
    )
  }
  const rows: { response: number; outer: string; nested: string }[] = []
  response.forEach((value, index) => {
    const outer = outerLabels[index]?.trim()
    const nested = nestedLabels[index]?.trim()
    if (value == null || !outer || !nested) return
    if (!Number.isFinite(value)) throw new Error(`Response on row ${index + 1} is not finite.`)
    rows.push({ response: value, outer, nested })
  })
  if (rows.length < 6) throw new Error('Nested ANOVA requires at least six complete observations.')
  const outers = [...new Set(rows.map((row) => row.outer))]
  const nested = [...new Set(rows.map((row) => `${row.outer}:${row.nested}`))]
  if (outers.length < 2 || nested.length < 3) {
    throw new Error('Nested ANOVA requires at least two outer levels and nested levels.')
  }

  const grandMean = rows.reduce((sum, row) => sum + row.response, 0) / rows.length
  const outerMeans = new Map(
    outers.map((outer) => {
      const values = rows.filter((row) => row.outer === outer).map((row) => row.response)
      return [outer, values.reduce((sum, value) => sum + value, 0) / values.length] as const
    }),
  )
  const outerSumSquares = outers.reduce(
    (sum, outer) =>
      sum +
      rows.filter((row) => row.outer === outer).length * (outerMeans.get(outer)! - grandMean) ** 2,
    0,
  )

  const nestedKeys = nested
    .map((key) => {
      const [outer, nestedLabel] = key.split(':')
      const values = rows
        .filter((row) => row.outer === outer && row.nested === nestedLabel)
        .map((row) => row.response)
      return { outer, nestedLabel, values }
    })
    .filter((group) => group.values.length > 0)
  const nestedMeans = nestedKeys.map((group) => {
    const mean = group.values.reduce((sum, value) => sum + value, 0) / group.values.length
    return { ...group, mean }
  })
  const nestedSumSquares = nestedMeans.reduce(
    (sum, group) => sum + group.values.length * (group.mean - outerMeans.get(group.outer)!) ** 2,
    0,
  )

  const errorSumSquares = nestedMeans.reduce(
    (sum, group) =>
      sum + group.values.reduce((total, value) => total + (value - group.mean) ** 2, 0),
    0,
  )
  if (errorSumSquares <= 0)
    throw new Error('Nested ANOVA residual variation must be greater than zero.')

  const outerDegreesOfFreedom = outers.length - 1
  const nestedDegreesOfFreedom = nestedKeys.length - outers.length
  const errorDegreesOfFreedom = rows.length - nestedKeys.length
  if (nestedDegreesOfFreedom <= 0 || errorDegreesOfFreedom <= 0) {
    throw new Error('Nested ANOVA has insufficient degrees of freedom.')
  }
  const outerMeanSquare = outerSumSquares / outerDegreesOfFreedom
  const nestedMeanSquare = nestedSumSquares / nestedDegreesOfFreedom
  const errorMeanSquare = errorSumSquares / errorDegreesOfFreedom
  const outerF = outerMeanSquare / nestedMeanSquare
  const nestedF = nestedMeanSquare / errorMeanSquare
  const outerP = 1 - jStat.centralF.cdf(outerF, outerDegreesOfFreedom, nestedDegreesOfFreedom)
  const nestedP = 1 - jStat.centralF.cdf(nestedF, nestedDegreesOfFreedom, errorDegreesOfFreedom)

  return {
    count: rows.length,
    outerLevelCount: outers.length,
    nestedLevelCount: nestedKeys.length,
    grandMean,
    outerSumSquares,
    nestedSumSquares,
    errorSumSquares,
    outerDegreesOfFreedom,
    nestedDegreesOfFreedom,
    errorDegreesOfFreedom,
    outerFStatistic: outerF,
    outerPValue: Math.max(0, outerP),
    nestedFStatistic: nestedF,
    nestedPValue: Math.max(0, nestedP),
  }
}
