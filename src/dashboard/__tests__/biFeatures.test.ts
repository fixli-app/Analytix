import { describe, expect, it } from 'vitest'
import {
  applyCategoryFilter,
  applyRowLevelSecurity,
  applyWhatIf,
  evaluateDashboardExpression,
  joinTablesByRelation,
  summarizeColumn,
  uniqueColumnValues,
} from '../biFeatures'

describe('dashboard BI feature kernel', () => {
  it('builds sorted slicer values and applies category selection', () => {
    const rows = [
      { C1: 'West', C2: '10' },
      { C1: 'East', C2: '20' },
      { C1: 'West', C2: '30' },
    ]
    expect(uniqueColumnValues(rows, 'C1')).toEqual(['East', 'West'])
    expect(applyCategoryFilter(rows, 'C1', ['West'])).toEqual([rows[0], rows[2]])
  })

  it('applies active row-level security roles as intersections', () => {
    const rows = [{ C1: 'West' }, { C1: 'East' }, { C1: 'North' }]
    expect(
      applyRowLevelSecurity(
        rows,
        [{ id: '1', role: 'Sales', columnId: 'C1', allowedValues: ['West', 'North'] }],
        ['Sales'],
      ),
    ).toEqual([rows[0], rows[2]])
    expect(applyRowLevelSecurity(rows, [], ['Sales'])).toHaveLength(3)
  })

  it('applies what-if percentage adjustments and supports basic measure expressions', () => {
    const parameter = {
      id: 'p1',
      name: 'Price change',
      value: 5,
      minimum: -20,
      maximum: 20,
      step: 1,
    }
    expect(applyWhatIf(100, parameter)).toBe(105)
    expect(evaluateDashboardExpression('10 * 2', {}, [])).toBe(20)
    expect(
      evaluateDashboardExpression('[Sales]', { C1: '42' }, [
        { id: 'C1', name: 'Sales', type: 'numeric' },
      ]),
    ).toBe(42)
  })

  it('joins related rows and summarizes numeric measures', () => {
    const left = [
      { C1: 'A', C2: '10' },
      { C1: 'B', C2: '20' },
    ]
    const right = [{ C1: 'A', C3: 'West' }]
    const relation = {
      id: 'r1',
      fromSheet: 'Sales',
      fromColumnId: 'C1',
      toSheet: 'Region',
      toColumnId: 'C1',
      cardinality: 'manyToOne' as const,
      crossFilterDirection: 'single' as const,
    }
    expect(joinTablesByRelation(left, right, relation)).toEqual([{ C1: 'A', C2: '10', C3: 'West' }])
    expect(summarizeColumn(left, 'C2', 'sum')).toBe(30)
  })
})
