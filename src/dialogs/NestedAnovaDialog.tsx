import { useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { SheetColumn } from '../store/workbook'

interface NestedAnovaDialogProps {
  open: boolean
  columns: SheetColumn[]
  onOpenChange: (open: boolean) => void
  onSubmit: (responseId: string, outerId: string, nestedId: string) => void
}

export function NestedAnovaDialog({
  open,
  columns,
  onOpenChange,
  onSubmit,
}: NestedAnovaDialogProps) {
  const numericColumns = columns.filter((column) => column.type === 'numeric')
  const textColumns = columns.filter((column) => column.type === 'text')
  const [responseId, setResponseId] = useState(numericColumns[0]?.id ?? '')
  const [outerId, setOuterId] = useState(textColumns[0]?.id ?? '')
  const [nestedId, setNestedId] = useState(textColumns[1]?.id ?? textColumns[0]?.id ?? '')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!responseId || !outerId || !nestedId || outerId === nestedId) return
    onSubmit(responseId, outerId, nestedId)
    onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">Nested ANOVA</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Fit a one-factor nested design with a numeric response.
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
              <span>Outer factor</span>
              <select value={outerId} onChange={(event) => setOuterId(event.target.value)}>
                {textColumns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="dialog-field">
              <span>Nested factor</span>
              <select value={nestedId} onChange={(event) => setNestedId(event.target.value)}>
                {textColumns.map((column) => (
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
                disabled={!responseId || !outerId || !nestedId || outerId === nestedId}
              >
                Run nested ANOVA
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
