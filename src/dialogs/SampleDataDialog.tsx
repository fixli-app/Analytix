import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Database, X } from 'lucide-react'
import type { SampleDataset } from '../utils/sampleDatasets'

interface SampleDataDialogProps {
  open: boolean
  datasets: SampleDataset[]
  language: string
  onOpenChange: (open: boolean) => void
  onLoad: (dataset: SampleDataset) => void
}

export function SampleDataDialog({
  open,
  datasets,
  language,
  onOpenChange,
  onLoad,
}: SampleDataDialogProps) {
  const [selectedId, setSelectedId] = useState(datasets[0]?.id ?? '')
  const selected = datasets.find((dataset) => dataset.id === selectedId) ?? datasets[0]
  const isSwedish = language === 'sv'

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">
                {isSwedish ? 'Exempeldata' : 'Sample datasets'}
              </Dialog.Title>
              <Dialog.Description className="dialog-description">
                {isSwedish
                  ? 'Ladda ett lokalt, reproducerbart exempel på arbetsbladet.'
                  : 'Load a local, reproducible example into the workbook.'}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button className="icon-button" type="button" aria-label="Close dialog">
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>
          <label className="dialog-field">
            <span>{isSwedish ? 'Datauppsättning' : 'Dataset'}</span>
            <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
              {datasets.map((dataset) => (
                <option key={dataset.id} value={dataset.id}>
                  {dataset.name}
                </option>
              ))}
            </select>
          </label>
          {selected && (
            <div className="session-entry">
              <p>{selected.description}</p>
              <small>
                {selected.rows.length} rows · {selected.columns.length} columns
              </small>
            </div>
          )}
          <div className="dialog-actions">
            <Dialog.Close asChild>
              <button className="dialog-button secondary" type="button">
                {isSwedish ? 'Avbryt' : 'Cancel'}
              </button>
            </Dialog.Close>
            <button
              className="dialog-button primary"
              type="button"
              disabled={!selected}
              onClick={() => {
                if (selected) onLoad(selected)
                onOpenChange(false)
              }}
            >
              <Database size={14} /> {isSwedish ? 'Ladda exempel' : 'Load dataset'}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
