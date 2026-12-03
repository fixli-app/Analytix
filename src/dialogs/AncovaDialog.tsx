import { useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { SheetColumn } from '../store/workbook'

interface AncovaDialogProps {
  open: boolean
  columns: SheetColumn[]
  onOpenChange: (open: boolean) => void
  onSubmit: (responseId: string, groupId: string, covariateId: string) => void
}

export function AncovaDialog({ open, columns, onOpenChange, onSubmit }: AncovaDialogProps) {
  const numericColumns = columns.filter((column) => column.type === 'numeric')
  const textColumns = columns.filter((column) => column.type === 'text')
  const [responseId, setResponseId] = useState(numericColumns[0]?.id ?? '')
  const [groupId, setGroupId] = useState(textColumns[0]?.id ?? '')
  const [covariateId, setCovariateId] = useState(
    numericColumns[1]?.id ?? numericColumns[0]?.id ?? '',
  )

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!responseId || !groupId || !covariateId || responseId === covariateId) return
    onSubmit(responseId, groupId, covariateId)
    onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">ANCOVA</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Compare group means while adjusting for a numeric covariate.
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
              <span>Group factor</span>
              <select value={groupId} onChange={(event) => setGroupId(event.target.value)}>
                {textColumns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="dialog-field">
              <span>Numeric covariate</span>
              <select value={covariateId} onChange={(event) => setCovariateId(event.target.value)}>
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
                disabled={!responseId || !groupId || !covariateId || responseId === covariateId}
              >
                Run ANCOVA
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
