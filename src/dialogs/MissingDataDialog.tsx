import { useEffect, useMemo, useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AlertTriangle, Check, X } from 'lucide-react'
import type { SheetColumn, SheetRow } from '../store/workbook'
import {
  analyzeMissingData,
  imputeAllMissingValues,
  imputeMissingValues,
  type MissingImputationMethod,
} from '../stats/missingData'

interface MissingDataDialogProps {
  open: boolean
  columns: SheetColumn[]
  rows: SheetRow[]
  onOpenChange: (open: boolean) => void
  onImpute: (columnId: string, values: string[]) => void
  onImputeBatch: (updates: { columnId: string; values: string[] }[], skipped: string[]) => void
}

export function MissingDataDialog({
  open,
  columns,
  rows,
  onOpenChange,
  onImpute,
  onImputeBatch,
}: MissingDataDialogProps) {
  const [selectedColumnId, setSelectedColumnId] = useState(columns[0]?.id ?? '')
  const [method, setMethod] = useState<MissingImputationMethod>('mean')
  const [constant, setConstant] = useState('')
  const [scope, setScope] = useState<'column' | 'all'>('column')
  const [error, setError] = useState('')

  const summary = useMemo(() => analyzeMissingData(rows, columns), [rows, columns])
  const selectedSummary = summary.columns.find((column) => column.columnId === selectedColumnId)

  useEffect(() => {
    if (!selectedColumnId && columns.length) {
      setSelectedColumnId(
        columns.find((column) => {
          return summary.columns.find((item) => item.columnId === column.id)?.missingCount > 0
        })?.id ?? columns[0].id,
      )
    }
  }, [columns, selectedColumnId, summary.columns])

  const preview = useMemo(() => {
    if (!selectedColumnId || !selectedSummary?.missingCount) return null
    try {
      const result = imputeMissingValues(rows, {
        columnId: selectedColumnId,
        method,
        constant,
      })
      const changes = rows
        .map((row, index) => ({
          row: index + 1,
          before: row[selectedColumnId] ?? '',
          after: result.values[index] ?? '',
        }))
        .filter((item) => item.before.trim() === '' || item.before.toUpperCase() === 'NA')
        .slice(0, 6)
      return { result, changes }
    } catch {
      return null
    }
  }, [constant, method, rows, selectedColumnId, selectedSummary])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!selectedColumnId) {
      setError('Choose a column.')
      return
    }
    try {
      if (scope === 'all') {
        const batch = imputeAllMissingValues(rows, columns, method, constant)
        onImputeBatch(
          batch.applied.map((result) => ({ columnId: result.columnId, values: result.values })),
          batch.skipped,
        )
        onOpenChange(false)
        return
      }
      const result = imputeMissingValues(rows, { columnId: selectedColumnId, method, constant })
      onImpute(result.columnId, result.values)
      onOpenChange(false)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Imputation could not be completed.')
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content missing-data-dialog">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">Missing data</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Diagnose missing patterns and fill one column with a local imputation method.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button className="icon-button" type="button" aria-label="Close missing data">
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>

          <div className="missing-data-summary">
            <div>
              <span>Rows</span>
              <strong>{summary.rowCount}</strong>
            </div>
            <div>
              <span>Complete cases</span>
              <strong>{summary.completeCaseCount}</strong>
              <small>{summary.completeCasePercent.toFixed(1)}%</small>
            </div>
            <div>
              <span>Missing columns</span>
              <strong>{summary.columns.filter((column) => column.missingCount > 0).length}</strong>
            </div>
          </div>

          <form onSubmit={submit}>
            <div className="missing-data-grid">
              <div className="missing-data-table">
                <div className="missing-data-table-head">
                  <span>Column</span>
                  <span>Valid</span>
                  <span>Missing</span>
                </div>
                {summary.columns.map((column) => (
                  <button
                    type="button"
                    key={column.columnId}
                    className={selectedColumnId === column.columnId ? 'active' : ''}
                    onClick={() => setSelectedColumnId(column.columnId)}
                  >
                    <strong>{column.name}</strong>
                    <span>{column.validCount}</span>
                    <span>
                      {column.missingCount} ({column.missingPercent.toFixed(1)}%)
                    </span>
                  </button>
                ))}
              </div>

              <div className="missing-data-controls">
                <fieldset className="missing-data-scope">
                  <legend>Apply scope</legend>
                  <div role="group">
                    <button
                      type="button"
                      className={scope === 'column' ? 'active' : ''}
                      aria-pressed={scope === 'column'}
                      onClick={() => setScope('column')}
                    >
                      Selected column
                    </button>
                    <button
                      type="button"
                      className={scope === 'all' ? 'active' : ''}
                      aria-pressed={scope === 'all'}
                      onClick={() => setScope('all')}
                    >
                      All missing columns
                    </button>
                  </div>
                </fieldset>
                <label className="dialog-field">
                  <span>Imputation method</span>
                  <select
                    value={method}
                    onChange={(event) => setMethod(event.target.value as MissingImputationMethod)}
                  >
                    <option value="mean">Mean</option>
                    <option value="median">Median</option>
                    <option value="mode">Mode</option>
                    <option value="constant">Constant</option>
                    <option value="forward">Forward fill</option>
                    <option value="backward">Backward fill</option>
                  </select>
                </label>
                {method === 'constant' && (
                  <label className="dialog-field">
                    <span>Replacement value</span>
                    <input value={constant} onChange={(event) => setConstant(event.target.value)} />
                  </label>
                )}
                {preview && (
                  <div className="missing-data-preview">
                    <strong>Preview · {preview.result.filledCount} values</strong>
                    {preview.changes.map((change) => (
                      <div key={change.row}>
                        <span>Row {change.row}</span>
                        <span className="missing-preview-old">{change.before || 'Missing'}</span>
                        <span aria-hidden="true">→</span>
                        <strong>{change.after}</strong>
                      </div>
                    ))}
                  </div>
                )}
                {selectedSummary && (
                  <div className="missing-data-selected">
                    <AlertTriangle size={15} />
                    <span>
                      <strong>{selectedSummary.name}</strong>
                      <small>
                        {selectedSummary.missingCount} missing values out of {summary.rowCount}
                      </small>
                    </span>
                  </div>
                )}
              </div>
            </div>

            {summary.associations.length > 0 && (
              <div className="missing-associations">
                <strong>Missingness associations</strong>
                <small>Exploratory pairwise pattern strength · not an MCAR test</small>
                {summary.associations.slice(0, 5).map((association) => {
                  const left = summary.columns.find(
                    (item) => item.columnId === association.columnId,
                  )?.name
                  const right = summary.columns.find(
                    (item) => item.columnId === association.pairedColumnId,
                  )?.name
                  return (
                    <div key={`${association.columnId}-${association.pairedColumnId}`}>
                      <span>
                        {left} + {right}
                      </span>
                      <strong>{association.coefficient.toFixed(2)}</strong>
                      <small>{association.strength}</small>
                    </div>
                  )
                })}
              </div>
            )}
            {summary.patterns.length > 0 && (
              <div className="missing-patterns">
                <strong>Most common patterns</strong>
                {summary.patterns.slice(0, 5).map((pattern) => (
                  <div key={pattern.key}>
                    <span>
                      {pattern.missingColumnIds.length
                        ? pattern.missingColumnIds.join(', ')
                        : 'Complete row'}
                    </span>
                    <small>
                      {pattern.count} rows · {pattern.percent.toFixed(1)}%
                    </small>
                  </div>
                ))}
              </div>
            )}

            {error && (
              <p className="dialog-error" role="alert">
                {error}
              </p>
            )}
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <button type="button" className="dialog-button secondary">
                  Cancel
                </button>
              </Dialog.Close>
              <button
                type="submit"
                className="dialog-button primary"
                disabled={
                  scope === 'all'
                    ? !summary.columns.some((column) => column.missingCount > 0)
                    : !selectedSummary?.missingCount
                }
              >
                <Check size={14} /> {scope === 'all' ? 'Apply to all columns' : 'Apply to column'}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
