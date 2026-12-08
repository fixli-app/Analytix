import { useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { SheetColumn } from '../store/workbook'

interface MultivariateDialogProps {
  open: boolean
  columns: SheetColumn[]
  onOpenChange: (open: boolean) => void
  onSubmit: (
    mode: 'pca' | 'kmeans' | 'factor' | 'hierarchical' | 'lda' | 'cronbach',
    selectedIds: string[],
    componentCount: number,
    clusterCount: number,
  ) => void
}

export function MultivariateDialog({
  open,
  columns,
  onOpenChange,
  onSubmit,
}: MultivariateDialogProps) {
  const [mode, setMode] = useState<
    'pca' | 'kmeans' | 'factor' | 'hierarchical' | 'lda' | 'cronbach'
  >('pca')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [componentCount, setComponentCount] = useState('2')
  const [clusterCount, setClusterCount] = useState('3')
  const numericColumns = columns.filter((column) => column.type === 'numeric')

  function toggle(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (selectedIds.length < 2) return
    onSubmit(mode, selectedIds, Number(componentCount), Number(clusterCount))
    onOpenChange(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">Multivariate analysis</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Run PCA or K-means clustering on selected numeric variables.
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
              <span>Method</span>
              <select
                value={mode}
                onChange={(event) =>
                  setMode(
                    event.target.value as
                      'pca' | 'kmeans' | 'factor' | 'hierarchical' | 'lda' | 'cronbach',
                  )
                }
              >
                <option value="pca">Principal components</option>
                <option value="kmeans">K-means clustering</option>
                <option value="factor">Factor analysis</option>
                <option value="hierarchical">Hierarchical clustering</option>
                <option value="lda">Linear discriminant analysis</option>
                <option value="cronbach">Cronbach alpha</option>
              </select>
            </label>
            <fieldset className="dialog-field">
              <legend>Variables</legend>
              <div className="dialog-grid">
                {numericColumns.map((column) => (
                  <label key={column.id}>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(column.id)}
                      onChange={() => toggle(column.id)}
                    />{' '}
                    {column.id} · {column.name}
                  </label>
                ))}
              </div>
            </fieldset>
            {mode === 'pca' || mode === 'factor' ? (
              <label className="dialog-field">
                <span>{mode === 'factor' ? 'Factor count' : 'Component count'}</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={componentCount}
                  onChange={(event) => setComponentCount(event.target.value)}
                />
              </label>
            ) : mode === 'kmeans' || mode === 'hierarchical' ? (
              <label className="dialog-field">
                <span>Cluster count</span>
                <input
                  type="number"
                  min="2"
                  step="1"
                  required
                  value={clusterCount}
                  onChange={(event) => setClusterCount(event.target.value)}
                />
              </label>
            ) : null}
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <button className="dialog-button secondary" type="button">
                  Cancel
                </button>
              </Dialog.Close>
              <button
                className="dialog-button primary"
                type="submit"
                disabled={selectedIds.length < 2}
              >
                Run analysis
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
