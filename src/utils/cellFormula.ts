import type { SheetColumn, SheetRow } from '../store/workbook'

export interface CellFormulaContext {
  row: number
  columnIndex: number
  columns: readonly SheetColumn[]
  rows: readonly SheetRow[]
}

function columnLetters(index: number): string {
  let value = index + 1
  let letters = ''
  while (value > 0) {
    const remainder = (value - 1) % 26
    letters = String.fromCharCode(65 + remainder) + letters
    value = Math.floor((value - 1) / 26)
  }
  return letters
}

export function getCellAddress(context: CellFormulaContext): string {
  return `${columnLetters(context.columnIndex)}${context.row + 1}`
}

function parseNumber(value: string): number {
  const trimmed = value.trim()
  if (!trimmed) return 0
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : 0
}

function getColumnIndex(reference: string, columns: readonly SheetColumn[]): number | null {
  const exact = columns.findIndex((column) => column.id.toUpperCase() === reference.toUpperCase())
  if (exact >= 0) return exact

  let index = 0
  for (const character of reference.toUpperCase()) {
    if (character < 'A' || character > 'Z') return null
    index = index * 26 + character.charCodeAt(0) - 64
  }
  return index - 1
}

function getReferenceValue(reference: string, context: CellFormulaContext): number {
  const match = /^\$?([A-Za-z]+)\$?(\d+)$/.exec(reference)
  if (!match) return 0

  const letters = match[1]
  const row = Number(match[2]) - 1
  const exactColumn = context.columns.findIndex(
    (column) => column.id.toUpperCase() === `${letters}${match[2]}`.toUpperCase(),
  )
  const columnIndex = exactColumn >= 0 ? exactColumn : getColumnIndex(letters, context.columns)
  if (columnIndex === null || row < 0 || row >= context.rows.length) return 0
  return parseNumber(context.rows[row][context.columns[columnIndex].id] ?? '')
}

function splitArguments(source: string): string[] {
  const argumentsList: string[] = []
  let depth = 0
  let start = 0
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]
    if (character === '(') depth += 1
    if (character === ')') depth -= 1
    if (character === ',' && depth === 0) {
      argumentsList.push(source.slice(start, index))
      start = index + 1
    }
  }
  argumentsList.push(source.slice(start))
  return argumentsList
}

function evaluateArithmetic(expression: string): number {
  let position = 0

  function parseNumberOrParen(): number {
    const character = expression[position]
    if (character === '(') {
      position += 1
      const value = parseComparison()
      if (expression[position] === ')') position += 1
      return value
    }
    if (character === '+' || character === '-') {
      position += 1
      const value = parseNumberOrParen()
      return character === '-' ? -value : value
    }
    const start = position
    while (position < expression.length && /[0-9.]/.test(expression[position])) position += 1
    if (start === position) throw new Error('Invalid formula')
    const value = Number(expression.slice(start, position))
    if (!Number.isFinite(value)) throw new Error('Invalid formula')
    return value
  }

  function parsePower(): number {
    let value = parseNumberOrParen()
    while (expression[position] === '^') {
      position += 1
      value = Math.pow(value, parsePower())
    }
    return value
  }

  function parseTerm(): number {
    let value = parsePower()
    while (expression[position] === '*' || expression[position] === '/') {
      const operator = expression[position]
      position += 1
      const next = parsePower()
      if (operator === '/' && next === 0) throw new Error('Division by zero')
      value = operator === '*' ? value * next : value / next
    }
    return value
  }

  function parseAdditive(): number {
    let value = parseTerm()
    while (expression[position] === '+' || expression[position] === '-') {
      const operator = expression[position]
      position += 1
      const next = parseTerm()
      value = operator === '+' ? value + next : value - next
    }
    return value
  }

  function parseComparison(): number {
    const left = parseAdditive()
    const remaining = expression.slice(position)
    const match = /^(>=|<=|<>|!=|=|>|<)/.exec(remaining)
    if (!match) return left
    position += match[1].length
    const right = parseAdditive()
    switch (match[1]) {
      case '>=':
        return left >= right ? 1 : 0
      case '<=':
        return left <= right ? 1 : 0
      case '<>':
      case '!=':
        return left !== right ? 1 : 0
      case '=':
        return left === right ? 1 : 0
      case '>':
        return left > right ? 1 : 0
      case '<':
        return left < right ? 1 : 0
      default:
        return left
    }
  }

  const result = parseComparison()
  if (expression.slice(position).trim()) throw new Error('Invalid formula')
  return result
}

