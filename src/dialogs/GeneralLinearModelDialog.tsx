import { useEffect, useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { SheetColumn } from '../store/workbook'

interface GeneralLinearModelDialogProps {
  open: boolean
  columns: SheetColumn[]
  language: string
  onOpenChange: (open: boolean) => void
  onSubmit: (
    responseId: string,
    factor1Id: string,
    factor2Id: string | undefined,
    covariateId: string | undefined,
    alpha: number,
  ) => void
}

export function GeneralLinearModelDialog({
  open,
  columns,
  language,
  onOpenChange,
  onSubmit,
}: GeneralLinearModelDialogProps) {
  const numericColumns = columns.filter((column) => column.type === 'numeric')
  const categoryColumns = columns.filter((column) => column.type === 'text')
  const [responseId, setResponseId] = useState(numericColumns[0]?.id ?? '')
  const [factor1Id, setFactor1Id] = useState(categoryColumns[0]?.id ?? '')
  const [factor2Id, setFactor2Id] = useState('')
  const [covariateId, setCovariateId] = useState('')
  const [alpha, setAlpha] = useState('0.05')
  const isSwedish = language === 'sv'

  useEffect(() => {
    if (!open) return
    setResponseId(numericColumns[0]?.id ?? '')
    setFactor1Id(categoryColumns[0]?.id ?? '')
    setFactor2Id('')
    setCovariateId('')
    setAlpha('0.05')
  }, [categoryColumns, numericColumns, open])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const significance = Number(alpha)
    if (
      !responseId ||
      !factor1Id ||
      !Number.isFinite(significance) ||
      significance <= 0 ||
      significance >= 1
    )
      return
    onSubmit(responseId, factor1Id, factor2Id || undefined, covariateId || undefined, significance)
    onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">
                {isSwedish ? 'Generell linjär modell' : 'General linear model'}
              </Dialog.Title>
              <Dialog.Description className="dialog-description">
                {isSwedish
                  ? 'Obalanserad GLM med Type III-extra-squares-tester.'
                  : 'Unbalanced fixed-factor GLM with Type III extra-sums-of-squares tests.'}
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
              <span>Response</span>
              <select value={responseId} onChange={(event) => setResponseId(event.target.value)}>
                {numericColumns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="dialog-field">
              <span>Factor 1</span>
              <select value={factor1Id} onChange={(event) => setFactor1Id(event.target.value)}>
                {categoryColumns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="dialog-field">
              <span>Factor 2 (optional)</span>
              <select value={factor2Id} onChange={(event) => setFactor2Id(event.target.value)}>
                <option value="">None</option>
                {categoryColumns
                  .filter((column) => column.id !== factor1Id)
                  .map((column) => (
                    <option key={column.id} value={column.id}>
                      {column.id} · {column.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="dialog-field">
              <span>Covariate (optional)</span>
              <select value={covariateId} onChange={(event) => setCovariateId(event.target.value)}>
                <option value="">None</option>
                {numericColumns
                  .filter((column) => column.id !== responseId)
                  .map((column) => (
                    <option key={column.id} value={column.id}>
                      {column.id} · {column.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="dialog-field">
              <span>Alpha</span>
              <input
                type="number"
                min="0.0001"
                max="0.9999"
                step="any"
                value={alpha}
                onChange={(event) => setAlpha(event.target.value)}
                required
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
                disabled={!responseId || !factor1Id}
              >
                Run GLM
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
