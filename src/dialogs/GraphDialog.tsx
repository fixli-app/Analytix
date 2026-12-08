import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { SheetColumn } from '../store/workbook'
import type { GraphBuilderKind } from '../charts/graphData'
import { QuickGuide } from '../components/QuickGuide'

export interface GraphSelection {
  kind: GraphBuilderKind
  valueColumnId?: string
  xColumnId?: string
  yColumnId?: string
  zColumnId?: string
  categoryColumnId?: string
}

interface GraphDialogProps {
  open: boolean
  initialColumn: string
  numericColumns: SheetColumn[]
  categoryColumns: SheetColumn[]
  language: string
  onOpenChange: (open: boolean) => void
  onSubmit: (selection: GraphSelection, addToDashboard: boolean) => void
}

const graphKinds: GraphBuilderKind[] = [
  'histogram',
  'boxplot',
  'individual',
  'scatter',
  'bar',
  'pareto',
  'ecdf',
  'normalQQ',
  'timeSeries',
  'line',
  'violin',
  'bubble',
  'scatter3d',
  'heatmap',
  'stackedColumn',
  'clusteredColumn',
  'stackedBar',
  'clusteredBar',
  'percentStackedColumn',
  'percentStackedBar',
  'area',
  'stackedArea',
  'percentStackedArea',
  'funnel',
  'waterfall',
  'pie',
  'doughnut',
  'gauge',
  'card',
  'table',
]

