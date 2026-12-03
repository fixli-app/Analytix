import { useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { SheetColumn } from '../store/workbook'
import type { EquivalenceMode } from '../stats/equivalence'

interface EquivalenceDialogProps {
  open: boolean
  initialColumn1: string
  initialColumn2: string
  columns: SheetColumn[]
  onOpenChange: (open: boolean) => void
  onSubmit: (
    mode: EquivalenceMode,
    columnId1: string,
    columnId2: string,
    referenceMean: number,
    lowerBound: number,
    upperBound: number,
    alpha: number,
  ) => void
}

export function EquivalenceDialog({
  open,
  initialColumn1,
  initialColumn2,
  columns,
  onOpenChange,
  onSubmit,
}: EquivalenceDialogProps) {
  const [mode, setMode] = useState<EquivalenceMode>('one-sample')
  const [columnId1, setColumnId1] = useState(initialColumn1)
  const [columnId2, setColumnId2] = useState(initialColumn2)
  const [referenceMean, setReferenceMean] = useState('0')
  const [lowerBound, setLowerBound] = useState('-1')
  const [upperBound, setUpperBound] = useState('1')
  const [alpha, setAlpha] = useState('0.05')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = [referenceMean, lowerBound, upperBound, alpha].map(Number)
    if (values.some((value) => !Number.isFinite(value))) return
    const [reference, lower, upper, significance] = values
    if (lower >= upper || significance <= 0 || significance >= 1) return
    onSubmit(mode, columnId1, columnId2, reference, lower, upper, significance)
    onOpenChange(false)
  }

  const numericColumns = columns.filter((column) => column.type === 'numeric')
  const requiresSecondColumn = mode !== 'one-sample'

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">Equivalence test (TOST)</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Test whether a mean or mean difference lies entirely within user-defined bounds.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button className="icon-button" type="button" aria-label="Close dialog">
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>
          <form onSubmit={submit}>
            <label className="dialog-field">
              <span>Test type</span>
              <select
                value={mode}
                onChange={(event) => setMode(event.target.value as EquivalenceMode)}
              >
                <option value="one-sample">One-sample</option>
                <option value="two-sample">Two-sample</option>
                <option value="paired">Paired</option>
              </select>
            </label>
            <label className="dialog-field">
              <span>{mode === 'one-sample' ? 'Measured column' : 'First column'}</span>
              <select value={columnId1} onChange={(event) => setColumnId1(event.target.value)}>
                {numericColumns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
            </label>
            {requiresSecondColumn && (
              <label className="dialog-field">
                <span>{mode === 'paired' ? 'Paired column' : 'Second column'}</span>
                <select value={columnId2} onChange={(event) => setColumnId2(event.target.value)}>
                  {numericColumns.map((column) => (
                    <option key={column.id} value={column.id}>
                      {column.id} · {column.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {mode === 'one-sample' && (
              <label className="dialog-field">
                <span>Reference mean</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={referenceMean}
                  onChange={(event) => setReferenceMean(event.target.value)}
                />
              </label>
            )}
            <div className="dialog-grid">
              <label className="dialog-field">
                <span>Lower equivalence bound</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={lowerBound}
                  onChange={(event) => setLowerBound(event.target.value)}
                />
              </label>
              <label className="dialog-field">
                <span>Upper equivalence bound</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={upperBound}
                  onChange={(event) => setUpperBound(event.target.value)}
                />
              </label>
              <label className="dialog-field">
                <span>Significance level (alpha)</span>
                <input
                  type="number"
                  min="0.0001"
                  max="0.9999"
                  step="any"
                  required
                  value={alpha}
                  onChange={(event) => setAlpha(event.target.value)}
                />
              </label>
            </div>
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <button className="dialog-button secondary" type="button">
                  Cancel
                </button>
              </Dialog.Close>
              <button
                className="dialog-button primary"
                type="submit"
                disabled={
                  !columnId1 || (requiresSecondColumn && (!columnId2 || columnId1 === columnId2))
                }
              >
                Run TOST
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
