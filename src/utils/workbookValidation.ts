import type {
  SheetColumn,
  WorkbookDocument,
  WorkbookSnapshot,
  WorksheetSnapshot,
} from '../store/workbook'

export function isWorkbookSnapshot(value: unknown): value is WorkbookSnapshot {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const candidate = value as Record<string, unknown>
  if (!Array.isArray(candidate.columns) || !Array.isArray(candidate.rows)) return false
  const columns = candidate.columns
  if (
    !columns.every(
      (column: unknown) =>
        !!column &&
        typeof column === 'object' &&
        !Array.isArray(column) &&
        typeof (column as SheetColumn).id === 'string' &&
        typeof (column as SheetColumn).name === 'string' &&
        ['text', 'numeric', 'date'].includes((column as SheetColumn).type),
    )
  )
    return false
  const ids = new Set((columns as SheetColumn[]).map((column) => column.id))
  return (
    ids.size === columns.length &&
    candidate.rows.every(
      (row: unknown) =>
        !!row &&
        typeof row === 'object' &&
        !Array.isArray(row) &&
        Object.entries(row).every(([id, cell]) => ids.has(id) && typeof cell === 'string'),
    )
  )
}

export function isWorkbookDocument(value: unknown): value is WorkbookDocument {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const candidate = value as Record<string, unknown>
  if (
    candidate.version !== 1 ||
    typeof candidate.activeSheetId !== 'string' ||
    !Array.isArray(candidate.sheets) ||
    !candidate.sheets.length
  )
    return false
  const sheets: unknown[] = candidate.sheets
  return (
    sheets.every(
      (sheet) =>
        !!sheet &&
        typeof sheet === 'object' &&
        typeof (sheet as WorksheetSnapshot).id === 'string' &&
        typeof (sheet as WorksheetSnapshot).name === 'string' &&
        isWorkbookSnapshot(sheet),
    ) &&
    sheets.some((sheet) => (sheet as WorksheetSnapshot).id === candidate.activeSheetId) &&
    new Set(sheets.map((sheet) => (sheet as WorksheetSnapshot).id)).size === sheets.length
  )
}
