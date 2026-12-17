import type { SheetColumn, SheetRow } from '../store/workbook'
import Papa from 'papaparse'

export interface CellPosition {
  row: number
  column: number
}

export function selectionBounds(anchor: CellPosition, focus: CellPosition) {
  return {
    firstRow: Math.min(anchor.row, focus.row),
    lastRow: Math.max(anchor.row, focus.row),
    firstColumn: Math.min(anchor.column, focus.column),
    lastColumn: Math.max(anchor.column, focus.column),
  }
}

export function selectionToTsv(
  rows: readonly SheetRow[],
  columns: readonly SheetColumn[],
  anchor: CellPosition,
  focus: CellPosition,
): string {
  if (rows.length === 0 || columns.length === 0) return ''
  const bounds = selectionBounds(anchor, focus)
  const selectedColumns = columns.slice(bounds.firstColumn, bounds.lastColumn + 1)
  function escape(value: string) {
    return /["\t\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
  }
  if (bounds.firstRow === bounds.lastRow && selectedColumns.length === 1) {
    const value = rows[bounds.firstRow]?.[selectedColumns[0].id] ?? ''
    return /[\t\r\n]/.test(value) ? escape(value) : value
  }
  return rows
    .slice(bounds.firstRow, bounds.lastRow + 1)
    .map((row) => selectedColumns.map((column) => escape(row[column.id] ?? '')).join('\t'))
    .join('\n')
}

export function parseClipboardTsv(text: string): string[][] {
  if (!/[\t\r\n]/.test(text)) return [[text]]
  const chunks: string[] = []
  let start = 0
  let quoted = false
  let fieldStart = true
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]
    if (quoted && character === '"' && text[index + 1] === '"') {
      index += 1
    } else if (character === '"' && (quoted || fieldStart)) {
      quoted = !quoted
      fieldStart = false
    } else if (!quoted && character === '\r') {
      chunks.push(text.slice(start, index), '\n')
      if (text[index + 1] === '\n') index += 1
      start = index + 1
      fieldStart = true
    } else if (!quoted && (character === '\n' || character === '\t')) {
      fieldStart = true
    } else {
      fieldStart = false
    }
  }
  chunks.push(text.slice(start))
  const parsed = Papa.parse<string[]>(chunks.join(''), {
    delimiter: '\t',
    newline: '\n',
    skipEmptyLines: false,
  })
  if (parsed.errors.length) throw new Error('Clipboard data contains invalid quoted fields.')
  if (/\r?\n$|\r$/.test(text)) parsed.data.pop()
  return parsed.data
}
