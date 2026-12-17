import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { original } from 'immer'

export interface SheetColumn {
  id: string
  name: string
  type: 'text' | 'numeric' | 'date'
}

export type SheetRow = Record<string, string>

export function inferColumnType(values: readonly string[]): SheetColumn['type'] {
  const present = values.filter((value) => value.trim() !== '')
  if (present.length > 0 && present.every((value) => Number.isFinite(Number(value))))
    return 'numeric'
  if (present.length > 0 && present.every((value) => !Number.isNaN(Date.parse(value))))
    return 'date'
  return 'text'
}

export interface WorkbookSnapshot {
  columns: SheetColumn[]
  rows: SheetRow[]
}

export interface WorksheetSnapshot extends WorkbookSnapshot {
  id: string
  name: string
}

export interface WorkbookDocument {
  version: 1
  activeSheetId: string
  sheets: WorksheetSnapshot[]
}

interface WorkbookState extends WorkbookSnapshot {
  worksheets: WorksheetSnapshot[]
  activeSheetId: string
  activeCell: { row: number; column: number }
  past: WorkbookSnapshot[]
  future: WorkbookSnapshot[]
  setActiveCell: (row: number, column: number) => void
  setCell: (row: number, columnId: string, value: string) => void
  pasteCells: (row: number, column: number, values: string[][]) => void
  fillCells: (
    source: { firstRow: number; lastRow: number; firstColumn: number; lastColumn: number },
    target: { lastRow: number; lastColumn: number },
  ) => void
  addRow: () => void
  insertRow: (rowIndex: number) => void
  addColumn: () => void
  appendNumericColumn: (name: string, values: readonly (string | null)[]) => string
  appendColumn: (
    name: string,
    type: SheetColumn['type'],
    values: readonly (string | null)[],
  ) => string
  deleteRow: (rowIndex: number) => void
  deleteColumn: (columnId: string) => boolean
  renameColumn: (columnId: string, name: string) => void
  setColumnType: (columnId: string, type: SheetColumn['type']) => void
  replaceMissing: (columnId: string, replacement: string) => void
  replaceColumnValues: (columnId: string, values: readonly string[]) => void
  replaceColumnValuesBatch: (
    updates: readonly { columnId: string; values: readonly string[] }[],
  ) => void
  replaceData: (columns: SheetColumn[], rows: SheetRow[]) => void
  createWorksheet: (name: string) => void
  renameWorksheet: (id: string, name: string) => boolean
  deleteWorksheet: (id: string) => boolean
  activateWorksheet: (id: string) => void
  replaceWorkbook: (workbook: WorkbookDocument | WorkbookSnapshot) => void
  sortByColumn: (columnId: string, direction?: 'ascending' | 'descending') => void
  undo: () => void
  redo: () => void
}

function snapshot(state: WorkbookSnapshot): WorkbookSnapshot {
  return {
    columns: state.columns.map((column) => ({ ...column })),
    rows: state.rows.map((row) => ({ ...row })),
  }
}

