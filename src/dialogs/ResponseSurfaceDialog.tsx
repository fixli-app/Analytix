import { useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { SheetColumn } from '../store/workbook'

interface ResponseSurfaceDialogProps {
  open: boolean
  columns: SheetColumn[]
  onOpenChange: (open: boolean) => void
  onSubmit: (x1Id: string, x2Id: string, responseId: string) => void
}

export function ResponseSurfaceDialog({
  open,
  columns,
  onOpenChange,
  onSubmit,
}: ResponseSurfaceDialogProps) {
  const numericColumns = columns.filter((column) => column.type === 'numeric')
  const [x1Id, setX1Id] = useState(numericColumns[0]?.id ?? '')
  const [x2Id, setX2Id] = useState(numericColumns[1]?.id ?? '')
  const [responseId, setResponseId] = useState(numericColumns[2]?.id ?? numericColumns[0]?.id ?? '')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !x1Id ||
      !x2Id ||
      !responseId ||
      x1Id === x2Id ||
      x1Id === responseId ||
      x2Id === responseId
    )
      return
    onSubmit(x1Id, x2Id, responseId)
    onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">Response surface</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Fit a second-order surface for two numeric factors and one response.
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
              <span>Factor 1</span>
              <select value={x1Id} onChange={(event) => setX1Id(event.target.value)}>
                {numericColumns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="dialog-field">
              <span>Factor 2</span>
              <select value={x2Id} onChange={(event) => setX2Id(event.target.value)}>
                {numericColumns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
            </label>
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
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <button className="dialog-button secondary" type="button">
                  Cancel
                </button>
              </Dialog.Close>
              <button
                className="dialog-button primary"
                type="submit"
                disabled={numericColumns.length < 3}
              >
                Fit surface
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
