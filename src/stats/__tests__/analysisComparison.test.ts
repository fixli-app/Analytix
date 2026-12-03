import { describe, expect, it } from 'vitest'
import {
  canCompareRecords,
  fingerprintSource,
  incompatibleComparisonReason,
  type AnalysisRecord,
} from '../analysisComparison'

const source = fingerprintSource(
  'sheet-1',
  'Worksheet 1',
  [0, 1, 2],
  [{ id: 'C1', name: 'Value', type: 'numeric' }],
  [{ C1: '1' }, { C1: '2' }, { C1: '3' }],
  1,
)

function record(id: string, overrides: Partial<AnalysisRecord> = {}): AnalysisRecord {
  return {
    id,
    kind: 'one-sample-t',
    title: 'One-sample t-test',
    columnName: 'Value',
    createdAt: '2026-12-03T10:00:00.000Z',
    source,
    result: { mean: 2 },
    status: 'success',
    ...overrides,
  }
}

describe('analysis comparison', () => {
  it('allows successful records from the same immutable source', () => {
    expect(canCompareRecords([record('a'), record('b')])).toBe(true)
    expect(incompatibleComparisonReason([record('a'), record('b')])).toBeNull()
  })

  it('rejects one result or different source snapshots', () => {
    expect(incompatibleComparisonReason([record('a')])).toBe('Select at least two analyses.')
    const different = fingerprintSource(
      'sheet-1',
      'Worksheet 1',
      [0, 1, 2, 3],
      [{ id: 'C1', name: 'Value', type: 'numeric' }],
      [{ C1: '1' }, { C1: '2' }, { C1: '3' }, { C1: '4' }],
      2,
    )
    expect(canCompareRecords([record('a'), record('b', { source: different })])).toBe(false)
  })

  it('rejects failed and errored records', () => {
    expect(
      incompatibleComparisonReason([
        record('a'),
        record('b', { status: 'error', error: 'Invalid' }),
      ]),
    ).toBe('Only completed analyses can be compared.')
  })

  it('changes source fingerprints when data or revision changes', () => {
    const changed = fingerprintSource(
      'sheet-1',
      'Worksheet 1',
      [0, 1, 2],
      [{ id: 'C1', name: 'Value', type: 'numeric' }],
      [{ C1: '10' }, { C1: '2' }, { C1: '3' }],
      1,
    )
    expect(changed.inputHash).not.toBe(source.inputHash)
  })
})
