import jStat from 'jstat'

export interface ProcessCapabilityResult {
  count: number
  mean: number
  withinStandardDeviation: number
  overallStandardDeviation: number
  cp: number
  cpk: number
  pp: number
  ppk: number
  cpm: number | null
  target: number | null
  observedPpm: number
  expectedOverallPpm: number
  zBenchWithin: number
  outOfSpecCount: number
  lowerSpecLimit: number
  upperSpecLimit: number
}

export type NonNormalDistribution = 'lognormal' | 'weibull' | 'exponential' | 'gamma'

function logGamma(value: number): number {
  const coefficients = [
    676.520368121885, -1259.1392167224, 771.32342877765, -176.61502916214, 12.507343278687,
    -0.13857109526572, 9.98436957801957e-6, 1.5056327351493e-7,
  ]
  if (value < 0.5)
    return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * value)) - logGamma(1 - value)
  const z = value - 1
  let x = 0.9999999999998099
  coefficients.forEach((coefficient, index) => {
    x += coefficient / (z + index + 1)
  })
  const t = z + 7.5
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x)
}

function regularizedGammaP(shape: number, value: number): number {
  if (value <= 0) return 0
  if (value < shape + 1) {
    let sum = 1 / shape
    let term = 1 / shape
    for (let index = 1; index < 200; index += 1) {
      term *= value / (shape + index)
      sum += term
      if (Math.abs(term) < Math.abs(sum) * 1e-12) break
    }
    return sum * Math.exp(-value + shape * Math.log(value) - logGamma(shape))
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
    const delta = d * c
    h *= delta
    if (Math.abs(delta - 1) < 1e-12) break
  }
  const q = Math.exp(-value + shape * Math.log(value) - logGamma(shape)) * h
  return Math.max(0, Math.min(1, 1 - q))
}

export interface NonNormalProcessCapabilityResult {
  count: number
  distribution: NonNormalDistribution
  mean: number
  median: number
  scale: number
  shape: number | null
  lowerSpecLimit: number
  upperSpecLimit: number
  target: number | null
  ppk: number
  observedPpm: number
  expectedPpm: number
}

