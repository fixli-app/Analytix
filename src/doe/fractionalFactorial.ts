import type { FactorDefinition } from './twoLevelFactorial'
import type { SheetColumn, SheetRow } from '../store/workbook'

export interface FractionalFactorialDesign {
  columns: SheetColumn[]
  rows: SheetRow[]
  factorCount: number
  fractionLevel: number
  standardRuns: number
  aliases: string[]
  resolution: 'III' | 'IV' | 'V'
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

  const reductions = Math.min(fractionLevel - 1, factors.length - 2)
  const standardRuns = 2 ** (factors.length - reductions)
  if (standardRuns < 4) throw new Error('Fractional design contains too few runs.')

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
    const baseValues = factors
      .slice(0, factors.length - reductions)
      .map((_, index) => (standardOrder & (1 << index) ? (1 as 1 | -1) : (-1 as 1 | -1)))
    const values = [...baseValues]
    for (
      let generatedIndex = baseValues.length;
      generatedIndex < factors.length;
      generatedIndex += 1
    ) {
      let generator: 1 | -1 = 1
      for (let baseIndex = 0; baseIndex < baseValues.length; baseIndex += 1) {
        if ((generatedIndex + baseIndex) % 2 === 0) {
          generator = (generator * baseValues[baseIndex]) as 1 | -1
        }
      }
      values.push(generator)
    }
    runs.push({
      standardOrder: standardOrder + 1,
      values: values.map((value, index) => (value > 0 ? factors[index].high : factors[index].low)),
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

  const resolution: 'III' | 'IV' | 'V' =
    reductions === 1 ? (factors.length >= 5 ? 'IV' : 'III') : reductions === 2 ? 'IV' : 'V'
  const aliases = names.map((name, index) =>
    index + 1 < names.length
      ? `${name} aliased with ${names[names.length - index - 1]} interaction`
      : `${name} main effect`,
  )

  return {
    columns,
    rows,
    factorCount: factors.length,
    fractionLevel,
    standardRuns,
    aliases,
    resolution,
  }
}
