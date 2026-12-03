import type { SheetColumn, SheetRow } from '../store/workbook'

export interface AnalysisSourceSnapshot {
  sheetId: string
  sheetName: string
  workbookRevision: number
  rowIndexes: number[]
  columns: SheetColumn[]
  rows: SheetRow[]
  inputHash: string
}

export interface AnalysisRecord {
  id: string
  kind: string
  title: string
  columnName: string
  createdAt: string
  source: AnalysisSourceSnapshot
  result: unknown
  status: 'success' | 'error'
  error?: string
}

export function fingerprintSource(
  sheetId: string,
  sheetName: string,
  rowIndexes: readonly number[],
  columns: readonly SheetColumn[],
  rows: readonly SheetRow[],
  revision: number,
): AnalysisSourceSnapshot {
  const selectedRows = rowIndexes.map((index) => ({ ...rows[index] })).filter(Boolean)
  const payload = JSON.stringify({ sheetId, rowIndexes, columns, rows: selectedRows, revision })
  let hash = 2166136261
  for (let index = 0; index < payload.length; index += 1) {
    hash ^= payload.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return {
    sheetId,
    sheetName,
    workbookRevision: revision,
    rowIndexes: [...rowIndexes],
    columns: columns.map((column) => ({ ...column })),
    rows: selectedRows,
    inputHash: `rev-${revision}-${(hash >>> 0).toString(16).padStart(8, '0')}`,
  }
}

export function canCompareRecords(records: readonly AnalysisRecord[]): boolean {
  if (records.length < 2) return false
  const source = records[0].source
  return records.every(
    (record) =>
      record.status === 'success' &&
      record.source.sheetId === source.sheetId &&
      record.source.inputHash === source.inputHash,
  )
}

export function incompatibleComparisonReason(records: readonly AnalysisRecord[]): string | null {
  if (records.length < 2) return 'Select at least two analyses.'
  if (records.some((record) => record.status !== 'success')) {
    return 'Only completed analyses can be compared.'
  }
  if (!canCompareRecords(records)) {
    return 'Analyses must use the same worksheet rows and columns.'
  }
  return null
}
