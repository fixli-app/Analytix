function logGamma(value: number): number {
  if (value < 0.5)
    return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * value)) - logGamma(1 - value)
  const z = value - 1
  let x = 0.9999999999998099
  const coefficients = [
    676.520368121885, -1259.1392167224, 771.32342877765, -176.61502916214, 12.507343278687,
    -0.13857109526572, 9.98436957801957e-6, 1.5056327351493e-7,
  ]
  coefficients.forEach((coefficient, index) => {
    x += coefficient / (z + index + 1)
  })
  const t = z + 7.5
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x)
}

function regularizedGammaQ(value: number, shape: number): number {
  if (value <= 0) return 1
  if (value < shape + 1) {
    let sum = 1 / shape
    let term = 1 / shape
    for (let index = 1; index < 200; index += 1) {
      term *= value / (shape + index)
      sum += term
      if (Math.abs(term) < Math.abs(sum) * 1e-12) break
    }
    const lower = sum * Math.exp(-value + shape * Math.log(value) - logGamma(shape))
    return Math.max(0, Math.min(1, 1 - lower))
  }
  let b = value + 1 - shape
  let c = 1e300
  let d = 1 / b
  let h = d
  for (let index = 1; index <= 200; index += 1) {
    const coefficient = -index * (index - shape)
    b += 2
    d = coefficient * d + b
    if (Math.abs(d) < 1e-300) d = 1e-300
    c = b + coefficient / c
    if (Math.abs(c) < 1e-300) c = 1e-300
    d = 1 / d
    h *= d * c
    if (Math.abs(d * c - 1) < 1e-12) break
  }
  const upper = Math.exp(-value + shape * Math.log(value) - logGamma(shape)) * h
  return Math.max(0, Math.min(1, upper))
}

export function chiSquareSurvival(statistic: number, degreesOfFreedom: number): number {
  if (!Number.isFinite(statistic) || statistic < 0) {
    throw new Error('Chi-square statistic must be finite and non-negative.')
  }
  if (!Number.isFinite(degreesOfFreedom) || degreesOfFreedom <= 0) {
    throw new Error('Chi-square degrees of freedom must be finite and positive.')
  }
  return regularizedGammaQ(statistic / 2, degreesOfFreedom / 2)
}
