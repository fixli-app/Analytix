import type { FactorDefinition } from './twoLevelFactorial'
import type { SheetColumn, SheetRow } from '../store/workbook'

export interface FractionalFactorialDesign {
  columns: SheetColumn[]
  rows: SheetRow[]
  factorCount: number
  fractionLevel: number
  standardRuns: number
  generators: string[]
  definingRelation: string[]
  aliases: string[]
  resolution: number
}

function populationCount(value: number): number {
  let count = 0
  for (let remaining = value; remaining !== 0; remaining &= remaining - 1) count += 1
  return count
}

function buildEffectVectors(columnVectors: readonly number[]): Int32Array {
  const effectVectors = new Int32Array(1 << columnVectors.length)
  for (let effectMask = 1; effectMask < effectVectors.length; effectMask += 1) {
    const leastBit = effectMask & -effectMask
    const columnIndex = 31 - Math.clz32(leastBit)
    effectVectors[effectMask] = effectVectors[effectMask ^ leastBit] ^ columnVectors[columnIndex]
  }
  return effectVectors
}

function resolutionFor(columnVectors: readonly number[]): number {
  const effectVectors = buildEffectVectors(columnVectors)
  let resolution = Number.POSITIVE_INFINITY
  for (let effectMask = 1; effectMask < effectVectors.length; effectMask += 1) {
    if (effectVectors[effectMask] === 0) {
      resolution = Math.min(resolution, populationCount(effectMask))
    }
  }
  return resolution
}

function formatEffect(effectMask: number, names: readonly string[]): string {
  return names.filter((_, index) => effectMask & (1 << index)).join('*')
}

function selectGenerators(baseFactorCount: number, generatedFactorCount: number): number[] {
  const baseColumns = Array.from({ length: baseFactorCount }, (_, index) => 1 << index)
  const candidates = Array.from({ length: (1 << baseFactorCount) - 1 }, (_, index) => index + 1)
    .filter((mask) => populationCount(mask) > 1)
    .sort((left, right) => left - right)
  let bestGenerators: number[] = []
  let bestResolution = 0
  const selected: number[] = []

  function search(startIndex: number): void {
    if (selected.length === generatedFactorCount) {
      const resolution = resolutionFor([...baseColumns, ...selected])
      if (resolution > bestResolution) {
        bestResolution = resolution
        bestGenerators = [...selected]
      }
      return
    }
    const remaining = generatedFactorCount - selected.length
    for (let index = startIndex; index <= candidates.length - remaining; index += 1) {
      selected.push(candidates[index])
      search(index + 1)
      selected.pop()
    }
  }

  search(0)
  if (bestGenerators.length !== generatedFactorCount || bestResolution < 3) {
    throw new Error('No estimable fractional design is available for this factor count.')
  }
  return bestGenerators
}

function codedGeneratorValue(generator: number, runMask: number, baseFactorCount: number): 1 | -1 {
  let value: 1 | -1 = 1
  for (let factorIndex = 0; factorIndex < baseFactorCount; factorIndex += 1) {
    if (generator & (1 << factorIndex)) {
      value = (value * (runMask & (1 << factorIndex) ? 1 : -1)) as 1 | -1
    }
  }
  return value
}

