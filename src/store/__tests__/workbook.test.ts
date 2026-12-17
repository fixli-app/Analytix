import { beforeEach, describe, expect, it } from 'vitest'
import { useWorkbookStore, workbookDocument } from '../workbook'

describe('default workbook', () => {
  it('starts with one empty worksheet', () => {
    const state = useWorkbookStore.getState()

    expect(state.columns).toEqual([])
    expect(state.rows).toEqual([])
    expect(state.worksheets).toHaveLength(1)
    expect(state.worksheets[0].name).toBe('Worksheet 1')
    expect(state.worksheets[0].columns).toEqual([])
    expect(state.worksheets[0].rows).toEqual([])
  })
})

describe('workbook history and editing', () => {
  beforeEach(() => {
    useWorkbookStore.setState({
      columns: [{ id: 'C1', name: 'Value', type: 'numeric' }],
      rows: [{ C1: '1' }],
      activeCell: { row: 0, column: 0 },
      past: [],
      future: [],
    })
  })

  it('undoes and redoes cell edits', () => {
    useWorkbookStore.getState().setCell(0, 'C1', '2')
    expect(useWorkbookStore.getState().rows[0].C1).toBe('2')

    useWorkbookStore.getState().undo()
    expect(useWorkbookStore.getState().rows[0].C1).toBe('1')

    useWorkbookStore.getState().redo()
    expect(useWorkbookStore.getState().rows[0].C1).toBe('2')
  })

  it('uses an English default name for a new column', () => {
    useWorkbookStore.getState().addColumn()
    expect(useWorkbookStore.getState().columns[1]).toMatchObject({
      id: 'C2',
      name: 'Variable 2',
    })
    useWorkbookStore.getState().undo()
    expect(useWorkbookStore.getState().columns).toHaveLength(1)
  })

  it('pastes a rectangular range as one undoable change', () => {
    useWorkbookStore.getState().pasteCells(0, 0, [['3'], ['4']])
    expect(useWorkbookStore.getState().rows.map((row) => row.C1)).toEqual(['3', '4'])

    useWorkbookStore.getState().undo()
    expect(useWorkbookStore.getState().rows.map((row) => row.C1)).toEqual(['1'])
  })

  it('expands columns without losing pasted values and undoes and redoes the whole paste', () => {
    useWorkbookStore.getState().pasteCells(0, 0, [
      ['5', '12', 'hello'],
      ['6', '13', 'there'],
    ])
    let state = useWorkbookStore.getState()
    expect(state.columns.map((column) => column.type)).toEqual(['numeric', 'numeric', 'text'])
    expect(state.rows).toEqual([
      { C1: '5', C2: '12', C3: 'hello' },
      { C1: '6', C2: '13', C3: 'there' },
    ])
    state.undo()
    state = useWorkbookStore.getState()
    expect(state.columns).toHaveLength(1)
    expect(state.rows).toEqual([{ C1: '1' }])
    state.redo()
    expect(useWorkbookStore.getState().rows[1]).toEqual({ C1: '6', C2: '13', C3: 'there' })
  })

  it('pastes into an empty sheet and avoids colliding with existing column ids', () => {
    useWorkbookStore.setState({ columns: [], rows: [] })
    useWorkbookStore.getState().pasteCells(0, 0, [['3', 'label']])
    expect(useWorkbookStore.getState().columns.map((column) => column.type)).toEqual([
      'numeric',
      'text',
    ])
    useWorkbookStore.setState({
      columns: [{ id: 'C2', name: 'Existing', type: 'text' }],
      rows: [{ C2: 'old' }],
      past: [],
    })
    useWorkbookStore.getState().pasteCells(0, 0, [['new', 'next']])
    expect(useWorkbookStore.getState().columns.map((column) => column.id)).toEqual(['C2', 'C3'])
  })

  it('rejects an invalid paste range without changing the workbook or history', () => {
    expect(() => useWorkbookStore.getState().pasteCells(-1, 0, [['x']])).toThrow('Invalid')
    expect(useWorkbookStore.getState().rows).toEqual([{ C1: '1' }])
    expect(useWorkbookStore.getState().past).toHaveLength(0)
  })

  it('changes column type without altering data, and rejects incompatible values', () => {
    useWorkbookStore.getState().setColumnType('C1', 'text')
    expect(useWorkbookStore.getState().columns[0].type).toBe('text')
    expect(useWorkbookStore.getState().rows).toEqual([{ C1: '1' }])
    useWorkbookStore.getState().undo()
    expect(useWorkbookStore.getState().columns[0].type).toBe('numeric')
    useWorkbookStore.setState({
      columns: [{ id: 'C1', name: 'Value', type: 'text' }],
      rows: [{ C1: 'not a number' }],
      past: [],
    })
    expect(() => useWorkbookStore.getState().setColumnType('C1', 'numeric')).toThrow(
      '1 non-empty value',
    )
    expect(useWorkbookStore.getState().columns[0].type).toBe('text')
    expect(useWorkbookStore.getState().past).toHaveLength(0)
  })

  it('fills a selected cell pattern into an expanded rectangle as one undoable change', () => {
    useWorkbookStore.setState({
      columns: [
        { id: 'C1', name: 'A', type: 'numeric' },
        { id: 'C2', name: 'B', type: 'numeric' },
        { id: 'C3', name: 'C', type: 'numeric' },
        { id: 'C4', name: 'D', type: 'numeric' },
      ],
      rows: [
        { C1: '1', C2: '2', C3: '', C4: '' },
        { C1: '3', C2: '4', C3: '', C4: '' },
      ],
      past: [],
      future: [],
    })

    useWorkbookStore
      .getState()
      .fillCells(
        { firstRow: 0, lastRow: 1, firstColumn: 0, lastColumn: 1 },
        { lastRow: 3, lastColumn: 3 },
      )

    const { rows } = useWorkbookStore.getState()
    expect(rows.map((row) => [row.C1, row.C2])).toEqual([
      ['1', '2'],
      ['3', '4'],
      ['1', '2'],
      ['3', '4'],
    ])
    expect(rows.map((row) => [row.C3, row.C4])).toEqual([
      ['1', '2'],
      ['3', '4'],
      ['1', '2'],
      ['3', '4'],
    ])

    useWorkbookStore.getState().undo()
    expect(useWorkbookStore.getState().rows).toHaveLength(2)
  })

  it('keeps worksheet data separate while switching between sheets', () => {
    useWorkbookStore.setState({
      columns: [{ id: 'C1', name: 'Value', type: 'numeric' }],
      rows: [{ C1: '1' }],
      worksheets: [
        {
          id: 'first',
          name: 'First',
          columns: [{ id: 'C1', name: 'Value', type: 'numeric' }],
          rows: [{ C1: '1' }],
        },
      ],
      activeSheetId: 'first',
    })

    useWorkbookStore.getState().createWorksheet('Worksheet')
    const secondSheetId = useWorkbookStore.getState().activeSheetId
    useWorkbookStore.getState().setCell(0, 'C1', '2')
    useWorkbookStore.getState().activateWorksheet('first')

    expect(useWorkbookStore.getState().rows[0].C1).toBe('1')
    useWorkbookStore.getState().activateWorksheet(secondSheetId)
    expect(useWorkbookStore.getState().rows[0].C1).toBe('2')

    const saved = workbookDocument(useWorkbookStore.getState())
    expect(saved.activeSheetId).toBe(secondSheetId)
    expect(saved.sheets.find((worksheet) => worksheet.id === 'first')?.rows[0].C1).toBe('1')
    expect(saved.sheets.find((worksheet) => worksheet.id === secondSheetId)?.rows[0].C1).toBe('2')
  })

  it('restores legacy single-worksheet project data', () => {
    useWorkbookStore.getState().replaceWorkbook({
      columns: [{ id: 'C1', name: 'Legacy', type: 'text' }],
      rows: [{ C1: 'kept' }],
    })

    expect(useWorkbookStore.getState().worksheets).toHaveLength(1)
    expect(useWorkbookStore.getState().worksheets[0].name).toBe('Worksheet 1')
    expect(useWorkbookStore.getState().rows[0].C1).toBe('kept')
    expect(useWorkbookStore.getState().activeSheetId).toBe('worksheet-1')
  })

  it('renames worksheets and rejects blank or duplicate names', () => {
    useWorkbookStore.getState().createWorksheet('Worksheet')
    const worksheetId = useWorkbookStore.getState().activeSheetId

    expect(useWorkbookStore.getState().renameWorksheet(worksheetId, '  Review  ')).toBe(true)
    expect(
      useWorkbookStore.getState().worksheets.find((sheet) => sheet.id === worksheetId)?.name,
    ).toBe('Review')
    expect(useWorkbookStore.getState().renameWorksheet(worksheetId, '   ')).toBe(false)
    expect(useWorkbookStore.getState().renameWorksheet(worksheetId, 'Worksheet 1')).toBe(false)
  })

  it('deletes the active worksheet and activates its neighbor', () => {
    useWorkbookStore.setState({
      columns: [{ id: 'C1', name: 'Value', type: 'numeric' }],
      rows: [{ C1: '1' }],
      worksheets: [
        {
          id: 'first',
          name: 'First',
          columns: [{ id: 'C1', name: 'Value', type: 'numeric' }],
          rows: [{ C1: '1' }],
        },
      ],
      activeSheetId: 'first',
    })
    useWorkbookStore.getState().createWorksheet('Worksheet')
    const deletedId = useWorkbookStore.getState().activeSheetId
    useWorkbookStore.getState().setCell(0, 'C1', 'discarded')

    expect(useWorkbookStore.getState().deleteWorksheet(deletedId)).toBe(true)
    expect(useWorkbookStore.getState().activeSheetId).toBe('first')
    expect(useWorkbookStore.getState().rows[0].C1).toBe('1')
    expect(useWorkbookStore.getState().worksheets.map((sheet) => sheet.id)).toEqual(['first'])
  })

  it('does not allow deleting the last worksheet', () => {
    expect(useWorkbookStore.getState().deleteWorksheet('worksheet-1')).toBe(false)
    expect(useWorkbookStore.getState().worksheets).toHaveLength(1)
  })

  it('deletes a row and restores it with undo', () => {
    useWorkbookStore.setState({ rows: [{ C1: '1' }, { C1: '2' }] })
    useWorkbookStore.getState().deleteRow(0)
    expect(useWorkbookStore.getState().rows.map((row) => row.C1)).toEqual(['2'])

    useWorkbookStore.getState().undo()
    expect(useWorkbookStore.getState().rows.map((row) => row.C1)).toEqual(['1', '2'])
  })

  it('does not allow deleting the last column', () => {
    expect(useWorkbookStore.getState().deleteColumn('C1')).toBe(false)
    expect(useWorkbookStore.getState().columns).toHaveLength(1)
  })

  it('renames columns regardless of their data type', () => {
    useWorkbookStore.setState({
      columns: [
        { id: 'C1', name: 'Numeric', type: 'numeric' },
        { id: 'C2', name: 'Date', type: 'date' },
        { id: 'C3', name: 'Text', type: 'text' },
      ],
      rows: [],
    })

    useWorkbookStore.getState().renameColumn('C1', 'Measurement')
    useWorkbookStore.getState().renameColumn('C2', 'Recorded at')
    useWorkbookStore.getState().renameColumn('C3', 'Category')

    expect(useWorkbookStore.getState().columns.map((column) => column.name)).toEqual([
      'Measurement',
      'Recorded at',
      'Category',
    ])
  })

  it('deletes a column and restores it with undo', () => {
    useWorkbookStore.setState({
      columns: [
        { id: 'C1', name: 'A', type: 'numeric' },
        { id: 'C2', name: 'B', type: 'text' },
      ],
      rows: [{ C1: '1', C2: 'x' }],
    })
    expect(useWorkbookStore.getState().deleteColumn('C2')).toBe(true)
    expect(useWorkbookStore.getState().rows[0].C2).toBeUndefined()

    useWorkbookStore.getState().undo()
    expect(useWorkbookStore.getState().rows[0].C2).toBe('x')
  })

  it('replaces missing cells in one column and supports undo', () => {
    useWorkbookStore.setState({ rows: [{ C1: '1' }, { C1: '' }, {}] })
    useWorkbookStore.getState().replaceMissing('C1', '0')
    expect(useWorkbookStore.getState().rows.map((row) => row.C1)).toEqual(['1', '0', '0'])

    useWorkbookStore.getState().undo()
    expect(useWorkbookStore.getState().rows.map((row) => row.C1)).toEqual(['1', '', undefined])
  })

  it('handles a 500k-row replacement snapshot without indexing all state', () => {
    const columns = [{ id: 'C1', name: 'Index', type: 'numeric' as const }]
    const rows = Array.from({ length: 500_000 }, (_, index) => ({ C1: String(index) }))
    useWorkbookStore.getState().replaceData(columns, rows)
    const state = useWorkbookStore.getState()
    expect(state.rows.length).toBe(500_000)
    expect(state.rows[0].C1).toBe('0')
    expect(state.rows[499_999].C1).toBe('499999')
  })

  it('sorts numeric values in descending order', () => {
    useWorkbookStore.setState({ rows: [{ C1: '2' }, { C1: '10' }, { C1: '1' }] })
    useWorkbookStore.getState().sortByColumn('C1', 'descending')
    expect(useWorkbookStore.getState().rows.map((row) => row.C1)).toEqual(['10', '2', '1'])
  })

  it('keeps missing numeric values last in either sort direction', () => {
    for (const direction of ['ascending', 'descending'] as const) {
      useWorkbookStore.setState({ rows: [{ C1: '2' }, { C1: '' }, { C1: '10' }] })
      useWorkbookStore.getState().sortByColumn('C1', direction)
      expect(useWorkbookStore.getState().rows.map((row) => row.C1)).toEqual(
        direction === 'ascending' ? ['2', '10', ''] : ['10', '2', ''],
      )
    }
  })

  it('appends a derived numeric column as one undoable change', () => {
    const columnId = useWorkbookStore.getState().appendNumericColumn('Z(Value)', ['-1', '1'])
    expect(columnId).toBe('C2')
    expect(useWorkbookStore.getState().columns[1]).toEqual({
      id: 'C2',
      name: 'Z(Value)',
      type: 'numeric',
    })
    expect(useWorkbookStore.getState().rows[0][columnId]).toBe('-1')

    useWorkbookStore.getState().undo()
    expect(useWorkbookStore.getState().columns).toHaveLength(1)
  })

  it('extends existing rows when an appended column produces more values', () => {
    const columnId = useWorkbookStore
      .getState()
      .appendNumericColumn('Generated', ['1', '2', '3', '4', '5'])

    expect(useWorkbookStore.getState().rows).toHaveLength(5)
    expect(useWorkbookStore.getState().rows.map((row) => row[columnId])).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
    ])
    expect(useWorkbookStore.getState().rows.map((row) => row.C1)).toEqual(['1', '', '', '', ''])
  })

  it('appends typed columns and restores them with undo', () => {
    const columnId = useWorkbookStore
      .getState()
      .appendColumn('Measurement date', 'date', ['2026-03-04'])

    expect(useWorkbookStore.getState().columns[1]).toEqual({
      id: 'C2',
      name: 'Measurement date',
      type: 'date',
    })
    expect(useWorkbookStore.getState().rows[0][columnId]).toBe('2026-03-04')

    useWorkbookStore.getState().undo()
    expect(useWorkbookStore.getState().columns).toHaveLength(1)
  })
})
