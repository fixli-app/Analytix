import jStat from 'jstat'

export interface RyanJoinerResult {
  count: number
  statistic: number
  criticalValue: number
  alpha: number
  rejectNormality: boolean
}

export function ryanJoiner(
  values: readonly (number | null | undefined)[],
  alpha = 0.05,
): RyanJoinerResult {
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
    throw new Error('Alpha must be greater than 0 and less than 1.')
  }
  const observations = values.filter(
    (value): value is number => value !== null && value !== undefined && Number.isFinite(value),
  )
  if (
    observations.length !== values.filter((value) => value !== null && value !== undefined).length
  ) {
    throw new Error('Values contain non-finite observations.')
  }
  if (observations.length < 3)
    throw new Error('Ryan-Joiner normality requires at least 3 observations.')
  const sorted = [...observations].sort((left, right) => left - right)
  const mean = sorted.reduce((sum, value) => sum + value, 0) / sorted.length
  const variance = sorted.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (sorted.length - 1)
  const standardDeviation = Math.sqrt(variance)
  if (standardDeviation === 0) throw new Error('The observations must vary.')

  let sumExpected = 0
  let sumExpectedSquared = 0
  let sumObserved = 0
  let sumObservedSquared = 0
  let sumCross = 0
  for (let index = 0; index < sorted.length; index += 1) {
    const proportion = (index + 1 - 0.375) / (sorted.length + 0.25)
    const expected = jStat.normal.inv(proportion, 0, 1)
    const observed = (sorted[index] - mean) / standardDeviation
    sumExpected += expected
    sumExpectedSquared += expected * expected
    sumObserved += observed
    sumObservedSquared += observed * observed
    sumCross += expected * observed
  }
  const n = sorted.length
  const numerator = sumCross - (sumExpected * sumObserved) / n
  const denominator = Math.sqrt(
    (sumExpectedSquared - (sumExpected * sumExpected) / n) *
      (sumObservedSquared - (sumObserved * sumObserved) / n),
  )
  const statistic = denominator === 0 ? 0 : numerator / denominator

  const criticalTable05 = [0.788, 0.803, 0.826, 0.842, 0.88, 0.9, 0.935]
  const criticalTable10 = [0.767, 0.784, 0.809, 0.826, 0.863, 0.886, 0.924]
  const table = alpha <= 0.05 ? criticalTable05 : criticalTable10
  const sampleSizes = [5, 10, 20, 30, 50, 100, 1000]
  let criticalValue = table[0]
  for (let index = 1; index < sampleSizes.length; index += 1) {
    if (n <= sampleSizes[index]) {
      const previousSize = sampleSizes[index - 1]
      const nextSize = sampleSizes[index]
      const fraction = (n - previousSize) / (nextSize - previousSize)
      criticalValue = table[index - 1] + fraction * (table[index] - table[index - 1])
      break
    }
  }
  if (n > sampleSizes[sampleSizes.length - 1]) criticalValue = table[table.length - 1]

  return {
    count: n,
    statistic,
    criticalValue,
    alpha,
    rejectNormality: statistic < criticalValue,
  }
}
