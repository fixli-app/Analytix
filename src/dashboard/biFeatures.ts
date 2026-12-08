import type { SheetColumn, SheetRow } from '../store/workbook'

export interface DashboardRelation {
  id: string
  fromSheet: string
  fromColumnId: string
  toSheet: string
  toColumnId: string
  cardinality: 'manyToOne' | 'oneToMany' | 'manyToMany'
  crossFilterDirection: 'single' | 'both'
}

export interface RowLevelSecurityRule {
  id: string
  role: string
  columnId: string
  allowedValues: string[]
}

export interface WhatIfParameter {
  id: string
  name: string
  value: number
  minimum: number
  maximum: number
  step: number
}

export interface FieldParameter {
  id: string
  name: string
  columnIds: string[]
  selectedColumnId: string
}

export interface PerformanceSample {
  blockId: string
  label: string
  elapsedMs: number
}

export function uniqueColumnValues(rows: readonly SheetRow[], columnId: string): string[] {
  const values = new Set<string>()
  rows.forEach((row) => {
    const value = row[columnId]?.trim()
    if (value) values.add(value)
  })
  return [...values].sort((left, right) => left.localeCompare(right, 'sv'))
}

export function applyCategoryFilter(
  rows: readonly SheetRow[],
  columnId: string,
  selectedValues: readonly string[],
): SheetRow[] {
  if (selectedValues.length === 0) return [...rows]
  const allowed = new Set(selectedValues)
  return rows.filter((row) => allowed.has((row[columnId] ?? '').trim()))
}

export function applyRowLevelSecurity(
  rows: readonly SheetRow[],
  rules: readonly RowLevelSecurityRule[],
  activeRoles: readonly string[],
): SheetRow[] {
  if (rules.length === 0) return [...rows]
  const activeRules = rules.filter((rule) => activeRoles.includes(rule.role))
  if (activeRules.length === 0) return []
  return rows.filter((row) =>
    activeRules.every((rule) => {
      const value = (row[rule.columnId] ?? '').trim()
      return rule.allowedValues.includes(value)
    }),
  )
}

export function applyWhatIf(value: number, parameter: WhatIfParameter): number {
  return value * (1 + parameter.value / 100)
}

export function evaluateDashboardExpression(
  expression: string,
  row: SheetRow,
  columns: readonly SheetColumn[],
): number | string | null {
  const trimmed = expression.trim()
  if (!trimmed) return null

  const columnReference = /^\[([^\]]+)\]$/.exec(trimmed)
  if (columnReference) {
    const column = columns.find(
      (item) => item.name === columnReference[1] || item.id === columnReference[1],
    )
    if (!column) return null
    const raw = row[column.id]?.trim()
    if (!raw) return null
    const number = Number(raw.replace(',', '.'))
    return Number.isFinite(number) ? number : raw
  }

  const arithmetic =
    /^(-?(?:\d+(?:\.\d*)?|\.\d+))(\s*[+\-* /]\s*)(-?(?:\d+(?:\.\d*)?|\.\d+))$/.exec(trimmed)
  if (arithmetic) {
    const left = Number(arithmetic[1])
    const right = Number(arithmetic[3])
    if (arithmetic[2].includes('/') && right === 0) return null
    if (arithmetic[2].trim() === '+') return left + right
    if (arithmetic[2].trim() === '-') return left - right
    if (arithmetic[2].trim() === '*') return left * right
    if (arithmetic[2].trim() === '/') return left / right
  }

  if (/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed)) return Number(trimmed)
  return null
}

export function summarizeColumn(
  rows: readonly SheetRow[],
  columnId: string,
  measure: 'sum' | 'average' | 'count' | 'minimum' | 'maximum',
): number {
  const numeric = rows
    .map((row) => Number((row[columnId] ?? '').trim().replace(',', '.')))
    .filter((value) => Number.isFinite(value))
  if (measure === 'count') return numeric.length
  if (numeric.length === 0) return 0
  if (measure === 'sum') return numeric.reduce((sum, value) => sum + value, 0)
  if (measure === 'average') return numeric.reduce((sum, value) => sum + value, 0) / numeric.length
  if (measure === 'minimum') return Math.min(...numeric)
  return Math.max(...numeric)
}

export function joinTablesByRelation(
  leftRows: readonly SheetRow[],
  rightRows: readonly SheetRow[],
  relation: DashboardRelation,
): SheetRow[] {
  return leftRows.flatMap((left) => {
    const leftValue = (left[relation.fromColumnId] ?? '').trim()
    return rightRows
      .filter((right) => (right[relation.toColumnId] ?? '').trim() === leftValue)
      .map((right) => ({ ...left, ...right }))
  })
}