function replaceRanges(expression: string, context: CellFormulaContext): string {
  return expression.replace(
    /\$?([A-Za-z]+)\$?(\d+):\$?([A-Za-z]+)\$?(\d+)/g,
    (_range, startLetters, startRow, endLetters, endRow) => {
      if (startLetters.toUpperCase() !== endLetters.toUpperCase()) {
        const startColumn = getColumnIndex(startLetters, context.columns)
        const endColumn = getColumnIndex(endLetters, context.columns)
        if (startColumn === null || endColumn === null) return '0'
        const values: number[] = []
        for (let row = Number(startRow) - 1; row <= Number(endRow) - 1; row += 1) {
          for (
            let column = Math.min(startColumn, endColumn);
            column <= Math.max(startColumn, endColumn);
            column += 1
          ) {
            if (row >= 0 && row < context.rows.length) {
              values.push(parseNumber(context.rows[row][context.columns[column].id] ?? ''))
            }
          }
        }
        return values.join(',')
      }

      const columnIndex = getColumnIndex(startLetters, context.columns)
      if (columnIndex === null) return '0'
      const values: number[] = []
      for (let row = Number(startRow) - 1; row <= Number(endRow) - 1; row += 1) {
        if (row >= 0 && row < context.rows.length) {
          values.push(parseNumber(context.rows[row][context.columns[columnIndex].id] ?? ''))
        }
      }
      return values.join(',')
    },
  )
}

function replaceReferences(expression: string, context: CellFormulaContext): string {
  return expression.replace(/\$?([A-Za-z]+)(?:\$?(\d+))/g, (reference) => {
    const exactColumnId = context.columns.findIndex(
      (column) => column.id.toUpperCase() === reference.replace('$', '').toUpperCase(),
    )
    if (exactColumnId >= 0) {
      return String(
        parseNumber(context.rows[context.row]?.[context.columns[exactColumnId].id] ?? ''),
      )
    }
    return String(getReferenceValue(reference, context))
  })
}

function evaluateFunctions(expression: string, context: CellFormulaContext): number {
  let result = expression.replace(/\b(PI|E)\b/gi, (constant) =>
    constant.toUpperCase() === 'PI' ? String(Math.PI) : String(Math.E),
  )

  for (let depth = 0; depth < 24; depth += 1) {
    const functionMatch = /([A-Za-z][A-Za-z0]*)\(([^()]*)\)/.exec(result)
    if (!functionMatch) break
    const full = functionMatch[0]
    const name = functionMatch[1].toUpperCase()
    const rawArguments = splitArguments(functionMatch[2])

    if (name === 'IF') {
      if (rawArguments.length !== 3) throw new Error('IF requires 3 arguments')
      const condition = evaluateExpression(rawArguments[0], context)
      result = result.replace(
        full,
        condition !== 0 ? rawArguments[1].trim() : rawArguments[2].trim(),
      )
      continue
    }

    const values = rawArguments
      .map((argument) => {
        const rangeMatch = /^\$?[A-Za-z]+\$?\d+:\$?[A-Za-z]+\$?\d+$/.exec(argument.trim())
        if (rangeMatch) {
          const rangeExpression = replaceRanges(argument.trim(), context)
          return rangeExpression.split(',').map(parseNumber)
        }
        const withReferences = replaceReferences(argument.trim(), context)
        return [evaluateArithmetic(withReferences)]
      })
      .flat()

    let replacement: number
    switch (name) {
      case 'SUM':
        replacement = values.reduce((sum, value) => sum + value, 0)
        break
      case 'AVERAGE':
      case 'AVG':
        replacement = values.length
          ? values.reduce((sum, value) => sum + value, 0) / values.length
          : 0
        break
      case 'MIN':
        replacement = values.length ? Math.min(...values) : 0
        break
      case 'MAX':
        replacement = values.length ? Math.max(...values) : 0
        break
      case 'COUNT':
        replacement = values.filter((value) => Number.isFinite(value)).length
        break
      case 'ROUND': {
        const base = values[0] ?? 0
        const digits = Math.round(values[1] ?? 0)
        const factor = Math.pow(10, digits)
        replacement = Math.round((base + Number.EPSILON) * factor) / factor
        break
      }
      case 'ABS':
        replacement = Math.abs(values[0] ?? 0)
        break
      case 'SQRT':
        replacement = Math.sqrt(values[0] ?? 0)
        break
      case 'AND':
        replacement = values.every((value) => value !== 0) ? 1 : 0
        break
      case 'OR':
        replacement = values.some((value) => value !== 0) ? 1 : 0
        break
      case 'NOT':
        replacement = values[0] === 0 ? 1 : 0
        break
      default:
        throw new Error(`Unknown function ${name}`)
    }
    result = result.replace(full, String(replacement))
  }

  return evaluateArithmetic(result)
}

function evaluateExpression(expression: string, context: CellFormulaContext): number {
  let normalized = expression.trim()
  if (normalized.startsWith('=')) normalized = normalized.slice(1)

  normalized = replaceRanges(normalized, context)
  normalized = replaceReferences(normalized, context)
  normalized = normalized.replace(/\bTRUE\b/gi, '1').replace(/\bFALSE\b/gi, '0')

  return evaluateFunctions(normalized, context)
}

export function resolveCellFormula(value: string, context: CellFormulaContext): string {
  if (!value.startsWith('=')) return value
  try {
    const evaluated = evaluateExpression(value, context)
    if (!Number.isFinite(evaluated)) return '#VALUE!'
    return Number.isInteger(evaluated)
      ? String(evaluated)
      : String(Number(evaluated.toPrecision(12)))
  } catch {
    return '#ERROR'
  }
}

export function isCellFormula(value: string): boolean {
  return value.trim().startsWith('=')
}
