import { useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { SheetColumn } from '../store/workbook'

interface ManovaDialogProps {
  open: boolean
  columns: SheetColumn[]
  onOpenChange: (open: boolean) => void
  onSubmit: (groupId: string, responseIds: string[]) => void
}

export function ManovaDialog({ open, columns, onOpenChange, onSubmit }: ManovaDialogProps) {
  const textColumns = columns.filter((column) => column.type === 'text')
  const numericColumns = columns.filter((column) => column.type === 'numeric')
  const [groupId, setGroupId] = useState(textColumns[0]?.id ?? '')
  const [responseIds, setResponseIds] = useState<string[]>(
    numericColumns.slice(0, 2).map((column) => column.id),
  )

  function toggle(id: string) {
    setResponseIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(-12),
    )
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!groupId || responseIds.length < 2) return
    onSubmit(groupId, responseIds)
    onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">MANOVA</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Compare multiple numeric responses across group levels.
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
              <span>Group factor</span>
              <select value={groupId} onChange={(event) => setGroupId(event.target.value)}>
                {textColumns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="dialog-field">
              <legend>Response variables</legend>
              <div className="dialog-grid">
                {numericColumns.map((column) => (
                  <label key={column.id}>
                    <input
                      type="checkbox"
                      checked={responseIds.includes(column.id)}
                      onChange={() => toggle(column.id)}
                    />{' '}
                    {column.id} · {column.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <button className="dialog-button secondary" type="button">
                  Cancel
                </button>
              </Dialog.Close>
              <button
                className="dialog-button primary"
                type="submit"
                disabled={!groupId || responseIds.length < 2}
              >
                Run MANOVA
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
