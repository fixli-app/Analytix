import { useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { SheetColumn } from '../store/workbook'

interface CoxRegressionDialogProps {
  open: boolean
  columns: SheetColumn[]
  initialTimeColumn: string
  initialStatusColumn: string
  onOpenChange: (open: boolean) => void
  onSubmit: (timeId: string, statusId: string, predictorIds: string[], alpha: number) => void
}

export function CoxRegressionDialog({
  open,
  columns,
  initialTimeColumn,
  initialStatusColumn,
  onOpenChange,
  onSubmit,
}: CoxRegressionDialogProps) {
  const [timeId, setTimeId] = useState(initialTimeColumn)
  const [statusId, setStatusId] = useState(initialStatusColumn)
  const [predictorIds, setPredictorIds] = useState<string[]>([])
  const [alpha, setAlpha] = useState('0.05')
  const numericColumns = columns.filter((column) => column.type === 'numeric')

  function toggle(id: string) {
    setPredictorIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(-12),
    )
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const significance = Number(alpha)
    if (
      !timeId ||
      !statusId ||
      predictorIds.length === 0 ||
      !Number.isFinite(significance) ||
      significance <= 0 ||
      significance >= 1
    )
      return
    onSubmit(timeId, statusId, predictorIds, significance)
    onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">Cox proportional hazards</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Fit a Cox model for time-to-event data with censoring.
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
              <span>Survival time</span>
              <select value={timeId} onChange={(event) => setTimeId(event.target.value)}>
                {numericColumns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="dialog-field">
              <span>Event status (1=event, 0=censored)</span>
              <select value={statusId} onChange={(event) => setStatusId(event.target.value)}>
                {numericColumns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="dialog-field">
              <legend>Predictors</legend>
              <div className="dialog-grid">
                {numericColumns
                  .filter((column) => column.id !== timeId && column.id !== statusId)
                  .map((column) => (
                    <label key={column.id}>
                      <input
                        type="checkbox"
                        checked={predictorIds.includes(column.id)}
                        onChange={() => toggle(column.id)}
                      />{' '}
                      {column.id} · {column.name}
                    </label>
                  ))}
              </div>
            </fieldset>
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
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <button className="dialog-button secondary" type="button">
                  Cancel
                </button>
              </Dialog.Close>
              <button
                className="dialog-button primary"
                type="submit"
                disabled={!timeId || !statusId || predictorIds.length === 0}
              >
                Run Cox model
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