export function nonNormalProcessCapability(
  values: readonly (number | null | undefined)[],
  distribution: NonNormalDistribution,
  lowerSpecLimit: number,
  upperSpecLimit: number,
  target: number | null = null,
): NonNormalProcessCapabilityResult {
  if (
    !Number.isFinite(lowerSpecLimit) ||
    !Number.isFinite(upperSpecLimit) ||
    lowerSpecLimit >= upperSpecLimit
  ) {
    throw new Error('Lower specification limit must be finite and below the upper limit.')
  }
  const observations = values.filter(
    (value): value is number => value !== null && value !== undefined,
  )
  if (observations.some((value) => !Number.isFinite(value)))
    throw new Error('Values contain non-finite observations.')
  if (observations.length < 3)
    throw new Error('Non-normal capability requires at least three complete observations.')

  if (distribution === 'lognormal') {
    if (observations.some((value) => value <= 0))
      throw new Error('Lognormal capability requires positive observations.')
    const logs = observations.map((value) => Math.log(value))
    const logMean = logs.reduce((sum, value) => sum + value, 0) / logs.length
    const logVariance =
      logs.reduce((sum, value) => sum + (value - logMean) ** 2, 0) / (logs.length - 1)
    if (logVariance <= 0) throw new Error('Lognormal capability requires varying observations.')
    const logSd = Math.sqrt(logVariance)
    const normalCdf = (value: number) => jStat.normal.cdf((Math.log(value) - logMean) / logSd, 0, 1)
    const outsideBelow = lowerSpecLimit <= 0 ? 0 : normalCdf(lowerSpecLimit)
    const outsideAbove = 1 - normalCdf(upperSpecLimit)
    const expectedPpm = (outsideBelow + outsideAbove) * 1_000_000
    const mean = Math.exp(logMean + logVariance / 2)
    const median = Math.exp(logMean)
    const distanceBelow = median - lowerSpecLimit
    const distanceAbove = upperSpecLimit - median
    const ppk = Math.max(0, Math.min(distanceBelow, distanceAbove) / (3 * Math.sqrt(logVariance)))
    const observedPpm =
      (observations.filter((value) => value < lowerSpecLimit || value > upperSpecLimit).length /
        observations.length) *
      1_000_000
    return {
      count: observations.length,
      distribution,
      mean,
      median,
      scale: logSd,
      shape: null,
      lowerSpecLimit,
      upperSpecLimit,
      target,
      ppk,
      observedPpm,
      expectedPpm,
    }
  }

  if (distribution === 'exponential') {
    if (observations.some((value) => value < 0))
      throw new Error('Exponential capability requires non-negative observations.')
    const scale = observations.reduce((sum, value) => sum + value, 0) / observations.length
    if (scale <= 0) throw new Error('Exponential capability requires a positive process mean.')
    const exponentialCdf = (value: number) => (value <= 0 ? 0 : 1 - Math.exp(-value / scale))
    const expectedPpm =
      (exponentialCdf(lowerSpecLimit) + 1 - exponentialCdf(upperSpecLimit)) * 1_000_000
    const median = scale * Math.log(2)
    const distanceBelow = median - lowerSpecLimit
    const distanceAbove = upperSpecLimit - median
    const ppk = Math.max(0, Math.min(distanceBelow, distanceAbove) / (3 * scale))
    const observedPpm =
      (observations.filter((value) => value < lowerSpecLimit || value > upperSpecLimit).length /
        observations.length) *
      1_000_000
    return {
      count: observations.length,
      distribution,
      mean: scale,
      median,
      scale,
      shape: 1,
      lowerSpecLimit,
      upperSpecLimit,
      target,
      ppk,
      observedPpm,
      expectedPpm,
    }
  }

  if (distribution === 'gamma') {
    if (observations.some((value) => value <= 0))
      throw new Error('Gamma capability requires positive observations.')
    const mean = observations.reduce((sum, value) => sum + value, 0) / observations.length
    const variance =
      observations.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (observations.length - 1)
    if (variance <= 0) throw new Error('Gamma capability requires varying observations.')
    const shape = mean ** 2 / variance
    const scale = variance / mean
    const gammaCdf = (value: number) => (value <= 0 ? 0 : regularizedGammaP(shape, value / scale))
    const expectedPpm = (gammaCdf(lowerSpecLimit) + 1 - gammaCdf(upperSpecLimit)) * 1_000_000
    const median = scale * shape
    const distanceBelow = median - lowerSpecLimit
    const distanceAbove = upperSpecLimit - median
    const ppk = Math.max(0, Math.min(distanceBelow, distanceAbove) / (3 * Math.sqrt(variance)))
    const observedPpm =
      (observations.filter((value) => value < lowerSpecLimit || value > upperSpecLimit).length /
        observations.length) *
      1_000_000
    return {
      count: observations.length,
      distribution,
      mean,
      median,
      scale,
      shape,
      lowerSpecLimit,
      upperSpecLimit,
      target,
      ppk,
      observedPpm,
      expectedPpm,
    }
  }

  if (observations.some((value) => value <= 0))
    throw new Error('Weibull capability requires positive observations.')
  const mean = observations.reduce((sum, value) => sum + value, 0) / observations.length
  const logValues = observations.map((value) => Math.log(value))
  const meanLog = logValues.reduce((sum, value) => sum + value, 0) / logValues.length

  function shapeScore(shape: number): number {
    const weightedLogSum = observations.reduce(
      (sum, value) => sum + Math.log(value) * value ** shape,
      0,
    )
    const weightedSum = observations.reduce((sum, value) => sum + value ** shape, 0)
    return 1 / shape + meanLog - weightedLogSum / weightedSum
  }

  let lowerShape = 0.05
  let upperShape = 100
  let shape = 1
  for (let iteration = 0; iteration < 100; iteration += 1) {
    shape = (lowerShape + upperShape) / 2
    if (shapeScore(shape) > 0) lowerShape = shape
    else upperShape = shape
  }
  shape = (lowerShape + upperShape) / 2
  const scale =
    (observations.reduce((sum, value) => sum + value ** shape, 0) / observations.length) **
    (1 / shape)
  const weibullCdf = (value: number) => 1 - Math.exp(-((value / scale) ** shape))
  const expectedPpm = (weibullCdf(lowerSpecLimit) + 1 - weibullCdf(upperSpecLimit)) * 1_000_000
  const median = scale * Math.log(2) ** (1 / shape)
  const distanceBelow = median - lowerSpecLimit
  const distanceAbove = upperSpecLimit - median
  const ppk = Math.max(0, Math.min(distanceBelow, distanceAbove) / ((3 * scale) / shape))
  const observedPpm =
    (observations.filter((value) => value < lowerSpecLimit || value > upperSpecLimit).length /
      observations.length) *
    1_000_000
  return {
    count: observations.length,
    distribution,
    mean,
    median,
    scale,
    shape,
    lowerSpecLimit,
    upperSpecLimit,
    target,
    ppk,
    observedPpm,
    expectedPpm,
  }
}

