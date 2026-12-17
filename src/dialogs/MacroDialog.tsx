import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Play, Save, Trash2, X } from 'lucide-react'
import type { MacroRecording } from '../utils/macros'

interface MacroDialogProps {
  open: boolean
  recording: boolean
  pending: boolean
  actionCount: number
  macros: MacroRecording[]
  onOpenChange: (open: boolean) => void
  onStart: (name: string) => void
  onStop: () => void
  onRun: (macro: MacroRecording) => void
  onDelete: (id: string) => void
  onExportRecording: () => void
  onImport: (file: File) => void
}

export function MacroDialog({
  open,
  recording,
  pending,
  actionCount,
  macros,
  onOpenChange,
  onStart,
  onStop,
  onRun,
  onDelete,
  onExportRecording,
  onImport,
}: MacroDialogProps) {
  const [name, setName] = useState('New macro')

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">Macros</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Record workbook actions and replay them on the current worksheet.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button className="icon-button" type="button" aria-label="Close dialog">
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>
          <label className="dialog-field">
            <span>Macro name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <div className="dialog-actions">
            {!recording ? (
              <button
                className="dialog-button primary"
                type="button"
                disabled={pending}
                onClick={() => onStart(name.trim() || 'New macro')}
              >
                Start recording
              </button>
            ) : (
              <button
                className="dialog-button primary"
                type="button"
                disabled={pending}
                onClick={onStop}
              >
                <Save size={14} /> Stop and save ({actionCount})
              </button>
            )}
            {actionCount > 0 && (
              <button className="dialog-button" type="button" onClick={onExportRecording}>
                Export recording (unencrypted)
              </button>
            )}
            <label className="dialog-button">
              Import macro
              <input
                type="file"
                accept=".json,application/json"
                disabled={pending}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (file) onImport(file)
                }}
              />
            </label>
          </div>
          <div className="macro-list">
            {macros.length === 0 ? (
              <p className="session-caption">No saved macros.</p>
            ) : (
              macros.map((macro) => (
                <div className="macro-row" key={macro.id}>
                  <div>
                    <strong>{macro.name}</strong>
                    <small>{macro.actions.length} actions</small>
                  </div>
                  <div>
                    <button
                      className="icon-button"
                      type="button"
                      aria-label={`Run ${macro.name}`}
                      onClick={() => onRun(macro)}
                    >
                      <Play size={14} />
                    </button>
                    <button
                      className="icon-button"
                      type="button"
                      aria-label={`Delete ${macro.name}`}
                      disabled={pending}
                      onClick={() => onDelete(macro.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
