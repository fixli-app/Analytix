import { describe, expect, it } from 'vitest'
import { analyzeMissingData, imputeAllMissingValues, imputeMissingValues } from '../missingData'

const columns = [
  { id: 'C1', name: 'Temperature' },
  { id: 'C2', name: 'Batch' },
]
const rows = [
  { C1: '10', C2: 'A' },
  { C1: '', C2: 'A' },
  { C1: '20', C2: '' },
  { C1: '30', C2: 'B' },
]

describe('missing data analysis', () => {
  it('summarizes complete cases and per-column missing values', () => {
    const summary = analyzeMissingData(rows, columns)
    expect(summary.rowCount).toBe(4)
    expect(summary.completeCaseCount).toBe(2)
    expect(summary.completeCasePercent).toBe(50)
    expect(summary.columns[0].missingCount).toBe(1)
    expect(summary.columns[1].missingCount).toBe(1)
  })

  it('reports pairwise missing-pattern associations', () => {
    const linkedRows = [
      { C1: '', C2: '' },
      { C1: '', C2: '' },
      { C1: '10', C2: 'A' },
      { C1: '20', C2: 'B' },
    ]
    const summary = analyzeMissingData(linkedRows, columns)
    expect(summary.associations).toHaveLength(1)
    expect(summary.associations[0].coefficient).toBe(1)
    expect(summary.associations[0].strength).toBe('strong')
  })

  it('detects missing-data patterns', () => {
    const summary = analyzeMissingData(rows, columns)
    expect(summary.patterns.some((pattern) => pattern.missingColumnIds.includes('C1'))).toBe(true)
  })

  it('imputes numeric mean and median', () => {
    expect(imputeMissingValues(rows, { columnId: 'C1', method: 'mean' }).values).toEqual([
      '10',
      '20',
      '20',
      '30',
    ])
    expect(imputeMissingValues(rows, { columnId: 'C1', method: 'median' }).filledCount).toBe(1)
  })

  it('recognizes common missing sentinels and NA values', () => {
    const sentinelRows = [
      { C1: 'NA', C2: 'A' },
      { C1: ' N/A ', C2: 'B' },
      { C1: 'NaN', C2: 'C' },
      { C1: '10', C2: 'D' },
    ]
    const summary = analyzeMissingData(sentinelRows, columns)
    expect(summary.columns[0].missingCount).toBe(3)
  })

  it('supports forward and backward fill without inventing leading/trailing values', () => {
    expect(imputeMissingValues(rows, { columnId: 'C1', method: 'forward' }).values).toEqual([
      '10',
      '10',
      '20',
      '30',
    ])
    expect(
      imputeMissingValues([{ C1: '' }, { C1: '20' }, { C1: '' }], {
        columnId: 'C1',
        method: 'backward',
      }).values,
    ).toEqual(['20', '20', ''])
  })

  it('supports constant and mode imputation', () => {
    expect(
      imputeMissingValues(rows, { columnId: 'C2', method: 'constant', constant: 'Unknown' }).values,
    ).toEqual(['A', 'A', 'Unknown', 'B'])
    expect(imputeMissingValues(rows, { columnId: 'C2', method: 'mode' }).values).toEqual([
      'A',
      'A',
      'A',
      'B',
    ])
  })

  it('imputes all compatible missing columns and reports skipped columns', () => {
    const batchRows = [
      { C1: '10', C2: 'A' },
      { C1: '', C2: '' },
      { C1: '20', C2: 'B' },
    ]
    const batch = imputeAllMissingValues(batchRows, columns, 'mean')
    expect(batch.applied).toHaveLength(1)
    expect(batch.applied[0].filledCount).toBe(1)
    expect(batch.filledCount).toBe(1)
    expect(batch.skipped).toEqual(['Batch'])
  })

  it('rejects invalid imputation requests', () => {
    expect(() => imputeMissingValues(rows, { columnId: 'C2', method: 'constant' })).toThrow()
  })
})