const movingRangeD2 = 1.128

export function subgroupProcessCapability(
  values: readonly (number | null | undefined)[],
  subgroupSize: number,
  lowerSpecLimit: number,
  upperSpecLimit: number,
  target: number | null = null,
): ProcessCapabilityResult {
  if (!Number.isInteger(subgroupSize) || subgroupSize < 2) {
    throw new Error('Subgroup size must be an integer greater than or equal to 2.')
  }
  if (
    !Number.isFinite(lowerSpecLimit) ||
    !Number.isFinite(upperSpecLimit) ||
    lowerSpecLimit >= upperSpecLimit
  ) {
    throw new Error(
      'Lower specification limit must be finite and below the upper specification limit.',
    )
  }
  const observations = values.filter(
    (value): value is number => value !== null && value !== undefined,
  )
  if (observations.some((value) => !Number.isFinite(value))) {
    throw new Error('Values contain non-finite observations.')
  }
  if (observations.length < subgroupSize * 2 || observations.length % subgroupSize !== 0) {
    throw new Error('Subgroup capability requires at least two complete, equal-sized subgroups.')
  }

  const means: number[] = []
  let withinSumSquares = 0
  for (let start = 0; start < observations.length; start += subgroupSize) {
    const subgroup = observations.slice(start, start + subgroupSize)
    const mean = subgroup.reduce((sum, value) => sum + value, 0) / subgroupSize
    means.push(mean)
    subgroup.forEach((value) => {
      withinSumSquares += (value - mean) ** 2
    })
  }
  const withinStandardDeviation = Math.sqrt(withinSumSquares / (observations.length - means.length))
  const mean = observations.reduce((sum, value) => sum + value, 0) / observations.length
  const overallStandardDeviation = Math.sqrt(
    observations.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (observations.length - 1),
  )
  if (withinStandardDeviation === 0 || overallStandardDeviation === 0) {
    throw new Error('Capability cannot be calculated when the process has no observed variation.')
  }

  const specificationWidth = upperSpecLimit - lowerSpecLimit
  const distanceToNearestLimit = Math.min(upperSpecLimit - mean, mean - lowerSpecLimit)
  const expectedOverallPpm =
    (jStat.normal.cdf(lowerSpecLimit, mean, overallStandardDeviation) +
      1 -
      jStat.normal.cdf(upperSpecLimit, mean, overallStandardDeviation)) *
    1_000_000
  const outOfSpecCount = observations.filter(
    (value) => value < lowerSpecLimit || value > upperSpecLimit,
  ).length

  return {
    count: observations.length,
    mean,
    withinStandardDeviation,
    overallStandardDeviation,
    cp: specificationWidth / (6 * withinStandardDeviation),
    cpk: distanceToNearestLimit / (3 * withinStandardDeviation),
    pp: specificationWidth / (6 * overallStandardDeviation),
    ppk: distanceToNearestLimit / (3 * overallStandardDeviation),
    cpm:
      target === null
        ? null
        : specificationWidth /
          (6 * Math.sqrt(overallStandardDeviation ** 2 + (mean - target) ** 2)),
    target,
    observedPpm: (outOfSpecCount / observations.length) * 1_000_000,
    expectedOverallPpm,
    zBenchWithin: distanceToNearestLimit / withinStandardDeviation,
    outOfSpecCount,
    lowerSpecLimit,
    upperSpecLimit,
  }
}