export function GraphDialog({
  open,
  initialColumn,
  numericColumns,
  categoryColumns,
  language,
  onOpenChange,
  onSubmit,
}: GraphDialogProps) {
  const [kind, setKind] = useState<GraphBuilderKind>('histogram')
  const [valueColumnId, setValueColumnId] = useState(initialColumn)
  const [xColumnId, setXColumnId] = useState(initialColumn)
  const [yColumnId, setYColumnId] = useState(numericColumns[1]?.id ?? initialColumn)
  const [zColumnId, setZColumnId] = useState(
    numericColumns[2]?.id ?? numericColumns[1]?.id ?? initialColumn,
  )
  const [categoryColumnId, setCategoryColumnId] = useState('')
  const isSwedish = language === 'sv'
  const selectedValueColumn = selectAvailable(valueColumnId, numericColumns)
  const selectedXColumn = selectAvailable(xColumnId, numericColumns)
  const selectedYColumn = selectAvailable(yColumnId, numericColumns)
  const selectedCategoryColumn = selectAvailable(categoryColumnId, categoryColumns)
  const selectedGroupColumn = categoryColumns.some((column) => column.id === categoryColumnId)
    ? categoryColumnId
    : ''
  const usesNumericValue = ![
    'scatter',
    'bubble',
    'bar',
    'pareto',
    'pie',
    'doughnut',
    'funnel',
    'stackedColumn',
    'clusteredColumn',
    'stackedBar',
    'clusteredBar',
    'percentStackedColumn',
    'percentStackedBar',
    'table',
  ].includes(kind)
  const usesCategory = [
    'boxplot',
    'individual',
    'violin',
    'pie',
    'doughnut',
    'funnel',
    'stackedColumn',
    'clusteredColumn',
    'stackedBar',
    'clusteredBar',
    'percentStackedColumn',
    'percentStackedBar',
  ].includes(kind)
  const canSubmit =
    kind === 'scatter3d'
      ? numericColumns.length >= 3
      : kind === 'scatter' || kind === 'bubble'
        ? numericColumns.length >= 2 && selectedXColumn !== selectedYColumn
        : kind === 'bar' ||
            kind === 'pareto' ||
            kind === 'pie' ||
            kind === 'doughnut' ||
            kind === 'funnel' ||
            kind === 'stackedColumn' ||
            kind === 'clusteredColumn' ||
            kind === 'stackedBar' ||
            kind === 'clusteredBar' ||
            kind === 'percentStackedColumn' ||
            kind === 'percentStackedBar'
          ? Boolean(selectedCategoryColumn)
          : Boolean(selectedValueColumn)

  function submitSelection(addToDashboard: boolean) {
    if (!canSubmit) return
    onSubmit(
      {
        kind,
        ...(usesNumericValue ? { valueColumnId: selectedValueColumn } : {}),
        ...(kind === 'scatter' || kind === 'bubble' || kind === 'scatter3d'
          ? { xColumnId: selectedXColumn, yColumnId: selectedYColumn }
          : {}),
        ...(kind === 'scatter3d' ? { zColumnId: zColumnId } : {}),
        ...(kind === 'bar' || kind === 'pareto' || usesCategory
          ? {
              categoryColumnId: usesCategory
                ? selectedGroupColumn || undefined
                : selectedCategoryColumn,
            }
          : {}),
      },
      addToDashboard,
    )
    if (!addToDashboard) onOpenChange(false)
  }

  function columnOptions(columns: SheetColumn[]) {
    return columns.map((column) => (
      <option value={column.id} key={column.id}>
        {column.id} · {column.name}
      </option>
    ))
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content graph-dialog">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">
                {isSwedish ? 'Skapa diagram' : 'Create graph'}
              </Dialog.Title>
              <Dialog.Description className="dialog-description">
                {isSwedish
                  ? 'Välj diagramtyp och variabler från arbetsbladet.'
                  : 'Choose a graph type and worksheet variables.'}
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
          <QuickGuide
            title="How to create a useful graph"
            summary="Choose a graph, select its variables, and add it to the workbook or dashboard."
            steps={[
              'Choose a graph type that matches your question.',
              'Select the numeric or category variables to plot.',
              'Create the graph, or choose Add and continue for several graphs.',
            ]}
            tips={[
              'Scatterplots need complete X and Y pairs.',
              'Bar and pie charts usually need a category column.',
            ]}
          />
          <form
            onSubmit={(event) => {
              event.preventDefault()
              submitSelection(false)
            }}
          >
            <label className="dialog-field">
              <span>{isSwedish ? 'Diagramtyp' : 'Graph type'}</span>
              <select
                value={kind}
                onChange={(event) => setKind(event.target.value as GraphBuilderKind)}
              >
                {graphKinds.map((graphKind) => (
                  <option value={graphKind} key={graphKind}>
                    {graphKindLabel(graphKind, isSwedish)}
                  </option>
                ))}
              </select>
            </label>
            {kind === 'scatter' || kind === 'bubble' || kind === 'scatter3d' ? (
              <>
                <label className="dialog-field">
                  <span>{isSwedish ? 'X-variabel' : 'X variable'}</span>
                  <select
                    value={selectedXColumn}
                    onChange={(event) => setXColumnId(event.target.value)}
                  >
                    {columnOptions(numericColumns)}
                  </select>
                </label>
                <label className="dialog-field">
                  <span>{isSwedish ? 'Y-variabel' : 'Y variable'}</span>
                  <select
                    value={selectedYColumn}
                    onChange={(event) => setYColumnId(event.target.value)}
                  >
                    {columnOptions(numericColumns)}
                  </select>
                </label>
                {kind === 'scatter3d' && (
                  <label className="dialog-field">
                    <span>{isSwedish ? 'Z-variabel' : 'Z variable'}</span>
                    <select
                      value={zColumnId}
                      onChange={(event) => setZColumnId(event.target.value)}
                    >
                      {columnOptions(numericColumns)}
                    </select>
                  </label>
                )}
              </>
            ) : usesNumericValue ? (
              <label className="dialog-field">
                <span>{isSwedish ? 'Numerisk variabel' : 'Numeric variable'}</span>
                <select
                  value={selectedValueColumn}
                  onChange={(event) => setValueColumnId(event.target.value)}
                >
                  {columnOptions(numericColumns)}
                </select>
              </label>
            ) : (
              <label className="dialog-field">
                <span>{isSwedish ? 'Kategorivariabel' : 'Category variable'}</span>
                <select
                  value={selectedGroupColumn}
                  onChange={(event) => setCategoryColumnId(event.target.value)}
                >
                  {columnOptions(categoryColumns)}
                </select>
              </label>
            )}
            {usesCategory && (
              <label className="dialog-field">
                <span>{isSwedish ? 'Gruppera efter (valfritt)' : 'Group by (optional)'}</span>
                <select
                  value={selectedCategoryColumn}
                  onChange={(event) => setCategoryColumnId(event.target.value)}
                >
                  <option value="">{isSwedish ? 'Ingen gruppering' : 'No grouping'}</option>
                  {columnOptions(categoryColumns)}
                </select>
              </label>
            )}
            <p className="session-caption">
              {isSwedish
                ? 'Saknade observationer utelämnas; diagram visar data men testar inte modellantaganden.'
                : 'Missing observations are omitted; charts display data but do not test model assumptions.'}
            </p>
            <div className="dialog-actions">
              <Dialog.Close asChild>
                <button className="dialog-button secondary" type="button">
                  {isSwedish ? 'Avbryt' : 'Cancel'}
                </button>
              </Dialog.Close>
              <button
                className="dialog-button secondary"
                type="button"
                disabled={!canSubmit}
                onClick={() => submitSelection(true)}
              >
                {isSwedish ? 'Lägg till och fortsätt' : 'Add and continue'}
              </button>
              <button className="dialog-button primary" type="submit" disabled={!canSubmit}>
                {isSwedish ? 'Skapa diagram' : 'Create graph'}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function selectAvailable(value: string, columns: SheetColumn[]): string {
  return columns.some((column) => column.id === value) ? value : (columns[0]?.id ?? '')
}

function graphKindLabel(kind: GraphBuilderKind, isSwedish: boolean): string {
  const labels: Record<GraphBuilderKind, [string, string]> = {
    histogram: ['Histogram', 'Histogram'],
    boxplot: ['Lådagram', 'Boxplot'],
    individual: ['Individvärdediagram', 'Individual value plot'],
    scatter: ['Punktdiagram', 'Scatterplot'],
    bar: ['Stapeldiagram', 'Bar chart'],
    pareto: ['Pareto', 'Pareto'],
    ecdf: ['Empirisk fördelningsfunktion', 'Empirical CDF'],
    normalQQ: ['Normal Q-Q-diagram', 'Normal Q-Q plot'],
    timeSeries: ['Tidsseriediagram', 'Time series plot'],
    line: ['Linjediagram', 'Line chart'],
    violin: ['Violinplot', 'Violin plot'],
    bubble: ['Bubbeldiagram', 'Bubble chart'],
    scatter3d: ['3D-punktdiagram', '3D scatterplot'],
    heatmap: ['Heatmap', 'Heatmap'],
    stackedColumn: ['Staplat kolumndiagram', 'Stacked column chart'],
    clusteredColumn: ['Grupperat kolumndiagram', 'Clustered column chart'],
    stackedBar: ['Staplat liggande stapeldiagram', 'Stacked bar chart'],
    clusteredBar: ['Grupperat liggande stapeldiagram', 'Clustered bar chart'],
    percentStackedColumn: ['100% staplat kolumndiagram', '100% stacked column chart'],
    percentStackedBar: ['100% staplat liggande stapeldiagram', '100% stacked bar chart'],
    area: ['Ytdiagram', 'Area chart'],
    stackedArea: ['Staplat ytdiagram', 'Stacked area chart'],
    percentStackedArea: ['100% staplat ytdiagram', '100% stacked area chart'],
    funnel: ['Trattdiagram', 'Funnel chart'],
    waterfall: ['Vattenfallsdiagram', 'Waterfall chart'],
    pie: ['Cirkeldiagram', 'Pie chart'],
    doughnut: ['Ringdiagram', 'Doughnut chart'],
    gauge: ['Mätare', 'Gauge'],
    card: ['Kort', 'Card'],
    table: ['Tabell', 'Table'],
  }
  return labels[kind][isSwedish ? 0 : 1]
}
