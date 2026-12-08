import { describe, expect, it } from 'vitest'
import { sampleDatasets } from '../sampleDatasets'

describe('sample datasets', () => {
  it('provides at least twenty named datasets with complete workbook snapshots', () => {
    const datasets = sampleDatasets()
    expect(datasets.length).toBeGreaterThanOrEqual(20)
    for (const dataset of datasets) {
      expect(dataset.id).not.toBe('')
      expect(dataset.columns.length).toBeGreaterThan(0)
      expect(dataset.rows.length).toBeGreaterThan(0)
      dataset.rows.forEach((row) => {
        dataset.columns.forEach((column) => expect(row[column.id]).toBeDefined())
      })
    }
  })

  it('returns independent copies', () => {
    const first = sampleDatasets()
    first[0].rows[0][first[0].columns[0].id] = 'changed'
    expect(sampleDatasets()[0].rows[0][sampleDatasets()[0].columns[0].id]).not.toBe('changed')
  })
})
