import jStat from 'jstat'

export interface RegressionDiagnosticObservation {
  sourceRow: number
  fitted: number
  residual: number
  standardizedResidual: number
  studentizedResidual: number
  leverage: number
  cooksDistance: number
  dfits: number
}

export interface RegressionDiagnosticGraphPoint {
  x: number
  y: number
}

export interface RegressionDiagnosticsResult {
  residualVsFitted: RegressionDiagnosticGraphPoint[]
  normalProbability: RegressionDiagnosticGraphPoint[]
  residualHistogram: { binStart: number; binEnd: number; count: number }[]
  residualVsOrder: RegressionDiagnosticGraphPoint[]
  maximumCooksDistance: number
  maximumDfits: number
}

export function regressionDiagnostics(
  observations: readonly RegressionDiagnosticObservation[],
): RegressionDiagnosticsResult {
  if (observations.length < 3) {
    throw new Error('Residual diagnostics require at least three observations.')
  }

  const residualVsFitted = observations.map((observation) => ({
    x: observation.fitted,
    y: observation.residual,
  }))
  const residualVsOrder = observations.map((observation) => ({
    x: observation.sourceRow,
    y: observation.residual,
  }))

  const residuals = observations
    .map((observation) => observation.residual)
    .sort((left, right) => left - right)
  const meanResidual = residuals.reduce((sum, value) => sum + value, 0) / residuals.length
  const residualSumSquares = residuals.reduce((sum, value) => sum + (value - meanResidual) ** 2, 0)
  const residualStandardDeviation =
    residualSumSquares === 0 ? 0 : Math.sqrt(residualSumSquares / (residuals.length - 1))
  const normalProbability = residuals.map((residual, index) => {
    const probability = (index + 0.375) / (residuals.length + 0.25)
    return {
      x: residualStandardDeviation === 0 ? 0 : jStat.normal.inv(probability, 0, 1),
      y:
        residualStandardDeviation === 0
          ? residual
          : (residual - meanResidual) / residualStandardDeviation,
    }
  })

  const minimum = residuals[0]
  const maximum = residuals[residuals.length - 1]
  const binCount = Math.max(5, Math.min(12, Math.ceil(Math.sqrt(residuals.length))))
  const width = maximum === minimum ? 1 : (maximum - minimum) / binCount
  const residualHistogram = Array.from({ length: binCount }, (_, index) => {
    const binStart = minimum + index * width
    const binEnd = index === binCount - 1 ? maximum : minimum + (index + 1) * width
    const count = residuals.filter(
      (residual) =>
        residual >= binStart && (index === binCount - 1 ? residual <= binEnd : residual < binEnd),
    ).length
    return { binStart, binEnd, count }
  })

  return {
    residualVsFitted,
    normalProbability,
    residualHistogram,
    residualVsOrder,
    maximumCooksDistance: Math.max(...observations.map((observation) => observation.cooksDistance)),
    maximumDfits: Math.max(...observations.map((observation) => Math.abs(observation.dfits))),
  }
}
