export type TaguchiQualityType = 'larger-is-better' | 'smaller-is-better' | 'nominal-is-best'

export interface TaguchiSnResult {
  qualityType: TaguchiQualityType
  mean: number
  standardDeviation: number
  snRatio: number
}

export function taguchiSignalToNoise(
  observations: readonly (number | null | undefined)[],
  qualityType: TaguchiQualityType,
  nominalTarget: number | null = null,
): TaguchiSnResult {
  const values = observations.filter(
    (value): value is number => value !== null && value !== undefined,
  )
  if (values.length < 2) throw new Error('Taguchi S/N requires at least two observations.')
  if (values.some((value) => !Number.isFinite(value))) {
    throw new Error('Taguchi observations must be finite.')
  }
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1)
  const standardDeviation = Math.sqrt(variance)
  let snRatio: number
  if (qualityType === 'smaller-is-better') {
    if (values.some((value) => value === 0))
      throw new Error('Smaller-is-better S/N requires nonzero observations.')
    snRatio = -10 * Math.log10(values.reduce((sum, value) => sum + value ** 2, 0) / values.length)
  } else if (qualityType === 'larger-is-better') {
    if (values.some((value) => value === 0))
      throw new Error('Larger-is-better S/N requires nonzero observations.')
    snRatio =
      -10 * Math.log10(values.reduce((sum, value) => sum + 1 / value ** 2, 0) / values.length)
  } else {
    if (nominalTarget === null || !Number.isFinite(nominalTarget)) {
      throw new Error('Nominal-is-best S/N requires a finite target.')
    }
    if (standardDeviation === 0)
      throw new Error('Nominal-is-best S/N requires varying observations.')
    snRatio = 10 * Math.log10(mean ** 2 / variance)
  }
  return { qualityType, mean, standardDeviation, snRatio }
}

export interface DesirabilityResponse {
  value: number
  target: number
  lower: number
  upper: number
  direction: 'maximize' | 'minimize' | 'target'
}

export function multiResponseDesirability(responses: readonly DesirabilityResponse[]): number {
  if (responses.length === 0)
    throw new Error('Multi-response desirability requires at least one response.')
  const individual = responses.map((response) => {
    if (![response.value, response.target, response.lower, response.upper].every(Number.isFinite)) {
      throw new Error('Desirability values must be finite.')
    }
    if (response.lower > response.upper)
      throw new Error('Desirability lower bound must not exceed upper bound.')
    if (response.direction === 'maximize') {
      return response.value <= response.lower
        ? 0
        : response.value >= response.upper
          ? 1
          : (response.value - response.lower) / (response.upper - response.lower)
    }
    if (response.direction === 'minimize') {
      return response.value >= response.upper
        ? 0
        : response.value <= response.lower
          ? 1
          : (response.upper - response.value) / (response.upper - response.lower)
    }
    const targetDistance = Math.max(
      Math.abs(response.target - response.lower),
      Math.abs(response.upper - response.target),
    )
    if (targetDistance === 0)
      throw new Error('Target desirability requires a nonzero target range.')
    const distance = Math.abs(response.value - response.target)
    return Math.max(0, 1 - distance / targetDistance)
  })
  return individual.reduce((product, value) => product * value, 1) ** (1 / individual.length)
}
