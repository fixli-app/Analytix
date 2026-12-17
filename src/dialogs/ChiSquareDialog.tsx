import { useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { SheetColumn, SheetRow } from '../store/workbook'
import { contingencyTable } from '../stats/contingencyTables'

interface ChiSquareDialogProps {
  open: boolean
  initialColumn1: string
  initialColumn2: string
  columns: SheetColumn[]
  rows: SheetRow[]
  language: string
  onOpenChange: (open: boolean) => void
  onSubmit: (
    columnId1: string,
    columnId2: string,
    alpha: number,
    mode: 'independence' | 'contingency',
  ) => void
}

export function ChiSquareDialog({
  open,
  initialColumn1,
  initialColumn2,
  columns,
  rows,
  language,
  onOpenChange,
  onSubmit,
}: ChiSquareDialogProps) {
  const [columnId1, setColumnId1] = useState(initialColumn1)
  const [columnId2, setColumnId2] = useState(initialColumn2)
  const [alpha, setAlpha] = useState('0.05')
  const [mode, setMode] = useState<'independence' | 'contingency'>('independence')
  const isSwedish = language === 'sv'

  const preview = (() => {
    if (!open || !columnId1 || !columnId2 || columnId1 === columnId2) return null
    try {
      return contingencyTable(
        rows.map((row) => row[columnId1]),
        rows.map((row) => row[columnId2]),
      )
    } catch {
      return null
    }
  })()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const significance = Number(alpha)
    if (!columnId1 || !columnId2 || columnId1 === columnId2 || !Number.isFinite(significance)) {
      return
    }
    onSubmit(columnId1, columnId2, significance, mode)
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
                {isSwedish
                  ? 'Korstabell och chi-två-test'
                  : 'Contingency table and chi-square test'}
              </Dialog.Title>
              <Dialog.Description className="dialog-description">
                {isSwedish
                  ? 'Testa om kategorierna i två kolumner är oberoende.'
                  : 'Test whether categories in two columns are independent.'}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                className="icon-button"
                type="button"
                aria-label={isSwedish ? 'Stäng dialog' : 'Close dialog'}
              >
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>
          <form onSubmit={submit}>
            <label className="dialog-field">
              <span>{isSwedish ? 'Läge' : 'Mode'}</span>
              <select
                value={mode}
                onChange={(event) => setMode(event.target.value as 'independence' | 'contingency')}
              >
                <option value="independence">Chi-square independence</option>
                <option value="contingency">Contingency table / residuals</option>
              </select>
            </label>
            {[columnId1, columnId2].map((columnId, index) => (
              <label className="dialog-field" key={index}>
                <span>
                  {isSwedish ? `Kategorikolumn ${index + 1}` : `Category column ${index + 1}`}
                </span>
                <select
                  value={columnId}
                  onChange={(event) =>
                    index === 0
                      ? setColumnId1(event.target.value)
                      : setColumnId2(event.target.value)
                  }
                >
                  {columns.map((column) => (
                    <option value={column.id} key={column.id}>
                      {column.id} · {column.name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            {preview && (
              <div className="chi-square-preview">
                <div>
                  <strong>Live preview</strong>
                  <span>{preview.grandTotal} complete observations</span>
                </div>
                <div className="chi-square-preview-grid">
                  <span />
                  {preview.columnLabels.map((label) => (
                    <strong key={label}>{label}</strong>
                  ))}
                  {preview.rowLabels.map((rowLabel) => (
                    <div className="chi-square-preview-row" key={rowLabel}>
                      <strong>{rowLabel}</strong>
                      {preview.columnLabels.map((columnLabel) => {
                        const cell = preview.cells.find(
                          (item) => item.row === rowLabel && item.column === columnLabel,
                        )
                        return (
                          <span key={columnLabel}>
                            <strong>{cell?.observed ?? 0}</strong>
                            <small>{((cell?.rowPercent ?? 0) * 100).toFixed(1)}%</small>
                          </span>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <label className="dialog-field">
              <span>{isSwedish ? 'Signifikansnivå (α)' : 'Significance level (α)'}</span>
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
                  {isSwedish ? 'Avbryt' : 'Cancel'}
                </button>
              </Dialog.Close>
              <button
                className="dialog-button primary"
                type="submit"
                disabled={columns.length < 2 || columnId1 === columnId2}
              >
                {isSwedish ? 'Kör test' : 'Run test'}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
