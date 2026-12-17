import jStat from 'jstat'

export interface DefectMetricsInput {
  units: number
  defectiveUnits: number
  defects: number
  opportunitiesPerUnit: number
  sigmaShift: number
}

export interface DefectMetrics {
  units: number
  defectiveUnits: number
  defects: number
  totalOpportunities: number
  dpu: number
  ppm: number
  dpmo: number
  firstPassYield: number
  sigmaLevel: number | null
  sigmaShift: number
}

export function calculateDefectMetrics(input: DefectMetricsInput): DefectMetrics {
  const { units, defectiveUnits, defects, opportunitiesPerUnit, sigmaShift } = input
  if (!Number.isInteger(units) || units <= 0) {
    throw new Error('Number of units must be a positive integer.')
  }
  if (!Number.isInteger(defectiveUnits) || defectiveUnits < 0 || defectiveUnits > units) {
    throw new Error(
      'Number of defective units must be an integer between 0 and the number of units.',
    )
  }
  if (!Number.isInteger(defects) || defects < defectiveUnits) {
    throw new Error(
      'Number of defects must be an integer at least as large as the number of defective units.',
    )
  }
  if (!Number.isInteger(opportunitiesPerUnit) || opportunitiesPerUnit <= 0) {
    throw new Error('Opportunities per unit must be a positive integer.')
  }
  if (!Number.isFinite(sigmaShift) || sigmaShift < 0) {
    throw new Error('Sigma shift must be a finite, non-negative number.')
  }

  const totalOpportunities = units * opportunitiesPerUnit
  const dpu = defects / units
  const ppm = (defectiveUnits / units) * 1_000_000
  const dpmo = (defects / totalOpportunities) * 1_000_000
  const firstPassYield = 1 - defects / totalOpportunities
  const sigmaLevel =
    dpmo === 0
      ? Number.POSITIVE_INFINITY
      : firstPassYield <= 0
        ? null
        : jStat.normal.inv(firstPassYield, 0, 1) + sigmaShift

  return {
    units,
    defectiveUnits,
    defects,
    totalOpportunities,
    dpu,
    ppm,
    dpmo,
    firstPassYield,
    sigmaLevel,
    sigmaShift,
  }
}
