export interface BinomialCapabilityResult {
  model: 'binomial'
  units: number
  opportunitiesPerUnit: number
  defectCount: number
  defectRate: number
  defectiveUnits: number
  ppm: number
  yieldPercent: number
  upperSpecLimit: number
  lowerSpecLimit: number
  zBench: number
}

export interface PoissonCapabilityResult {
  model: 'poisson'
  units: number
  opportunities: number
  defectCount: number
  dpu: number
  ppm: number
  yieldPercent: number
  zBench: number
}

function inverseNormalSurvival(probability: number): number {
  if (probability <= 0) return 8
  if (probability >= 1) return 0
  let low = -8
  let high = 8
  for (let index = 0; index < 100; index += 1) {
    const z = (low + high) / 2
    const erf = approximateErf(z / Math.sqrt(2))
    const cdf = 0.5 * (1 + erf)
    if (1 - cdf > probability) low = z
    else high = z
  }
  return (low + high) / 2
}

function approximateErf(value: number): number {
  const sign = value < 0 ? -1 : 1
  const x = Math.abs(value)
  const t = 1 / (1 + 0.3275911 * x)
  const coefficients = [0.254829592, -0.284496736, 1.421413741, -1.453152027, 1.061405429]
  const polynomial =
    coefficients[0] +
    t * (coefficients[1] + t * (coefficients[2] + t * (coefficients[3] + t * coefficients[4])))
  return sign * (1 - polynomial * t * Math.exp(-x * x))
}

export function binomialProcessCapability(
  defectiveUnits: readonly (number | null | undefined)[],
  opportunitiesPerUnit: number,
  upperSpecLimit = opportunitiesPerUnit,
): BinomialCapabilityResult {
  if (!Number.isInteger(opportunitiesPerUnit) || opportunitiesPerUnit < 1) {
    throw new Error('Binomial capability requires positive integer opportunities per unit.')
  }
  const observations = defectiveUnits.filter(
    (value): value is number => value !== null && value !== undefined,
  )
  if (observations.length === 0)
    throw new Error('Binomial capability requires at least one observation.')
  if (
    observations.some(
      (value) => !Number.isInteger(value) || value < 0 || value > opportunitiesPerUnit,
    )
  ) {
    throw new Error('Defect counts must be integers between zero and opportunities per unit.')
  }
  if (!Number.isFinite(upperSpecLimit) || upperSpecLimit < 0) {
    throw new Error('Upper specification limit must be finite and non-negative.')
  }
  const defectCount = observations.reduce((sum, value) => sum + value, 0)
  const opportunities = observations.length * opportunitiesPerUnit
  const defectRate = defectCount / opportunities
  const unitsWithDefects = observations.filter((value) => value > 0).length
  const defectiveUnitsRate = unitsWithDefects / observations.length
  const ppm = defectRate * 1_000_000
  const yieldPercent = 1 - defectiveUnitsRate
  return {
    model: 'binomial',
    units: observations.length,
    opportunitiesPerUnit,
    defectCount,
    defectRate,
    defectiveUnits: unitsWithDefects,
    ppm,
    yieldPercent,
    upperSpecLimit,
    lowerSpecLimit: 0,
    zBench: inverseNormalSurvival(Math.max(defectRate, Number.EPSILON)),
  }
}

export function poissonProcessCapability(
  defectCounts: readonly (number | null | undefined)[],
  opportunities: readonly (number | null | undefined)[] | null = null,
): PoissonCapabilityResult {
  const counts = defectCounts.filter(
    (value): value is number => value !== null && value !== undefined,
  )
  if (counts.length === 0) throw new Error('Poisson capability requires at least one observation.')
  if (counts.some((value) => !Number.isInteger(value) || value < 0)) {
    throw new Error('Poisson defect counts must be non-negative integers.')
  }
  let totalOpportunities = counts.length
  if (opportunities) {
    if (opportunities.length !== defectCounts.length) {
      throw new Error('Poisson counts and opportunities must have equal length.')
    }
    totalOpportunities = 0
    for (let index = 0; index < defectCounts.length; index += 1) {
      const count = defectCounts[index]
      const exposure = opportunities[index]
      if (count == null || exposure == null) continue
      if (!Number.isFinite(exposure) || exposure <= 0) {
        throw new Error('Poisson opportunities must be positive finite exposures.')
      }
      totalOpportunities += exposure
    }
  }
  const defectCount = counts.reduce((sum, value) => sum + value, 0)
  const dpu = defectCount / totalOpportunities
  const ppm = dpu * 1_000_000
  const yieldPercent = Math.exp(-dpu)
  return {
    model: 'poisson',
    units: counts.length,
    opportunities: totalOpportunities,
    defectCount,
    dpu,
    ppm,
    yieldPercent,
    zBench: inverseNormalSurvival(Math.max(Number.EPSILON, 1 - yieldPercent)),
  }
}
