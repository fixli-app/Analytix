export type MissingImputationMethod =
  'mean' | 'median' | 'mode' | 'constant' | 'forward' | 'backward'

export interface MissingColumnSummary {
  columnId: string
  name: string
  validCount: number
  missingCount: number
  missingPercent: number
}

export interface MissingPattern {
  key: string
  count: number
  percent: number
  missingColumnIds: string[]
}

export interface MissingAssociation {
  columnId: string
  pairedColumnId: string
  coefficient: number
  strength: 'weak' | 'moderate' | 'strong'
}

export interface MissingDataSummary {
  rowCount: number
  completeCaseCount: number
  completeCasePercent: number
  columns: MissingColumnSummary[]
  patterns: MissingPattern[]
  associations: MissingAssociation[]
}

export interface ImputationRequest {
  columnId: string
  method: MissingImputationMethod
  constant?: string
}

export interface BatchImputationResult {
  applied: ImputationResult[]
  skipped: string[]
  filledCount: number
}

export interface ImputationResult {
  columnId: string
  method: MissingImputationMethod
  filledCount: number
  values: string[]
}

export type MissingTable = ReadonlyArray<Record<string, string | null | undefined>>

function isMissing(value: string | null | undefined): boolean {
  if (value == null) return true
  const trimmed = value.trim()
  if (!trimmed) return true
  const upper = trimmed.toUpperCase()
  return (
    upper === 'NA' ||
    upper === 'N/A' ||
    upper === 'NULL' ||
    upper === 'UNDEFINED' ||
    upper === 'NAN' ||
    upper === 'INF' ||
    upper === '-INF'
  )
}

export function analyzeMissingData(
  rows: MissingTable,
  columns: readonly { id: string; name: string }[],
): MissingDataSummary {
  const columnSummaries = columns.map((column) => {
    const missingCount = rows.reduce((count, row) => count + (isMissing(row[column.id]) ? 1 : 0), 0)
    const validCount = rows.length - missingCount
    return {
      columnId: column.id,
      name: column.name,
      validCount,
      missingCount,
      missingPercent: rows.length ? (missingCount / rows.length) * 100 : 0,
    }
  })

  const completeCaseCount = rows.filter((row) =>
    columns.every((column) => !isMissing(row[column.id])),
  ).length

  const patternMap = new Map<string, MissingPattern>()
  rows.forEach((row) => {
    const missingColumnIds = columns
      .filter((column) => isMissing(row[column.id]))
      .map((column) => column.id)
    const key = missingColumnIds.join('|') || 'complete'
    const existing = patternMap.get(key)
    if (existing) {
      existing.count += 1
      existing.percent = (existing.count / rows.length) * 100
    } else {
      patternMap.set(key, {
        key,
        count: 1,
        percent: rows.length ? 100 / rows.length : 0,
        missingColumnIds,
      })
    }
  })

  const associations: MissingAssociation[] = []
  for (let left = 0; left < columns.length; left += 1) {
    for (let right = left + 1; right < columns.length; right += 1) {
      let a = 0
      let b = 0
      let c = 0
      let d = 0
      rows.forEach((row) => {
        const leftMissing = isMissing(row[columns[left].id])
        const rightMissing = isMissing(row[columns[right].id])
        if (leftMissing && rightMissing) a += 1
        else if (leftMissing && !rightMissing) b += 1
        else if (!leftMissing && rightMissing) c += 1
        else d += 1
      })
      const denominator = (a + b) * (c + d) * (a + c) * (b + d)
      const coefficient = denominator ? (a * d - b * c) / Math.sqrt(denominator) : 0
      const absolute = Math.abs(coefficient)
      associations.push({
        columnId: columns[left].id,
        pairedColumnId: columns[right].id,
        coefficient,
        strength: absolute >= 0.5 ? 'strong' : absolute >= 0.2 ? 'moderate' : 'weak',
      })
    }
  }

  return {
    rowCount: rows.length,
    completeCaseCount,
    completeCasePercent: rows.length ? (completeCaseCount / rows.length) * 100 : 0,
    columns: columnSummaries,
    patterns: [...patternMap.values()].sort((left, right) => right.count - left.count).slice(0, 12),
    associations: associations
      .sort((left, right) => Math.abs(right.coefficient) - Math.abs(left.coefficient))
      .slice(0, 8),
  }
}

export function imputeMissingValues(
  rows: MissingTable,
  request: ImputationRequest,
): ImputationResult {
  const source = rows.map((row) => {
    const value = row[request.columnId]
    return isMissing(value) ? '' : (value ?? '')
  })
  const nonMissing = source.filter((value) => value.trim() !== '')
  let constant = request.constant?.trim() ?? ''
  let filledCount = 0

  if (request.method === 'mean') {
    const numeric = nonMissing.map((value) => Number(value)).filter(Number.isFinite)
    if (!numeric.length) throw new Error('Mean imputation requires at least one numeric value.')
    constant = String(
      Number((numeric.reduce((sum, value) => sum + value, 0) / numeric.length).toFixed(12)),
    )
  }

  if (request.method === 'median') {
    const numeric = nonMissing
      .map((value) => Number(value))
      .filter(Number.isFinite)
      .sort((left, right) => left - right)
    if (!numeric.length) throw new Error('Median imputation requires at least one numeric value.')
    const middle = Math.floor(numeric.length / 2)
    const median =
      numeric.length % 2 ? numeric[middle] : (numeric[middle - 1] + numeric[middle]) / 2
    constant = String(median)
  }

  if (request.method === 'mode') {
    if (!nonMissing.length) throw new Error('Mode imputation requires at least one existing value.')
    const counts = new Map<string, number>()
    nonMissing.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1))
    constant = [...counts.entries()].sort(
      (left, right) => right[1] - left[1] || left[0].localeCompare(right[0]),
    )[0][0]
  }

  if (request.method === 'constant' && !constant) {
    throw new Error('Enter a constant value for replacement.')
  }

  const values = source.map((value, index) => {
    if (value.trim() !== '') return value
    filledCount += 1
    if (request.method === 'forward') {
      for (let prior = index - 1; prior >= 0; prior -= 1) {
        if (source[prior].trim() !== '') return source[prior]
      }
      return ''
    }
    if (request.method === 'backward') {
      for (let next = index + 1; next < source.length; next += 1) {
        if (source[next].trim() !== '') return source[next]
      }
      return ''
    }
    return constant
  })

  return { columnId: request.columnId, method: request.method, filledCount, values }
}

export function imputeAllMissingValues(
  rows: MissingTable,
  columns: readonly { id: string; name: string }[],
  method: MissingImputationMethod,
  constant?: string,
): BatchImputationResult {
  const applied: ImputationResult[] = []
  const skipped: string[] = []

  columns.forEach((column) => {
    const missingCount = rows.filter((row) => isMissing(row[column.id])).length
    if (missingCount === 0) return
    try {
      applied.push(imputeMissingValues(rows, { columnId: column.id, method, constant }))
    } catch {
      skipped.push(column.name)
    }
  })

  return {
    applied,
    skipped,
    filledCount: applied.reduce((sum, result) => sum + result.filledCount, 0),
  }
}
