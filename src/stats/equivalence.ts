import jStat from 'jstat'
import { describe } from './descriptive'

export type EquivalenceMode = 'one-sample' | 'two-sample' | 'paired'

export interface EquivalenceResult {
  mode: EquivalenceMode
  difference: number
  lowerEquivalenceBound: number
  upperEquivalenceBound: number
  standardError: number
  degreesOfFreedom: number
  lowerTestStatistic: number
  upperTestStatistic: number
  lowerPValue: number
  upperPValue: number
  pValue: number
  alpha: number
  confidenceInterval: [number, number]
  equivalent: boolean
}

function completeCase(values: readonly (number | null | undefined)[], label: string): number[] {
  const observations = values.filter((value) => value !== null && value !== undefined)
  if (observations.some((value) => !Number.isFinite(value))) {
    throw new Error(`${label} contains non-finite values.`)
  }
  return observations
}

function buildResult(
  mode: EquivalenceMode,
  difference: number,
  lowerBound: number,
  upperBound: number,
  standardError: number,
  degreesOfFreedom: number,
  alpha: number,
): EquivalenceResult {
  if (!Number.isFinite(lowerBound) || !Number.isFinite(upperBound) || lowerBound >= upperBound) {
    throw new Error(
      'Equivalence bounds must be finite and the lower bound must be below the upper bound.',
    )
  }
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
    throw new Error('Alpha must be greater than 0 and less than 1.')
  }
  if (!Number.isFinite(standardError) || standardError <= 0 || degreesOfFreedom <= 0) {
    throw new Error('Equivalence testing requires at least two varying observations.')
  }

  const lowerTestStatistic = (difference - lowerBound) / standardError
  const upperTestStatistic = (upperBound - difference) / standardError
  const lowerPValue = Math.min(1, 1 - jStat.studentt.cdf(lowerTestStatistic, degreesOfFreedom))
  const upperPValue = Math.min(1, 1 - jStat.studentt.cdf(upperTestStatistic, degreesOfFreedom))
  const pValue = Math.max(lowerPValue, upperPValue)
  const criticalValue = jStat.studentt.inv(1 - alpha, degreesOfFreedom)
  const margin = criticalValue * standardError
  const confidenceInterval: [number, number] = [difference - margin, difference + margin]

  return {
    mode,
    difference,
    lowerEquivalenceBound: lowerBound,
    upperEquivalenceBound: upperBound,
    standardError,
    degreesOfFreedom,
    lowerTestStatistic,
    upperTestStatistic,
    lowerPValue,
    upperPValue,
    pValue,
    alpha,
    confidenceInterval,
    equivalent: pValue < alpha,
  }
}

export function oneSampleEquivalence(
  values: readonly (number | null | undefined)[],
  referenceMean: number,
  lowerEquivalenceBound: number,
  upperEquivalenceBound: number,
  alpha = 0.05,
): EquivalenceResult {
  if (!Number.isFinite(referenceMean)) throw new Error('The reference mean must be finite.')
  const observations = completeCase(values, 'One-sample values')
  if (observations.length < 2) throw new Error('At least two observations are required.')
  const summary = describe(observations)
  if (summary.standardDeviation === 0) throw new Error('The observations must vary.')
  return buildResult(
    'one-sample',
    summary.mean - referenceMean,
    lowerEquivalenceBound,
    upperEquivalenceBound,
    summary.standardError,
    summary.count - 1,
    alpha,
  )
}

export function pairedEquivalence(
  firstValues: readonly (number | null | undefined)[],
  secondValues: readonly (number | null | undefined)[],
  lowerEquivalenceBound: number,
  upperEquivalenceBound: number,
  alpha = 0.05,
): EquivalenceResult {
  if (firstValues.length !== secondValues.length) {
    throw new Error('Paired columns must contain the same number of rows.')
  }
  const differences: number[] = []
  for (let index = 0; index < firstValues.length; index += 1) {
    const first = firstValues[index]
    const second = secondValues[index]
    if (first == null || second == null) continue
    if (!Number.isFinite(first) || !Number.isFinite(second)) {
      throw new Error('Paired values contain non-finite values.')
    }
    differences.push(first - second)
  }
  if (differences.length < 2) throw new Error('At least two complete pairs are required.')
  const summary = describe(differences)
  if (summary.standardDeviation === 0) throw new Error('Paired differences must vary.')
  return buildResult(
    'paired',
    summary.mean,
    lowerEquivalenceBound,
    upperEquivalenceBound,
    summary.standardError,
    summary.count - 1,
    alpha,
  )
}

export function twoSampleEquivalence(
  firstValues: readonly (number | null | undefined)[],
  secondValues: readonly (number | null | undefined)[],
  lowerEquivalenceBound: number,
  upperEquivalenceBound: number,
  alpha = 0.05,
): EquivalenceResult {
  const first = completeCase(firstValues, 'First group')
  const second = completeCase(secondValues, 'Second group')
  if (first.length < 2 || second.length < 2) {
    throw new Error('At least two observations are required in each group.')
  }
  const summary1 = describe(first)
  const summary2 = describe(second)
  const varianceTerm1 = summary1.standardDeviation ** 2 / summary1.count
  const varianceTerm2 = summary2.standardDeviation ** 2 / summary2.count
  const standardError = Math.sqrt(varianceTerm1 + varianceTerm2)
  const degreesOfFreedom =
    (varianceTerm1 + varianceTerm2) ** 2 /
    (varianceTerm1 ** 2 / (summary1.count - 1) + varianceTerm2 ** 2 / (summary2.count - 1))
  return buildResult(
    'two-sample',
    summary1.mean - summary2.mean,
    lowerEquivalenceBound,
    upperEquivalenceBound,
    standardError,
    degreesOfFreedom,
    alpha,
  )
}