export function normalProcessCapability(
  values: readonly (number | null | undefined)[],
  lowerSpecLimit: number,
  upperSpecLimit: number,
  target: number | null = null,
): ProcessCapabilityResult {
  if (!Number.isFinite(lowerSpecLimit) || !Number.isFinite(upperSpecLimit)) {
    throw new Error('Specifikationsgränserna måste vara ändliga tal.')
  }
  if (lowerSpecLimit >= upperSpecLimit) {
    throw new Error('Nedre specifikationsgränsen måste vara lägre än den övre.')
  }
  if (target !== null && !Number.isFinite(target)) {
    throw new Error('Målvärdet måste vara ett ändligt tal.')
  }

  const observations = values.filter((value) => value !== null && value !== undefined)
  if (observations.some((value) => !Number.isFinite(value))) {
    throw new Error('Kolumnen innehåller värden som inte är ändliga tal.')
  }
  if (observations.length < 2) {
    throw new Error('Minst två numeriska observationer krävs för kapabilitetsanalysen.')
  }

  let mean = 0
  let sumSquaredDifferences = 0
  let movingRangeSum = 0
  let outOfSpecCount = 0
  observations.forEach((value, index) => {
    const delta = value - mean
    mean += delta / (index + 1)
    sumSquaredDifferences += delta * (value - mean)
    if (value < lowerSpecLimit || value > upperSpecLimit) outOfSpecCount += 1
    if (index > 0) movingRangeSum += Math.abs(value - observations[index - 1])
  })

  const overallStandardDeviation = Math.sqrt(sumSquaredDifferences / (observations.length - 1))
  const withinStandardDeviation = movingRangeSum / (observations.length - 1) / movingRangeD2
  if (overallStandardDeviation === 0 || withinStandardDeviation === 0) {
    throw new Error('Kapabilitet kan inte beräknas för en process utan observerad variation.')
  }

  const specificationWidth = upperSpecLimit - lowerSpecLimit
  const distanceToNearestLimit = Math.min(upperSpecLimit - mean, mean - lowerSpecLimit)
  const expectedOverallPpm =
    (jStat.normal.cdf(lowerSpecLimit, mean, overallStandardDeviation) +
      1 -
      jStat.normal.cdf(upperSpecLimit, mean, overallStandardDeviation)) *
    1_000_000

  return {
    count: observations.length,
    mean,
    withinStandardDeviation,
    overallStandardDeviation,
    cp: specificationWidth / (6 * withinStandardDeviation),
    cpk: distanceToNearestLimit / (3 * withinStandardDeviation),
    pp: specificationWidth / (6 * overallStandardDeviation),
    ppk: distanceToNearestLimit / (3 * overallStandardDeviation),
    cpm:
      target === null
        ? null
        : specificationWidth /
          (6 * Math.sqrt(overallStandardDeviation ** 2 + (mean - target) ** 2)),
    target,
    observedPpm: (outOfSpecCount / observations.length) * 1_000_000,
    expectedOverallPpm,
    zBenchWithin: distanceToNearestLimit / withinStandardDeviation,
    outOfSpecCount,
    lowerSpecLimit,
    upperSpecLimit,
  }
}
