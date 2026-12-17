import { chiSquareSurvival } from './chiSquareDistribution'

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