export function createFractionalFactorial(
  factors: readonly FactorDefinition[],
  fractionLevel = 2,
  randomize = false,
  seed = 42,
): FractionalFactorialDesign {
  if (factors.length < 3 || factors.length > 8) {
    throw new Error('Fractional factorial requires 3 to 8 factors.')
  }
  if (!Number.isInteger(fractionLevel) || fractionLevel < 2 || fractionLevel > 4) {
    throw new Error('Fraction level must be an integer from 2 to 4.')
  }
  const names = factors.map((factor) => factor.name.trim())
  if (
    names.some((name) => name === '') ||
    new Set(names.map((name) => name.toLocaleLowerCase())).size !== names.length
  ) {
    throw new Error('Factor names must be nonempty and unique.')
  }
  if (
    factors.some(
      (factor) =>
        !Number.isFinite(factor.low) || !Number.isFinite(factor.high) || factor.low >= factor.high,
    )
  ) {
    throw new Error('Each factor low level must be less than its high level.')
  }
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new Error('Seed must be an integer between 0 and 4294967295.')
  }

  const reductions = fractionLevel - 1
  const baseFactorCount = factors.length - reductions
  if (baseFactorCount < 1) {
    throw new Error('The requested fraction is too small for this factor count.')
  }
  const standardRuns = 2 ** baseFactorCount
  if (factors.length > standardRuns - 1) {
    throw new Error('The requested fraction cannot provide distinct columns for all factors.')
  }

  const generators = selectGenerators(baseFactorCount, reductions)
  const baseColumns = Array.from({ length: baseFactorCount }, (_, index) => 1 << index)
  const factorVectors = [...baseColumns, ...generators]
  const definingEffectVectors = buildEffectVectors(factorVectors)
  const effectsByVector = new Map<number, number[]>()
  for (let effectMask = 1; effectMask < definingEffectVectors.length; effectMask += 1) {
    const vector = definingEffectVectors[effectMask]
    const effects = effectsByVector.get(vector) ?? []
    effects.push(effectMask)
    effectsByVector.set(vector, effects)
  }

  const definingRelation = [...(effectsByVector.get(0) ?? [])]
    .sort((left, right) => populationCount(left) - populationCount(right) || left - right)
    .map((effectMask) => `I = ${formatEffect(effectMask, names)}`)
  const aliases = factorVectors.map((vector, factorIndex) => {
    const ownEffect = 1 << factorIndex
    const aliasEffects = (effectsByVector.get(vector) ?? [])
      .filter((effectMask) => effectMask !== ownEffect)
      .sort((left, right) => populationCount(left) - populationCount(right) || left - right)
    return `${names[factorIndex]} aliased with ${aliasEffects
      .map((effectMask) => formatEffect(effectMask, names))
      .join(' = ')}`
  })

  const columns: SheetColumn[] = [
    { id: 'C1', name: 'StdOrder', type: 'numeric' },
    { id: 'C2', name: 'RunOrder', type: 'numeric' },
    ...factors.map((factor, index) => ({
      id: `C${index + 3}`,
      name: factor.name,
      type: 'numeric' as const,
    })),
    { id: `C${factors.length + 3}`, name: 'Response', type: 'numeric' },
  ]

  const runs: { standardOrder: number; values: number[] }[] = []
  for (let standardOrder = 0; standardOrder < standardRuns; standardOrder += 1) {
    const runMask = standardOrder
    const codedValues = [
      ...baseColumns.map((_, index) => (runMask & (1 << index) ? (1 as 1 | -1) : (-1 as 1 | -1))),
      ...generators.map((generator) => codedGeneratorValue(generator, runMask, baseFactorCount)),
    ]
    runs.push({
      standardOrder: standardOrder + 1,
      values: codedValues.map((value, index) =>
        value > 0 ? factors[index].high : factors[index].low,
      ),
    })
  }

  if (randomize) {
    let state = seed >>> 0
    for (let index = runs.length - 1; index > 0; index -= 1) {
      state = (state * 1664525 + 1013904223) >>> 0
      const swapIndex = state % (index + 1)
      ;[runs[index], runs[swapIndex]] = [runs[swapIndex], runs[index]]
    }
  }

  const rows: SheetRow[] = runs.map((run, index) => ({
    C1: String(run.standardOrder),
    C2: String(index + 1),
    ...Object.fromEntries(
      factors.map((_, factorIndex) => [`C${factorIndex + 3}`, String(run.values[factorIndex])]),
    ),
    [`C${factors.length + 3}`]: '',
  }))

  return {
    columns,
    rows,
    factorCount: factors.length,
    fractionLevel,
    standardRuns,
    generators: generators.map((generator, index) => {
      const factorIndex = baseFactorCount + index
      return `${names[factorIndex]} = ${formatEffect(generator, names)}`
    }),
    definingRelation,
    aliases,
    resolution: resolutionFor(factorVectors),
  }
}
