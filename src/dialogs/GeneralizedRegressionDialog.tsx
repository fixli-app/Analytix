import { useEffect, useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { SheetColumn } from '../store/workbook'

interface GeneralizedRegressionDialogProps {
  open: boolean
  columns: SheetColumn[]
  initialResponse: string
  onOpenChange: (open: boolean) => void
  onSubmit: (
    mode: 'logistic' | 'poisson',
    responseId: string,
    predictorIds: string[],
    exposureId: string,
    alpha: number,
  ) => void
}

export function GeneralizedRegressionDialog({
  open,
  columns,
  initialResponse,
  onOpenChange,
  onSubmit,
}: GeneralizedRegressionDialogProps) {
  const [mode, setMode] = useState<'logistic' | 'poisson'>('logistic')
  const [responseId, setResponseId] = useState(initialResponse)
  const [predictorIds, setPredictorIds] = useState<string[]>([])
  const [exposureId, setExposureId] = useState('')
  const [alpha, setAlpha] = useState('0.05')
  const numericColumns = columns.filter((column) => column.type === 'numeric')
  const responseColumns =
    mode === 'logistic'
      ? columns.filter((column) => column.type === 'numeric' || column.type === 'text')
      : numericColumns

  useEffect(() => {
    if (mode !== 'logistic') return
    const binaryTextColumn = columns.find(
      (column) => column.type === 'text' && column.name.toLowerCase().includes('outcome'),
    )
    if (binaryTextColumn) setResponseId(binaryTextColumn.id)
  }, [columns, mode])

  function togglePredictor(id: string) {
    setPredictorIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(-12),
    )
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const significance = Number(alpha)
    if (
      !responseId ||
      predictorIds.length === 0 ||
      !Number.isFinite(significance) ||
      significance <= 0 ||
      significance >= 1
    )
      return
    onSubmit(mode, responseId, predictorIds, mode === 'poisson' ? exposureId : '', significance)
    onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">Generalized regression</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Fit logistic or Poisson regression models.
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
              <span>Model</span>
              <select
                value={mode}
                onChange={(event) => setMode(event.target.value as 'logistic' | 'poisson')}
              >
                <option value="logistic">Logistic regression</option>
                <option value="poisson">Poisson regression</option>
              </select>
            </label>
            <label className="dialog-field">
              <span>
                {mode === 'logistic' ? 'Binary response (0/1)' : 'Numeric count response'}
              </span>
              <select value={responseId} onChange={(event) => setResponseId(event.target.value)}>
                {responseColumns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
            </label>
            {mode === 'poisson' && (
              <label className="dialog-field">
                <span>Exposure column (optional)</span>
                <select value={exposureId} onChange={(event) => setExposureId(event.target.value)}>
                  <option value="">None / constant 1</option>
                  {numericColumns.map((column) => (
                    <option key={column.id} value={column.id}>
                      {column.id} · {column.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <fieldset className="dialog-field">
              <legend>Predictors</legend>
              <div className="dialog-grid">
                {numericColumns
                  .filter((column) => column.id !== responseId)
                  .map((column) => (
                    <label key={column.id}>
                      <input
                        type="checkbox"
                        checked={predictorIds.includes(column.id)}
                        onChange={() => togglePredictor(column.id)}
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
                disabled={!responseId || predictorIds.length === 0}
              >
                Fit model
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
