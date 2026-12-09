import { describe, expect, it } from 'vitest'
import type { SheetColumn, SheetRow } from '../../store/workbook'
import { getCellAddress, resolveCellFormula } from '../cellFormula'

const columns: SheetColumn[] = [
  { id: 'C1', name: 'Length', type: 'numeric' },
  { id: 'C2', name: 'Width', type: 'numeric' },
]
const rows: SheetRow[] = [
  { C1: '10', C2: '2' },
  { C1: '20', C2: '5' },
]

describe('cell formulas', () => {
  it('uses Excel-style addresses and arithmetic', () => {
    expect(resolveCellFormula('=A1+B1*2', { row: 0, columnIndex: 2, columns, rows })).toBe('14')
  })

  it('supports current-column C1 syntax in the active row', () => {
    expect(resolveCellFormula('=C1+C2', { row: 1, columnIndex: 2, columns, rows })).toBe('25')
  })

  it('supports ranges and functions', () => {
    expect(resolveCellFormula('=SUM(A1:A2)', { row: 0, columnIndex: 2, columns, rows })).toBe('30')
    expect(resolveCellFormula('=AVERAGE(A1:A2)', { row: 0, columnIndex: 2, columns, rows })).toBe(
      '15',
    )
  })

  it('supports IF and rounds values', () => {
    expect(
      resolveCellFormula('=IF(A1>15,ROUND(B1,1),0)', { row: 0, columnIndex: 2, columns, rows }),
    ).toBe('0')
  })

  it('returns stable error values for invalid formulas', () => {
    expect(resolveCellFormula('=1/0', { row: 0, columnIndex: 0, columns, rows })).toBe('#ERROR')
  })

  it('creates Excel-style active-cell addresses', () => {
    expect(getCellAddress({ row: 9, columnIndex: 26, columns, rows })).toBe('AA10')
  })
})
