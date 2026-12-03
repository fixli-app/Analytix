import { useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { SheetColumn } from '../store/workbook'

interface OrdinalRegressionDialogProps {
  open: boolean
  columns: SheetColumn[]
  initialResponse: string
  initialPredictor: string
  onOpenChange: (open: boolean) => void
  onSubmit: (predictorId: string, outcomeId: string) => void
}

export function OrdinalRegressionDialog({
  open,
  columns,
  initialResponse,
  initialPredictor,
  onOpenChange,
  onSubmit,
}: OrdinalRegressionDialogProps) {
  const [outcomeId, setOutcomeId] = useState(initialResponse)
  const [predictorId, setPredictorId] = useState(initialPredictor)
  const textColumns = columns.filter((column) => column.type === 'text')
  const numericColumns = columns.filter((column) => column.type === 'numeric')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!predictorId || !outcomeId) return
    onSubmit(predictorId, outcomeId)
    onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">Ordinal logistic regression</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Fit a proportional-odds model for an ordered text outcome.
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
              <span>Ordered outcome</span>
              <select value={outcomeId} onChange={(event) => setOutcomeId(event.target.value)}>
                {textColumns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="dialog-field">
              <span>Numeric predictor</span>
              <select value={predictorId} onChange={(event) => setPredictorId(event.target.value)}>
                {numericColumns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <button className="dialog-button secondary" type="button">
                  Cancel
                </button>
              </Dialog.Close>
              <button
                className="dialog-button primary"
                type="submit"
                disabled={!predictorId || !outcomeId}
              >
                Fit ordinal model
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
