export interface DoeFactor {
  name: string
  low: number
  high: number
}

export interface DoeRun {
  run: number
  factors: number[]
  standardized: number[]
}

function seededShuffle<T>(values: T[], seed: number): T[] {
  let state = Math.trunc(seed) >>> 0
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 0x1_0000_0000
  }
  const copy = [...values]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1))
    ;[copy[index], copy[other]] = [copy[other], copy[index]]
  }
  return copy
}

export interface DoeDesignResult {
  name: 'box-behnken' | 'central-composite' | 'simplex-lattice' | 'taguchi'
  factors: DoeFactor[]
  runs: DoeRun[]
}

export function createBoxBehnken(
  factors: readonly DoeFactor[],
  centerPoints = 3,
  seed = 1,
): DoeDesignResult {
  if (factors.length < 3 || factors.length > 7) {
    throw new Error('Box-Behnken design requires 3 to 7 factors.')
  }
  if (!Number.isInteger(centerPoints) || centerPoints < 1 || centerPoints > 100) {
    throw new Error('Box-Behnken center points must be an integer from 1 to 100.')
  }
  if (factors.some((factor) => factor.low >= factor.high)) {
    throw new Error('Each Box-Behnken factor low level must be below its high level.')
  }

  const standardized: number[][] = []
  for (let left = 0; left < factors.length - 1; left += 1) {
    for (let right = left + 1; right < factors.length; right += 1) {
      for (const leftValue of [-1, 1]) {
        for (const rightValue of [-1, 1]) {
          const row = Array.from({ length: factors.length }, () => 0)
          row[left] = leftValue
          row[right] = rightValue
          standardized.push(row)
        }
      }
    }
  }
  for (let index = 0; index < centerPoints; index += 1) {
    standardized.push(Array.from({ length: factors.length }, () => 0))
  }
  const randomized = seededShuffle(standardized, seed)
  const runs = randomized.map((row, index) => ({
    run: index + 1,
    standardized: row,
    factors: row.map((value, factorIndex) => {
      const factor = factors[factorIndex]
      return value === 0 ? (factor.low + factor.high) / 2 : value < 0 ? factor.low : factor.high
    }),
  }))
  return { name: 'box-behnken', factors: [...factors], runs }
}

export function createCentralComposite(
  factors: readonly DoeFactor[],
  centerPoints = 3,
  alpha: 'face' | 'orthogonal' = 'face',
  seed = 1,
): DoeDesignResult {
  if (factors.length < 2 || factors.length > 8) {
    throw new Error('Central composite design requires 2 to 8 factors.')
  }
  if (!Number.isInteger(centerPoints) || centerPoints < 1 || centerPoints > 100) {
    throw new Error('Central composite center points must be an integer from 1 to 100.')
  }
  if (factors.some((factor) => factor.low >= factor.high)) {
    throw new Error('Each central composite factor low level must be below its high level.')
  }

  const corners: number[][] = []
  const runCount = 2 ** factors.length
  for (let mask = 0; mask < runCount; mask += 1) {
    corners.push(factors.map((_, index) => (mask & (1 << index) ? 1 : -1)))
  }
  const axialValue = alpha === 'orthogonal' ? factors.length ** 0.25 : 1
  const axial: number[][] = []
  factors.forEach((_, factorIndex) => {
    const positive = Array.from({ length: factors.length }, () => 0)
    const negative = Array.from({ length: factors.length }, () => 0)
    positive[factorIndex] = axialValue
    negative[factorIndex] = -axialValue
    axial.push(positive, negative)
  })
  const centers = Array.from({ length: centerPoints }, () =>
    Array.from({ length: factors.length }, () => 0),
  )
  const randomized = seededShuffle([...corners, ...axial, ...centers], seed)
  const runs = randomized.map((row, index) => ({
    run: index + 1,
    standardized: row,
    factors: row.map((value, factorIndex) => {
      const factor = factors[factorIndex]
      if (value === 0) return (factor.low + factor.high) / 2
      return (factor.low + factor.high) / 2 + (value * (factor.high - factor.low)) / 2
    }),
  }))
  return { name: 'central-composite', factors: [...factors], runs }
}

export interface MixtureRun {
  run: number
  proportions: number[]
}

export function createSimplexLattice(componentCount: number, degree: number): MixtureRun[] {
  if (!Number.isInteger(componentCount) || componentCount < 2 || componentCount > 10) {
    throw new Error('Simplex lattice requires 2 to 10 components.')
  }
  if (!Number.isInteger(degree) || degree < 1 || degree > 10) {
    throw new Error('Simplex lattice degree must be an integer from 1 to 10.')
  }

  const compositions: number[][] = []
  const generate = (startIndex: number, remaining: number, current: number[]) => {
    if (startIndex === componentCount - 1) {
      compositions.push([...current, remaining])
      return
    }
    for (let value = 0; value <= remaining; value += 1) {
      generate(startIndex + 1, remaining - value, [...current, value])
    }
  }
  generate(0, degree, [])
  return compositions.map((composition, index) => ({
    run: index + 1,
    proportions: composition.map((value) => value / degree),
  }))
}

export interface TaguchiRun {
  run: number
  levels: number[]
}

export function createTaguchiArray(factorCount: number, seed = 1): TaguchiRun[] {
  if (!Number.isInteger(factorCount) || factorCount < 2 || factorCount > 7) {
    throw new Error('Taguchi arrays support 2 to 7 factors.')
  }
  const array =
    factorCount <= 3
      ? [
          [1, 1, 1],
          [1, 2, 2],
          [2, 1, 2],
          [2, 2, 1],
        ]
      : [
          [1, 1, 1, 1, 1, 1, 1],
          [1, 1, 1, 2, 2, 2, 2],
          [1, 2, 2, 1, 1, 2, 2],
          [1, 2, 2, 2, 2, 1, 1],
          [2, 1, 2, 1, 2, 1, 2],
          [2, 1, 2, 2, 1, 2, 1],
          [2, 2, 1, 1, 2, 2, 1],
          [2, 2, 1, 2, 1, 1, 2],
        ]
  const selected = factorCount <= 3 ? array : array
  const randomized = seededShuffle(selected, seed)
  return randomized.map((row, index) => ({ run: index + 1, levels: row.slice(0, factorCount) }))
}
