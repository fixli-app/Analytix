import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { SheetColumn } from '../store/workbook'

interface RyanJoinerDialogProps {
  open: boolean
  initialColumn: string
  columns: SheetColumn[]
  onOpenChange: (open: boolean) => void
  onSubmit: (columnId: string, alpha: number) => void
}

export function RyanJoinerDialog({
  open,
  initialColumn,
  columns,
  onOpenChange,
  onSubmit,
}: RyanJoinerDialogProps) {
  const [columnId, setColumnId] = useState(initialColumn)
  const [alpha, setAlpha] = useState('0.05')
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">Ryan-Joiner normality test</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Test normality using a probability plot correlation statistic.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button className="icon-button" type="button" aria-label="Close dialog">
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const significance = Number(alpha)
              if (
                columnId &&
                Number.isFinite(significance) &&
                significance > 0 &&
                significance < 1
              ) {
                onSubmit(columnId, significance)
                onOpenChange(false)
              }
            }}
          >
            <label className="dialog-field">
              <span>Numeric column</span>
              <select value={columnId} onChange={(event) => setColumnId(event.target.value)}>
                {columns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.id} · {column.name}
                  </option>
                ))}
              </select>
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
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <button className="dialog-button secondary" type="button">
                  Cancel
                </button>
              </Dialog.Close>
              <button className="dialog-button primary" type="submit" disabled={!columnId}>
                Run test
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
