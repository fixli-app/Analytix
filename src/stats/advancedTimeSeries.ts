import { Matrix, QrDecomposition } from 'ml-matrix'

export interface SeasonalDecompositionPoint {
  observation: number
  observed: number
  trend: number | null
  seasonal: number | null
  residual: number | null
}

export interface SeasonalDecompositionResult {
  seasonLength: number
  trendMethod: 'centered-moving-average'
  points: SeasonalDecompositionPoint[]
}

export function seasonalDecomposition(
  values: readonly (number | null | undefined)[],
  seasonLength: number,
): SeasonalDecompositionResult {
  if (!Number.isInteger(seasonLength) || seasonLength < 2) {
    throw new Error('Season length must be an integer greater than or equal to 2.')
  }
  const complete = values.map((value, index) => ({ index: index + 1, value }))
  if (complete.some((point) => point.value == null || !Number.isFinite(point.value))) {
    throw new Error(
      'Seasonal decomposition requires an uninterrupted series without missing observations.',
    )
  }

  const observations = complete.map((point) => point.value as number)
  const trend = observations.map((_, index) => {
    const first = index - Math.floor(seasonLength / 2)
    const last = first + seasonLength
    if (first < 0 || last > observations.length) return null
    let sum = 0
    for (let position = first; position < last; position += 1) sum += observations[position]
    return sum / seasonLength
  })
  const seasonal = Array.from({ length: seasonLength }, () => 0)
  const seasonalCounts = Array.from({ length: seasonLength }, () => 0)
  trend.forEach((trendValue, index) => {
    if (trendValue === null) return
    const seasonIndex = index % seasonLength
    seasonal[seasonIndex] += observations[index] - trendValue
    seasonalCounts[seasonIndex] += 1
  })
  for (let index = 0; index < seasonLength; index += 1) {
    seasonal[index] = seasonalCounts[index] === 0 ? 0 : seasonal[index] / seasonalCounts[index]
  }
  const seasonalOffset = seasonal.reduce((sum, value) => sum + value, 0) / seasonLength
  const normalizedSeasonal = seasonal.map((value) => value - seasonalOffset)

  const points = observations.map((value, index) => {
    const trendValue = trend[index]
    const seasonalValue = trendValue === null ? null : normalizedSeasonal[index % seasonLength]
    return {
      observation: index + 1,
      observed: value,
      trend: trendValue,
      seasonal: seasonalValue,
      residual:
        trendValue === null || seasonalValue === null ? null : value - trendValue - seasonalValue,
    }
  })
  return { seasonLength, trendMethod: 'centered-moving-average', points }
}

export interface CrossCorrelationPoint {
  lag: number
  correlation: number
}

export function crossCorrelation(
  left: readonly (number | null | undefined)[],
  right: readonly (number | null | undefined)[],
  maxLag: number,
): CrossCorrelationPoint[] {
  if (left.length !== right.length)
    throw new Error('Cross-correlation columns must have equal length.')
  if (!Number.isInteger(maxLag) || maxLag < 0 || maxLag >= left.length) {
    throw new Error(
      'Maximum cross-correlation lag must be a non-negative integer below series length.',
    )
  }
  if (left.length < 3) throw new Error('Cross-correlation requires at least three observations.')
  const leftComplete = left.every((value) => value != null && Number.isFinite(value))
  const rightComplete = right.every((value) => value != null && Number.isFinite(value))
  if (!leftComplete || !rightComplete) {
    throw new Error('Cross-correlation requires uninterrupted series without missing observations.')
  }

  const leftValues = left as number[]
  const rightValues = right as number[]
  const leftMean = leftValues.reduce((sum, value) => sum + value, 0) / leftValues.length
  const rightMean = rightValues.reduce((sum, value) => sum + value, 0) / rightValues.length
  const leftCentered = leftValues.map((value) => value - leftMean)
  const rightCentered = rightValues.map((value) => value - rightMean)
  const leftVariance = leftCentered.reduce((sum, value) => sum + value ** 2, 0)
  const rightVariance = rightCentered.reduce((sum, value) => sum + value ** 2, 0)
  if (leftVariance === 0 || rightVariance === 0) {
    throw new Error('Cross-correlation requires varying observations in both series.')
  }

  return Array.from({ length: maxLag * 2 + 1 }, (_, index) => {
    const lag = index - maxLag
    let covariance = 0
    let overlap = 0
    for (let position = 0; position < leftValues.length; position += 1) {
      const rightPosition = position + lag
      if (rightPosition < 0 || rightPosition >= rightValues.length) continue
      covariance += leftCentered[position] * rightCentered[rightPosition]
      overlap += 1
    }
    return {
      lag,
      correlation: overlap === 0 ? 0 : covariance / Math.sqrt(leftVariance * rightVariance),
    }
  })
}

