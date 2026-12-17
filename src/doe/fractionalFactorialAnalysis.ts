import type { SheetColumn, SheetRow } from '../store/workbook'

export interface FractionalMainEffectEstimate {
  factor: string
  aliasEquation: string
  coefficient: number
  effect: number
}

export interface FractionalFactorialAnalysis {
  count: number
  factorCount: number
  standardRuns: number
  fractionLevel: number
  replicates: number
  resolution: number
  responseName: string
  definingRelation: string[]
  mainEffects: FractionalMainEffectEstimate[]
}

function populationCount(value: number): number {
  let count = 0
  for (let remaining = value; remaining !== 0; remaining &= remaining - 1) count += 1
  return count
}

function formatTerm(mask: number, names: readonly string[]): string {
  return names.filter((_, index) => mask & (1 << index)).join('*') || 'I'
}

function parseNumericValue(value: string | undefined, rowIndex: number): number {
  const trimmed = value?.trim() ?? ''
  if (!trimmed) throw new Error(`Missing response or factor value on row ${rowIndex + 1}.`)
  const parsed = Number(trimmed.replace(',', '.'))
  if (!Number.isFinite(parsed)) throw new Error(`Nonfinite value on row ${rowIndex + 1}.`)
  return parsed
}

export function analyzeFractionalFactorial(
  rows: readonly SheetRow[],
  columns: readonly SheetColumn[],
  responseColumnId: string,
  factorColumnIds: readonly string[],
): FractionalFactorialAnalysis {
  if (factorColumnIds.length < 3 || factorColumnIds.length > 8) {
    throw new Error('Fractional factorial analysis requires 3 to 8 factors.')
  }
  if (
    new Set(factorColumnIds).size !== factorColumnIds.length ||
    factorColumnIds.includes(responseColumnId)
  ) {
    throw new Error('Factor columns must be unique and separate from the response column.')
  }

  const responseColumn = columns.find((column) => column.id === responseColumnId)
  const factorColumns = factorColumnIds.map((id) => columns.find((column) => column.id === id))
  if (
    !responseColumn ||
    responseColumn.type !== 'numeric' ||
    factorColumns.some((column) => !column || column.type !== 'numeric')
  ) {
    throw new Error('Response and factor columns must be numeric.')
  }
  const names = factorColumns.map((column) => column!.name.trim())
  if (
    names.some((name) => name === '') ||
    new Set(names.map((name) => name.toLocaleLowerCase())).size !== names.length
  ) {
    throw new Error('Factor names must be nonempty and unique.')
  }
  if (rows.length === 0 || rows.length * (1 << factorColumnIds.length) > 5_000_000) {
    throw new Error('Analysis has no rows or exceeds the 5000000 design-term operation limit.')
  }

  const observations = rows.map((row, rowIndex) => ({
    response: parseNumericValue(row[responseColumnId], rowIndex),
    factors: factorColumnIds.map((id) => parseNumericValue(row[id], rowIndex)),
  }))
  const levels = factorColumnIds.map((_, factorIndex) => {
    const values = [
      ...new Set(observations.map((observation) => observation.factors[factorIndex])),
    ].sort((left, right) => left - right)
    if (values.length !== 2) {
      throw new Error(
        'Each factor must have exactly two observed levels; center points are not supported.',
      )
    }
    return { low: values[0], high: values[1] }
  })

  const codedRows = observations.map((observation, rowIndex) =>
    observation.factors.map((value, factorIndex) => {
      const { low, high } = levels[factorIndex]
      if (value === low) return -1
      if (value === high) return 1
      throw new Error(`Invalid factor level on row ${rowIndex + 1}.`)
    }),
  )
  const uniquePatterns = new Map<string, number[]>()
  const patternCounts = new Map<string, number>()
  codedRows.forEach((coded) => {
    const key = coded.join(',')
    uniquePatterns.set(key, coded)
    patternCounts.set(key, (patternCounts.get(key) ?? 0) + 1)
  })

  const standardRuns = uniquePatterns.size
  if (standardRuns < 4 || (standardRuns & (standardRuns - 1)) !== 0) {
    throw new Error('The selected rows are not a complete regular 2-level fractional design.')
  }
  const replicates = rows.length / standardRuns
  if (
    !Number.isInteger(replicates) ||
    [...patternCounts.values()].some((count) => count !== replicates)
  ) {
    throw new Error('Each design run must have the same number of complete replicates.')
  }
  const reductions = factorColumnIds.length - Math.log2(standardRuns)
  const fractionLevel = reductions + 1
  if (!Number.isInteger(reductions) || reductions < 1 || reductions > 3) {
    throw new Error('Only half, quarter, and one-eighth regular fractions are supported.')
  }

  const patterns = [...uniquePatterns.values()]
  const effectVectors = Array.from({ length: 1 << factorColumnIds.length }, (_, effectMask) =>
    patterns.map((coded) => {
      let product = 1
      for (let factorIndex = 0; factorIndex < factorColumnIds.length; factorIndex += 1) {
        if (effectMask & (1 << factorIndex)) product *= coded[factorIndex]
      }
      return product
    }),
  )
  const vectorsByKey = new Map<string, number[]>()
  const canonicalVectors = new Map<string, number[]>()
  effectVectors.forEach((vector, effectMask) => {
    const orientation = vector[0]
    const canonical = vector.map((value) => value * orientation)
    const key = canonical.join(',')
    canonicalVectors.set(key, canonical)
    const masks = vectorsByKey.get(key) ?? []
    masks.push(effectMask)
    vectorsByKey.set(key, masks)
  })

  const expectedAliasGroupSize = (1 << factorColumnIds.length) / standardRuns
  if (
    vectorsByKey.size !== standardRuns ||
    [...vectorsByKey.values()].some((masks) => masks.length !== expectedAliasGroupSize)
  ) {
    throw new Error('Selected rows do not form a regular fractional factorial design.')
  }
  const designVectors = [...canonicalVectors.values()]
  for (let first = 0; first < designVectors.length; first += 1) {
    for (let second = first + 1; second < designVectors.length; second += 1) {
      const dotProduct = designVectors[first].reduce(
        (sum, value, index) => sum + value * designVectors[second][index],
        0,
      )
      if (dotProduct !== 0) {
        throw new Error('Selected rows do not form a regular orthogonal fractional design.')
      }
    }
  }

  const definingMasks = effectVectors.flatMap((vector, effectMask) =>
    effectMask > 0 && vector.every((value) => value === vector[0]) ? [effectMask] : [],
  )
  const resolution = Math.min(...definingMasks.map(populationCount))
  if (!Number.isFinite(resolution) || resolution < 3) {
    throw new Error('The selected design has no valid resolution of at least III.')
  }
  const definingRelation = definingMasks
    .sort((left, right) => populationCount(left) - populationCount(right) || left - right)
    .map((mask) => {
      const sign = effectVectors[mask][0] === 1 ? '' : '-'
      return `I = ${sign}${formatTerm(mask, names)}`
    })

  const responseMean =
    observations.reduce((sum, observation) => sum + observation.response, 0) / observations.length
  if (!Number.isFinite(responseMean)) {
    throw new Error('Response scale is too large for a stable contrast calculation.')
  }
  if (observations.every((observation) => observation.response === observations[0].response)) {
    throw new Error('Response must vary to screen the fractional design.')
  }
  const centeredResponses = observations.map((observation) => observation.response - responseMean)
  const responseSumSquares = centeredResponses.reduce((sum, value) => sum + value ** 2, 0)
  if (!Number.isFinite(responseSumSquares) || responseSumSquares === 0) {
    throw new Error('Response scale is too large for a stable contrast calculation.')
  }
  return {
    count: observations.length,
    factorCount: factorColumnIds.length,
    standardRuns,
    fractionLevel,
    replicates,
    resolution,
    responseName: responseColumn.name,
    definingRelation,
    mainEffects: factorColumnIds.map((_, factorIndex) => {
      const mask = 1 << factorIndex
      const vector = effectVectors[mask]
      const coefficient =
        centeredResponses.reduce(
          (sum, response, rowIndex) => sum + codedRows[rowIndex][factorIndex] * response,
          0,
        ) / observations.length
      if (!Number.isFinite(coefficient) || !Number.isFinite(2 * coefficient)) {
        throw new Error('Response scale is too large for a stable contrast calculation.')
      }
      const key = vector.map((value) => value * vector[0]).join(',')
      const aliasMasks = vectorsByKey.get(key) ?? []
      const aliases = aliasMasks
        .sort((left, right) => populationCount(left) - populationCount(right) || left - right)
        .map((aliasMask) => {
          const sign = effectVectors[aliasMask][0] * vector[0] === -1 ? '-' : ''
          return `${sign}${formatTerm(aliasMask, names)}`
        })
      return {
        factor: names[factorIndex],
        aliasEquation: aliases.join(' = '),
        coefficient,
        effect: 2 * coefficient,
      }
    }),
  }
}
