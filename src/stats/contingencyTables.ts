export interface ContingencyCell {
  row: string
  column: string
  observed: number
  expected: number
  rowPercent: number
  columnPercent: number
  standardizedResidual: number
}

export interface ContingencyTableResult {
  rowLabels: string[]
  columnLabels: string[]
  rowTotals: number[]
  columnTotals: number[]
  grandTotal: number
  cells: ContingencyCell[]
  statistic: number
  degreesOfFreedom: number
  pValue: number
}

function logGamma(value: number): number {
  if (value < 0.5)
    return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * value)) - logGamma(1 - value)
  const z = value - 1
  let x = 0.9999999999998099
  const coefficients = [
    676.520368121885, -1259.1392167224, 771.32342877765, -176.61502916214, 12.507343278687,
    -0.13857109526572, 9.98436957801957e-6, 1.5056327351493e-7,
  ]
  coefficients.forEach((coefficient, index) => {
    x += coefficient / (z + index + 1)
  })
  const t = z + 7.5
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x)
}

function chiSquareSurvival(statistic: number, degreesOfFreedom: number): number {
  if (statistic <= 0) return 1
  if (degreesOfFreedom === 1) return 0.5
  return chiSquareCdfComplement(statistic / 2, degreesOfFreedom / 2)
}

function chiSquareCdfComplement(value: number, shape: number): number {
  if (value <= 0) return 1
  if (value < shape + 1) {
    let sum = 1 / shape
    let term = 1 / shape
    for (let index = 1; index < 200; index += 1) {
      term *= value / (shape + index)
      sum += term
      if (Math.abs(term) < Math.abs(sum) * 1e-12) break
    }
    const lower = sum * Math.exp(-value + shape * Math.log(value) - logGamma(shape))
    return 1 - lower
  }
  let b = value + 1 - shape
  let c = 1e300
  let d = 1 / b
  let h = d
  for (let index = 1; index <= 200; index += 1) {
    const an = -index * (index - shape)
    b += 2
    d = an * d + b
    if (Math.abs(d) < 1e-300) d = 1e-300
    c = b + an / c
    if (Math.abs(c) < 1e-300) c = 1e-300
    d = 1 / d
    h *= d * c
    if (Math.abs(d * c - 1) < 1e-12) break
  }
  return Math.max(0, Math.min(1, Math.exp(-value + shape * Math.log(value) - logGamma(shape)) * h))
}

export function contingencyTable(
  rowValues: readonly (string | null | undefined)[],
  columnValues: readonly (string | null | undefined)[],
): ContingencyTableResult {
  if (rowValues.length !== columnValues.length)
    throw new Error('Row and column values must have equal length.')
  const pairLabels = rowValues
    .map((row, index) => ({ row: row?.trim(), column: columnValues[index]?.trim() }))
    .filter((pair) => pair.row && pair.column)
  if (pairLabels.length < 4)
    throw new Error('Contingency table requires at least four complete observations.')
  const rowLabels = [...new Set(pairLabels.map((pair) => pair.row as string))].sort((left, right) =>
    left.localeCompare(right, 'sv'),
  )
  const columnLabels = [...new Set(pairLabels.map((pair) => pair.column as string))].sort(
    (left, right) => left.localeCompare(right, 'sv'),
  )
  if (rowLabels.length < 2 || columnLabels.length < 2)
    throw new Error('Contingency table requires at least two levels in both variables.')
  const rowTotals = rowLabels.map((row) => pairLabels.filter((pair) => pair.row === row).length)
  const columnTotals = columnLabels.map(
    (column) => pairLabels.filter((pair) => pair.column === column).length,
  )
  const grandTotal = pairLabels.length
  let statistic = 0
  const cells: ContingencyCell[] = []
  rowLabels.forEach((row, rowIndex) => {
    columnLabels.forEach((column, columnIndex) => {
      const observed = pairLabels.filter(
        (pair) => pair.row === row && pair.column === column,
      ).length
      const expected = (rowTotals[rowIndex] * columnTotals[columnIndex]) / grandTotal
      statistic += (observed - expected) ** 2 / expected
      cells.push({
        row,
        column,
        observed,
        expected,
        rowPercent: observed / rowTotals[rowIndex],
        columnPercent: observed / columnTotals[columnIndex],
        standardizedResidual: (observed - expected) / Math.sqrt(expected),
      })
    })
  })
  const degreesOfFreedom = (rowLabels.length - 1) * (columnLabels.length - 1)
  return {
    rowLabels,
    columnLabels,
    rowTotals,
    columnTotals,
    grandTotal,
    cells,
    statistic,
    degreesOfFreedom,
    pValue: chiSquareSurvival(statistic, degreesOfFreedom),
  }
}