export interface GeneralArimaForecast {
  observation: number
  value: number
  lower: number
  upper: number
}

export function generalizedArimaForecast(
  values: readonly (number | null | undefined)[],
  p: number,
  d: number,
  q: number,
  horizon: number,
): GeneralArimaForecast[] {
  if (!Number.isInteger(p) || p < 0 || p > 5)
    throw new Error('ARIMA p must be an integer from 0 to 5.')
  if (!Number.isInteger(d) || d < 0 || d > 2)
    throw new Error('ARIMA d must be an integer from 0 to 2.')
  if (!Number.isInteger(q) || q < 0 || q > 5)
    throw new Error('ARIMA q must be an integer from 0 to 5.')
  if (!Number.isInteger(horizon) || horizon < 1 || horizon > 100) {
    throw new Error('Forecast horizon must be an integer from 1 to 100.')
  }
  if (p === 0 && q === 0) throw new Error('Generalized ARIMA requires at least one AR or MA term.')
  if (values.some((value) => value == null || !Number.isFinite(value))) {
    throw new Error('ARIMA requires an uninterrupted series without missing observations.')
  }

  let differenced = (values as number[]).slice()
  for (let pass = 0; pass < d; pass += 1) {
    differenced = differenced.slice(1).map((value, index) => value - differenced[index])
  }
  if (differenced.length <= p + q + 2) {
    throw new Error('ARIMA series is too short for the selected p, d, and q terms.')
  }

  const effectiveP = Math.max(p, 1)
  const design = new Matrix(differenced.length - effectiveP, effectiveP)
  const response = new Matrix(differenced.length - effectiveP, 1)
  for (let row = effectiveP; row < differenced.length; row += 1) {
    for (let lag = 1; lag <= effectiveP; lag += 1) {
      design.set(row - effectiveP, lag - 1, differenced[row - lag])
    }
    response.set(row - effectiveP, 0, differenced[row])
  }
  const qr = new QrDecomposition(design)
  if (!qr.isFullRank()) throw new Error('ARIMA design matrix is rank deficient.')
  const coefficients = qr.solve(response)
  const residuals: number[] = []
  for (let index = effectiveP; index < differenced.length; index += 1) {
    let fitted = 0
    for (let lag = 1; lag <= effectiveP; lag += 1) {
      if (lag <= p) fitted += coefficients.get(lag - 1, 0) * differenced[index - lag]
    }
    residuals.push(differenced[index] - fitted)
  }
  const residualMeanSquare =
    residuals.reduce((sum, value) => sum + value ** 2, 0) / Math.max(1, residuals.length)
  const rmse =
    residualMeanSquare > 1e-12
      ? Math.sqrt(residualMeanSquare)
      : Math.max(1e-6, Math.max(...differenced.map((value) => Math.abs(value))) * 0.01)

  let last = differenced[differenced.length - 1]
  const history = differenced.slice()
  const original = values as number[]
  let currentOriginal = original[original.length - 1]
  const forecasts: GeneralArimaForecast[] = []
  for (let step = 1; step <= horizon; step += 1) {
    let nextDifferenced = 0
    for (let lag = 1; lag <= p; lag += 1) {
      const coefficient = lag <= effectiveP ? coefficients.get(lag - 1, 0) : 0
      nextDifferenced += coefficient * (history[history.length - lag] ?? last)
    }
    history.push(nextDifferenced)
    let next = currentOriginal
    if (d === 0) next = nextDifferenced
    else if (d === 1) next = currentOriginal + nextDifferenced
    else next = currentOriginal + nextDifferenced
    const margin = 1.96 * rmse * Math.sqrt(step)
    forecasts.push({
      observation: original.length + step,
      value: next,
      lower: next - margin,
      upper: next + margin,
    })
    currentOriginal = next
    last = nextDifferenced
  }
  return forecasts
}
