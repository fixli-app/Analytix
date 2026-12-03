import { Matrix, QrDecomposition } from 'ml-matrix'

export interface ResponseSurfaceInput {
  x1: readonly (number | null | undefined)[]
  x2: readonly (number | null | undefined)[]
  response: readonly (number | null | undefined)[]
}

export interface ResponseSurfaceResult {
  count: number
  coefficients: {
    intercept: number
    x1: number
    x2: number
    x1x2: number
    x1Squared: number
    x2Squared: number
  }
  fittedValues: number[]
  residualSumSquares: number
  rootMeanSquareError: number
  rSquared: number
  stationaryPoint: { x1: number; x2: number } | null
}

export function fitSecondOrderResponseSurface(input: ResponseSurfaceInput): ResponseSurfaceResult {
  if (input.x1.length !== input.x2.length || input.x1.length !== input.response.length) {
    throw new Error('Response-surface factors and response must contain the same number of rows.')
  }
  const rows: { x1: number; x2: number; y: number }[] = []
  input.x1.forEach((x1, index) => {
    const x2 = input.x2[index]
    const y = input.response[index]
    if (x1 == null || x2 == null || y == null) return
    if (!Number.isFinite(x1) || !Number.isFinite(x2) || !Number.isFinite(y)) {
      throw new Error('Response-surface values must be finite.')
    }
    rows.push({ x1, x2, y })
  })
  if (rows.length < 6)
    throw new Error('Response-surface fitting requires at least six complete observations.')

  const design = new Matrix(rows.length, 6)
  const response = new Matrix(rows.length, 1)
  rows.forEach((row, index) => {
    design.set(index, 0, 1)
    design.set(index, 1, row.x1)
    design.set(index, 2, row.x2)
    design.set(index, 3, row.x1 * row.x2)
    design.set(index, 4, row.x1 ** 2)
    design.set(index, 5, row.x2 ** 2)
    response.set(index, 0, row.y)
  })
  const qr = new QrDecomposition(design)
  if (!qr.isFullRank()) throw new Error('Response-surface design matrix is rank deficient.')
  const parameters = qr.solve(response)
  const coefficients = {
    intercept: parameters.get(0, 0),
    x1: parameters.get(1, 0),
    x2: parameters.get(2, 0),
    x1x2: parameters.get(3, 0),
    x1Squared: parameters.get(4, 0),
    x2Squared: parameters.get(5, 0),
  }
  const fittedValues = rows.map(
    (row) =>
      coefficients.intercept +
      coefficients.x1 * row.x1 +
      coefficients.x2 * row.x2 +
      coefficients.x1x2 * row.x1 * row.x2 +
      coefficients.x1Squared * row.x1 ** 2 +
      coefficients.x2Squared * row.x2 ** 2,
  )
  const mean = rows.reduce((sum, row) => sum + row.y, 0) / rows.length
  const residualSumSquares = rows.reduce(
    (sum, row, index) => sum + (row.y - fittedValues[index]) ** 2,
    0,
  )
  const totalSumSquares = rows.reduce((sum, row) => sum + (row.y - mean) ** 2, 0)
  const rSquared = totalSumSquares === 0 ? 1 : 1 - residualSumSquares / totalSumSquares

  let stationaryPoint: { x1: number; x2: number } | null = null
  const determinant = 4 * coefficients.x1Squared * coefficients.x2Squared - coefficients.x1x2 ** 2
  if (Math.abs(determinant) > 1e-12) {
    const x1 =
      (coefficients.x1 * coefficients.x1x2 - 2 * coefficients.x2Squared * coefficients.x1) /
      determinant
    const x2 =
      (coefficients.x2 * coefficients.x1x2 - 2 * coefficients.x1Squared * coefficients.x2) /
      determinant
    stationaryPoint = { x1, x2 }
  }

  return {
    count: rows.length,
    coefficients,
    fittedValues,
    residualSumSquares,
    rootMeanSquareError: Math.sqrt(residualSumSquares / rows.length),
    rSquared,
    stationaryPoint,
  }
}