export const useWorkbookStore = create<WorkbookState>()(
  immer((set) => ({
    columns: [],
    rows: [],
    worksheets: [
      {
        id: 'worksheet-1',
        name: 'Worksheet 1',
        ...snapshot({ columns: [], rows: [] }),
      },
    ],
    activeSheetId: 'worksheet-1',
    activeCell: { row: 0, column: 0 },
    past: [],
    future: [],
    setActiveCell: (row, column) =>
      set((state) => {
        state.activeCell = { row, column }
      }),
    setCell: (row, columnId, value) =>
      set((state) => {
        state.past.push(snapshot(state))
        state.future = []
        if (!state.rows[row]) state.rows[row] = {}
        state.rows[row][columnId] = value
      }),
    pasteCells: (startRow, startColumn, values) =>
      set((state) => {
        if (
          !Number.isSafeInteger(startRow) ||
          startRow < 0 ||
          !Number.isSafeInteger(startColumn) ||
          startColumn < 0 ||
          values.length === 0 ||
          values.every((line) => line.length === 0)
        )
          throw new Error('Invalid paste range.')
        const width = values.reduce((maximum, line) => Math.max(maximum, line.length), 0)
        const previous = original(state)
        if (!previous) throw new Error('Could not create an undo snapshot.')
        state.past.push({ columns: previous.columns, rows: previous.rows })
        state.future = []
        const ids = new Set(state.columns.map((column) => column.id))
        let nextNumber = state.columns.length + 1
        while (state.columns.length < startColumn + width) {
          while (ids.has(`C${nextNumber}`)) nextNumber += 1
          const id = `C${nextNumber++}`
          ids.add(id)
          const offset = state.columns.length - startColumn
          const type = inferColumnType(values.map((line) => line[offset] ?? ''))
          state.columns.push({ id, name: `Variable ${state.columns.length + 1}`, type })
        }
        const columnIds = state.columns.map((column) => column.id)
        values.forEach((line, rowOffset) => {
          const rowIndex = startRow + rowOffset
          while (state.rows.length <= rowIndex) {
            state.rows.push({})
          }
          line.forEach((value, columnOffset) => {
            state.rows[rowIndex][columnIds[startColumn + columnOffset]] = value
          })
        })
      }),
    setColumnType: (columnId, type) =>
      set((state) => {
        const index = state.columns.findIndex((column) => column.id === columnId)
        if (index < 0) throw new Error('Column not found.')
        if (state.columns[index].type === type) return
        const previous = original(state)
        if (!previous) throw new Error('Could not create an undo snapshot.')
        const invalid = previous.rows.reduce((count, row) => {
          const value = row[columnId]?.trim() ?? ''
          if (!value || type === 'text') return count
          const valid =
            type === 'numeric' ? Number.isFinite(Number(value)) : !Number.isNaN(Date.parse(value))
          return count + (valid ? 0 : 1)
        }, 0)
        if (invalid > 0) {
          throw new Error(
            `${invalid} non-empty value${invalid === 1 ? '' : 's'} cannot be interpreted as ${type}. Correct them before changing the type.`,
          )
        }
        state.past.push({ columns: previous.columns, rows: previous.rows })
        state.future = []
        state.columns[index].type = type
      }),
    fillCells: (source, target) =>
      set((state) => {
        const lastRow = Math.max(source.lastRow, target.lastRow)
        const lastColumn = Math.max(source.lastColumn, target.lastColumn)
        const sourceHeight = source.lastRow - source.firstRow + 1
        const sourceWidth = source.lastColumn - source.firstColumn + 1
        if (sourceHeight < 1 || sourceWidth < 1 || state.columns.length === 0) return
        const needsFill = lastRow > source.lastRow || lastColumn > source.lastColumn
        if (!needsFill) return

        state.past.push(snapshot(state))
        state.future = []
        while (state.rows.length <= lastRow) {
          state.rows.push(Object.fromEntries(state.columns.map((column) => [column.id, ''])))
        }
        for (let rowIndex = source.firstRow; rowIndex <= lastRow; rowIndex += 1) {
          for (
            let columnIndex = source.firstColumn;
            columnIndex <= lastColumn && columnIndex < state.columns.length;
            columnIndex += 1
          ) {
            if (rowIndex <= source.lastRow && columnIndex <= source.lastColumn) continue
            const sourceRow = source.firstRow + ((rowIndex - source.firstRow) % sourceHeight)
            const sourceColumn =
              source.firstColumn + ((columnIndex - source.firstColumn) % sourceWidth)
            const columnId = state.columns[columnIndex].id
            const sourceColumnId = state.columns[sourceColumn].id
            state.rows[rowIndex][columnId] = state.rows[sourceRow]?.[sourceColumnId] ?? ''
          }
        }
        state.activeCell = { row: lastRow, column: Math.min(lastColumn, state.columns.length - 1) }
      }),
    addRow: () =>
      set((state) => {
        state.past.push(snapshot(state))
        state.future = []
        state.rows.push(Object.fromEntries(state.columns.map((column) => [column.id, ''])))
      }),
    insertRow: (rowIndex) =>
      set((state) => {
        state.past.push(snapshot(state))
        state.future = []
        const index = Math.max(0, Math.min(rowIndex, state.rows.length))
        state.rows.splice(
          index,
          0,
          Object.fromEntries(state.columns.map((column) => [column.id, ''])),
        )
        state.activeCell.row = index
      }),
    addColumn: () =>
      set((state) => {
        state.past.push(snapshot(state))
        state.future = []
        let nextNumber = state.columns.length + 1
        while (state.columns.some((column) => column.id === `C${nextNumber}`)) nextNumber += 1
        const id = `C${nextNumber}`
        state.columns.push({ id, name: `Variable ${state.columns.length + 1}`, type: 'numeric' })
        state.rows.forEach((row) => {
          row[id] = ''
        })
      }),
    appendNumericColumn: (name, values) => {
      let columnId = ''
      set((state) => {
        state.past.push(snapshot(state))
        state.future = []
        let nextNumber = state.columns.length + 1
        while (state.columns.some((column) => column.id === `C${nextNumber}`)) nextNumber += 1
        columnId = `C${nextNumber}`
        state.columns.push({ id: columnId, name, type: 'numeric' })
        while (state.rows.length < values.length) {
          state.rows.push(Object.fromEntries(state.columns.map((column) => [column.id, ''])))
        }
        state.rows.forEach((row, index) => {
          row[columnId] = values[index] ?? ''
        })
      })
      return columnId
    },
    appendColumn: (name, type, values) => {
      let columnId = ''
      set((state) => {
        state.past.push(snapshot(state))
        state.future = []
        let nextNumber = state.columns.length + 1
        while (state.columns.some((column) => column.id === `C${nextNumber}`)) nextNumber += 1
        columnId = `C${nextNumber}`
        state.columns.push({ id: columnId, name, type })
        while (state.rows.length < values.length) {
          state.rows.push(Object.fromEntries(state.columns.map((column) => [column.id, ''])))
        }
        state.rows.forEach((row, index) => {
          row[columnId] = values[index] ?? ''
        })
      })
      return columnId
    },
    deleteRow: (rowIndex) =>
      set((state) => {
        if (rowIndex < 0 || rowIndex >= state.rows.length) return
        state.past.push(snapshot(state))
        state.future = []
        state.rows.splice(rowIndex, 1)
        state.activeCell.row = Math.min(rowIndex, Math.max(state.rows.length - 1, 0))
      }),
    deleteColumn: (columnId) => {
      let deleted = false
      set((state) => {
        if (state.columns.length <= 1 || !state.columns.some((column) => column.id === columnId))
          return
        state.past.push(snapshot(state))
        state.future = []
        const columnIndex = state.columns.findIndex((column) => column.id === columnId)
        state.columns.splice(columnIndex, 1)
        state.rows.forEach((row) => {
          delete row[columnId]
        })
        state.activeCell.column = Math.min(columnIndex, state.columns.length - 1)
        deleted = true
      })
      return deleted
    },
    renameColumn: (columnId, name) =>
      set((state) => {
        state.past.push(snapshot(state))
        state.future = []
        const column = state.columns.find((item) => item.id === columnId)
        if (column) column.name = name
      }),
    replaceColumnValuesBatch: (updates) =>
      set((state) => {
        if (!updates.length) return
        state.past.push(snapshot(state))
        state.future = []
        updates.forEach((update) => {
          if (!state.columns.some((column) => column.id === update.columnId)) return
          state.rows.forEach((row, index) => {
            row[update.columnId] = update.values[index] ?? ''
          })
        })
      }),
    replaceColumnValues: (columnId, values) =>
      set((state) => {
        if (!state.columns.some((column) => column.id === columnId)) return
        state.past.push(snapshot(state))
        state.future = []
        state.rows.forEach((row, index) => {
          row[columnId] = values[index] ?? ''
        })
      }),
    replaceMissing: (columnId, replacement) =>
      set((state) => {
        if (!state.rows.some((row) => row[columnId] === '' || row[columnId] === undefined)) return
        state.past.push(snapshot(state))
        state.future = []
        state.rows.forEach((row) => {
          if (row[columnId] === '' || row[columnId] === undefined) row[columnId] = replacement
        })
      }),
    replaceData: (columns, rows) =>
      set((state) => {
        state.past.push(snapshot(state))
        state.future = []
        state.columns = columns
        state.rows = rows
        state.activeCell = { row: 0, column: 0 }
      }),
    createWorksheet: (name) =>
      set((state) => {
        const current = state.worksheets.find((worksheet) => worksheet.id === state.activeSheetId)
        if (current) {
          current.columns = state.columns.map((column) => ({ ...column }))
          current.rows = state.rows.map((row) => ({ ...row }))
        }
        let number = 1
        while (state.worksheets.some((worksheet) => worksheet.id === `worksheet-${number}`))
          number++
        const id = `worksheet-${number}`
        const columns = [{ id: 'C1', name: 'C1', type: 'numeric' as const }]
        const rows = [{ C1: '' }]
        state.worksheets.push({ id, name: `${name} ${number}`, columns, rows })
        state.activeSheetId = id
        state.columns = columns.map((column) => ({ ...column }))
        state.rows = rows.map((row) => ({ ...row }))
        state.activeCell = { row: 0, column: 0 }
        state.past = []
        state.future = []
      }),
    renameWorksheet: (id, name) => {
      let renamed = false
      const normalizedName = name.trim()
      set((state) => {
        const worksheet = state.worksheets.find((item) => item.id === id)
        if (
          !worksheet ||
          !normalizedName ||
          state.worksheets.some(
            (item) =>
              item.id !== id &&
              item.name.toLocaleLowerCase() === normalizedName.toLocaleLowerCase(),
          )
        ) {
          return
        }
        worksheet.name = normalizedName
        renamed = true
      })
      return renamed
    },
    deleteWorksheet: (id) => {
      let deleted = false
      set((state) => {
        if (state.worksheets.length <= 1) return
        const index = state.worksheets.findIndex((worksheet) => worksheet.id === id)
        if (index < 0) return
        state.worksheets.splice(index, 1)
        deleted = true
        if (id !== state.activeSheetId) return
        const nextWorksheet = state.worksheets[Math.min(index, state.worksheets.length - 1)]
        state.activeSheetId = nextWorksheet.id
        state.columns = nextWorksheet.columns.map((column) => ({ ...column }))
        state.rows = nextWorksheet.rows.map((row) => ({ ...row }))
        state.activeCell = { row: 0, column: 0 }
        state.past = []
        state.future = []
      })
      return deleted
    },
    activateWorksheet: (id) =>
      set((state) => {
        if (id === state.activeSheetId) return
        const target = state.worksheets.find((worksheet) => worksheet.id === id)
        if (!target) return
        const current = state.worksheets.find((worksheet) => worksheet.id === state.activeSheetId)
        if (current) {
          current.columns = state.columns.map((column) => ({ ...column }))
          current.rows = state.rows.map((row) => ({ ...row }))
        }
        state.activeSheetId = id
        state.columns = target.columns.map((column) => ({ ...column }))
        state.rows = target.rows.map((row) => ({ ...row }))
        state.activeCell = { row: 0, column: 0 }
        state.past = []
        state.future = []
      }),
    replaceWorkbook: (workbook) =>
      set((state) => {
        const sheets =
          'sheets' in workbook
            ? workbook.sheets.map((worksheet) => ({
                id: worksheet.id,
                name: worksheet.name,
                ...snapshot(worksheet),
              }))
            : [
                {
                  id: 'worksheet-1',
                  name: 'Worksheet 1',
                  ...snapshot(workbook),
                },
              ]
        const activeSheetId =
          'sheets' in workbook &&
          sheets.some((worksheet) => worksheet.id === workbook.activeSheetId)
            ? workbook.activeSheetId
            : sheets[0].id
        const activeWorksheet = sheets.find((worksheet) => worksheet.id === activeSheetId)!
        state.worksheets = sheets
        state.activeSheetId = activeSheetId
        state.columns = activeWorksheet.columns.map((column) => ({ ...column }))
        state.rows = activeWorksheet.rows.map((row) => ({ ...row }))
        state.activeCell = { row: 0, column: 0 }
        state.past = []
        state.future = []
      }),
    sortByColumn: (columnId, direction = 'ascending') =>
      set((state) => {
        state.past.push(snapshot(state))
        state.future = []
        const column = state.columns.find((item) => item.id === columnId)
        state.rows.sort((left, right) => {
          const a = left[columnId] ?? ''
          const b = right[columnId] ?? ''
          const aMissing = a.trim() === ''
          const bMissing = b.trim() === ''
          if (aMissing !== bMissing) return aMissing ? 1 : -1
          if (aMissing) return 0
          const comparison =
            column?.type === 'numeric' ? Number(a) - Number(b) : a.localeCompare(b, 'sv')
          return direction === 'ascending' ? comparison : -comparison
        })
      }),
    undo: () =>
      set((state) => {
        const previous = state.past.pop()
        if (!previous) return
        state.future.unshift(snapshot(state))
        state.columns = previous.columns
        state.rows = previous.rows
      }),
    redo: () =>
      set((state) => {
        const next = state.future.shift()
        if (!next) return
        state.past.push(snapshot(state))
        state.columns = next.columns
        state.rows = next.rows
      }),
  })),
)

export function workbookSnapshot(state: WorkbookSnapshot): WorkbookSnapshot {
  return snapshot(state)
}

export function workbookDocument(
  state: Pick<WorkbookState, 'worksheets' | 'activeSheetId' | 'columns' | 'rows'>,
): WorkbookDocument {
  const sheets = state.worksheets.map((worksheet) => ({
    id: worksheet.id,
    name: worksheet.name,
    ...snapshot(worksheet),
  }))
  const activeWorksheet = sheets.find((worksheet) => worksheet.id === state.activeSheetId)
  if (activeWorksheet) {
    activeWorksheet.columns = state.columns.map((column) => ({ ...column }))
    activeWorksheet.rows = state.rows.map((row) => ({ ...row }))
  }
  return { version: 1, activeSheetId: state.activeSheetId, sheets }
}
