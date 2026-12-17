import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  ArrowDown,
  ArrowUp,
  AlignCenter,
  BarChart3,
  Copy,
  Download,
  Grid3X3,
  GripVertical,
  LineChart,
  Palette,
  Plus,
  Printer,
  Trash2,
  Type,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react'
import { GraphPlot } from '../charts/GraphPlot'
import type { GraphModel } from '../charts/graphData'
import type { SheetColumn, SheetRow } from '../store/workbook'
import { QuickGuide } from '../components/QuickGuide'
import { protectStorageKey } from '../utils/localStorageStatus'
import { failedLocalDraft, useCoordinatedLocalAutosave } from '../utils/useCoordinatedLocalAutosave'
import {
  evaluateDashboardExpression,
  uniqueColumnValues,
  type DashboardRelation,
  type RowLevelSecurityRule,
} from '../dashboard/biFeatures'

export interface DashboardGraphSource {
  id: string
  label: string
  graph: GraphModel
}

export type DashboardBlockLayout = 'compact' | 'standard' | 'wide'

export interface DashboardBlockPosition {
  x: number
  y: number
  width: number
  height: number
}

export type DashboardBlock =
  | {
      id: string
      kind: 'chart'
      title: string
      graph: GraphModel
      layout?: DashboardBlockLayout
      position?: DashboardBlockPosition
      chartColor?: string
      drillLevels?: string[]
      drillLevel?: number
    }
  | {
      id: string
      kind: 'comparison'
      title: string
      graphs: GraphModel[]
      layout?: DashboardBlockLayout
      position?: DashboardBlockPosition
    }
  | {
      id: string
      kind: 'text'
      title: string
      text: string
      layout?: DashboardBlockLayout
      position?: DashboardBlockPosition
    }
  | {
      id: string
      kind: 'slicer'
      title: string
      columnId: string
      selectedValues: string[]
      position?: DashboardBlockPosition
      layout?: DashboardBlockLayout
    }
  | {
      id: string
      kind: 'whatIf'
      title: string
      parameterName: string
      value: number
      minimum: number
      maximum: number
      step: number
      position?: DashboardBlockPosition
      layout?: DashboardBlockLayout
    }
  | {
      id: string
      kind: 'fieldParameter'
      title: string
      columnIds: string[]
      selectedColumnId: string
      position?: DashboardBlockPosition
      layout?: DashboardBlockLayout
    }

interface DashboardDialogProps {
  open: boolean
  graphs: DashboardGraphSource[]
  blocks: DashboardBlock[]
  language: string
  theme: 'light' | 'dark'
  onBlocksChange: (blocks: DashboardBlock[]) => void
  onOpenChange: (open: boolean) => void
  onCreateGraph: () => void
  columns: SheetColumn[]
  rows: SheetRow[]
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function DashboardDialog({
  open,
  graphs,
  blocks,
  language,
  theme,
  onBlocksChange,
  onOpenChange,
  onCreateGraph,
  columns,
  rows,
}: DashboardDialogProps) {
  const [initialModel] = useState(() => {
    const empty = { measures: [], relations: [], rlsRules: [], mobileLayout: false }
    try {
      const revision = localStorage.getItem('meanstat-dashboard-model')
      const draft = failedLocalDraft('meanstat-dashboard-model')
      const saved = JSON.parse((draft ? draft.value : revision) ?? '{}') as {
        measures?: { name: string; expression: string }[]
        relations?: DashboardRelation[]
        rlsRules?: RowLevelSecurityRule[]
        mobileLayout?: boolean
      }
      if (
        !saved ||
        typeof saved !== 'object' ||
        Array.isArray(saved) ||
        (saved.measures !== undefined && !Array.isArray(saved.measures)) ||
        (saved.relations !== undefined && !Array.isArray(saved.relations)) ||
        (saved.rlsRules !== undefined && !Array.isArray(saved.rlsRules)) ||
        (saved.mobileLayout !== undefined && typeof saved.mobileLayout !== 'boolean')
      )
        throw new Error('Invalid dashboard model.')
      return {
        revision: draft ? draft.revision : revision,
        measures: saved.measures ?? [],
        relations: saved.relations ?? [],
        rlsRules: saved.rlsRules ?? [],
        mobileLayout: saved.mobileLayout ?? false,
      }
    } catch {
      protectStorageKey(
        'meanstat-dashboard-model',
        'Could not read the dashboard model. Existing data was not overwritten.',
      )
      return { revision: null, ...empty }
    }
  })
  const [selectedGraphId, setSelectedGraphId] = useState('')
  const [comparisonGraphIds, setComparisonGraphIds] = useState<string[]>([])
  const [graphQuery, setGraphQuery] = useState('')
  const [removedBlock, setRemovedBlock] = useState<DashboardBlock | null>(null)
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null)
  const [dragOverBlockId, setDragOverBlockId] = useState<string | null>(null)
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)
  const [canvasZoom, setCanvasZoom] = useState(100)
  const [snapToGrid, setSnapToGrid] = useState(true)
  const [activeFormatTab, setActiveFormatTab] = useState<'visual' | 'format' | 'model'>('visual')
  const [measureName, setMeasureName] = useState('Net measure')
  const [measureExpression, setMeasureExpression] = useState('[Sales] * 1.1')
  const [measures, setMeasures] = useState(initialModel.measures)
  const [relations, setRelations] = useState(initialModel.relations)
  const [rlsRules, setRlsRules] = useState(initialModel.rlsRules)
  const [rlsRole, setRlsRole] = useState('Sales')
  const [mobileLayout, setMobileLayout] = useState(initialModel.mobileLayout)
  const [performanceMs, setPerformanceMs] = useState(0)
  const [crossFilterValues, setCrossFilterValues] = useState<string[]>([])
  const canvasRef = useRef<HTMLDivElement>(null)
  const moveRef = useRef<{
    blockId: string
    mode: 'move' | 'resize'
    startX: number
    startY: number
    position: DashboardBlockPosition
  } | null>(null)
  const isSwedish = language === 'sv'

  useCoordinatedLocalAutosave(
    'meanstat-dashboard-model',
    initialModel.revision,
    JSON.stringify({ measures, relations, rlsRules, mobileLayout }),
  )

  useEffect(() => {
    const started = performance.now()
    void blocks.length
    setPerformanceMs(performance.now() - started)
  }, [blocks, crossFilterValues, mobileLayout])

  useEffect(() => {
    setComparisonGraphIds((current) =>
      current.filter((id) => graphs.some((source) => source.id === id)),
    )
  }, [graphs])

  useEffect(() => {
    if (!graphs.some((source) => source.id === selectedGraphId)) {
      setSelectedGraphId(graphs[0]?.id ?? '')
    }
  }, [graphs, selectedGraphId])

  function updateBlock(id: string, patch: Partial<DashboardBlock>) {
    onBlocksChange(
      blocks.map((block) => (block.id === id ? ({ ...block, ...patch } as DashboardBlock) : block)),
    )
  }

  function addChart() {
    const source = graphs.find((item) => item.id === selectedGraphId)
    if (!source) return
    const snapshot = structuredClone(source.graph)
    delete snapshot.stableKey
    onBlocksChange([
      ...blocks,
      {
        id: newId(),
        kind: 'chart',
        title: source.graph.title,
        graph: snapshot,
        layout: 'standard',
        position: defaultPosition(blocks.length),
      },
    ])
  }

  function addSlicer() {
    const column =
      columns.find((item) => item.type === 'text' || item.type === 'date') ?? columns[0]
    if (!column) return
    onBlocksChange([
      ...blocks,
      {
        id: newId(),
        kind: 'slicer',
        title: column.name,
        columnId: column.id,
        selectedValues: [],
        layout: 'compact',
        position: defaultPosition(blocks.length),
      },
    ])
  }

  function addFieldParameter() {
    if (columns.length === 0) return
    onBlocksChange([
      ...blocks,
      {
        id: newId(),
        kind: 'fieldParameter',
        title: 'Field parameter',
        columnIds: columns.map((column) => column.id),
        selectedColumnId: columns[0].id,
        layout: 'compact',
        position: defaultPosition(blocks.length),
      },
    ])
  }

  function addWhatIf() {
    onBlocksChange([
      ...blocks,
      {
        id: newId(),
        kind: 'whatIf',
        title: 'What-if',
        parameterName: 'Change %',
        value: 0,
        minimum: -50,
        maximum: 50,
        step: 5,
        layout: 'compact',
        position: defaultPosition(blocks.length),
      },
    ])
  }

  function addText() {
    onBlocksChange([
      ...blocks,
      {
        id: newId(),
        kind: 'text',
        title: '',
        text: '',
        layout: 'compact',
        position: defaultPosition(blocks.length),
      },
    ])
  }

  function toggleComparisonGraph(id: string) {
    setComparisonGraphIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(-6),
    )
  }

  function addComparison() {
    const comparisonGraphs = comparisonGraphIds
      .map((id) => graphs.find((source) => source.id === id)?.graph)
      .filter((graph): graph is GraphModel => Boolean(graph))
      .map((graph) => {
        const snapshot = structuredClone(graph)
        delete snapshot.stableKey
        return snapshot
      })
    if (comparisonGraphs.length < 2) return
    onBlocksChange([
      ...blocks,
      {
        id: newId(),
        kind: 'comparison',
        title: 'Analysis comparison',
        graphs: comparisonGraphs,
        layout: 'wide',
        position: defaultPosition(blocks.length),
      },
    ])
    setComparisonGraphIds([])
  }

  function removeBlock(block: DashboardBlock) {
    setRemovedBlock(block)
    onBlocksChange(blocks.filter((item) => item.id !== block.id))
  }

  function undoRemove() {
    if (!removedBlock) return
    onBlocksChange([...blocks, removedBlock])
    setRemovedBlock(null)
  }

  function clearDashboard() {
    if (blocks.length === 0) return
    if (
      !window.confirm(
        language === 'sv' ? 'Rensa alla dashboardblock?' : 'Clear all dashboard blocks?',
      )
    )
      return
    setRemovedBlock(blocks[0])
    onBlocksChange([])
  }

  function dropBlock(targetId: string) {
    if (!draggedBlockId || draggedBlockId === targetId) return
    const from = blocks.findIndex((block) => block.id === draggedBlockId)
    const to = blocks.findIndex((block) => block.id === targetId)
    if (from < 0 || to < 0) return
    const reordered = [...blocks]
    const [moved] = reordered.splice(from, 1)
    reordered.splice(to, 0, moved)
    onBlocksChange(reordered)
    setDraggedBlockId(null)
    setDragOverBlockId(null)
  }

  function moveBlock(id: string, direction: -1 | 1) {
    const index = blocks.findIndex((block) => block.id === id)
    const nextIndex = index + direction
    if (index < 0 || nextIndex < 0 || nextIndex >= blocks.length) return
    const reordered = [...blocks]
    ;[reordered[index], reordered[nextIndex]] = [reordered[nextIndex], reordered[index]]
    onBlocksChange(reordered)
  }

  function setText(
    block: Extract<DashboardBlock, { kind: 'text' }>,
    field: 'title' | 'text',
    value: string,
  ) {
    updateBlock(block.id, { [field]: value })
  }

  function defaultPosition(index: number): DashboardBlockPosition {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 900
    return {
      x: isMobile ? 12 : 24 + (index % 3) * 420,
      y: isMobile ? 12 + index * 410 : 24 + Math.floor(index / 3) * 430,
      width: isMobile ? Math.max(280, window.innerWidth - 24) : 396,
      height: 390,
    }
  }

  function blockPosition(block: DashboardBlock, index: number) {
    return block.position ?? defaultPosition(index)
  }

  function beginPointerAction(
    event: ReactPointerEvent,
    block: DashboardBlock,
    index: number,
    mode: 'move' | 'resize',
  ) {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const position = blockPosition(block, index)
    moveRef.current = {
      blockId: block.id,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      position: { ...position },
    }
    setDraggedBlockId(block.id)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function movePointerAction(event: ReactPointerEvent) {
    const action = moveRef.current
    if (!action) return
    const canvas = canvasRef.current
    if (!canvas) return

    const bounds = canvas.getBoundingClientRect()
    const dx = event.clientX - action.startX
    const dy = event.clientY - action.startY
    const next =
      action.mode === 'move'
        ? {
            ...action.position,
            x: snap(
              Math.max(0, Math.min(bounds.width - action.position.width, action.position.x + dx)),
            ),
            y: snap(Math.max(0, action.position.y + dy)),
          }
        : {
            ...action.position,
            width: Math.max(
              240,
              Math.min(bounds.width - action.position.x, action.position.width + dx),
            ),
            height: Math.max(220, action.position.height + dy),
          }

    onBlocksChange(
      blocks.map((block) =>
        block.id === action.blockId ? ({ ...block, position: next } as DashboardBlock) : block,
      ),
    )
  }

  function snap(value: number) {
    return snapToGrid ? Math.round(value / 10) * 10 : value
  }

  function endPointerAction() {
    moveRef.current = null
    setDraggedBlockId(null)
    setDragOverBlockId(null)
  }

  function duplicateSelectedBlock() {
    const selected = blocks.find((block) => block.id === selectedBlockId)
    if (!selected) return
    const position = blockPosition(selected, blocks.indexOf(selected))
    const copy = structuredClone(selected)
    copy.id = newId()
    copy.position = { ...position, x: position.x + 24, y: position.y + 24 }
    onBlocksChange([...blocks, copy])
  }

  function alignSelectedBlock(horizontal: 'left' | 'center' | 'right') {
    const selected = blocks.find((block) => block.id === selectedBlockId)
    const canvas = canvasRef.current
    if (!selected || !canvas) return
    const position = blockPosition(selected, blocks.indexOf(selected))
    const width = canvas.getBoundingClientRect().width
    const x =
      horizontal === 'left'
        ? 12
        : horizontal === 'right'
          ? Math.max(12, width - position.width - 12)
          : Math.max(12, (width - position.width) / 2)
    updateBlock(selected.id, { position: { ...position, x: snap(x) } })
  }

  function toggleCrossFilterValue(
    block: Extract<DashboardBlock, { kind: 'slicer' }>,
    value: string,
  ) {
    const selected = block.selectedValues.includes(value)
      ? block.selectedValues.filter((item) => item !== value)
      : [...block.selectedValues, value]
    updateBlock(block.id, { selectedValues: selected })
    setCrossFilterValues(selected)
  }

  function clearCrossFilter() {
    setCrossFilterValues([])
  }

  function applyCrossFilterAndWhatIf(graph: GraphModel): GraphModel {
    const filtered = structuredClone(graph)
    filtered.data = filtered.data.map((trace) => {
      if (crossFilterValues.length > 0) {
        if (trace.labels?.length && trace.values?.length) {
          const points = trace.labels
            .map((label, index) => ({ label, value: trace.values?.[index] }))
            .filter((point) => crossFilterValues.includes(point.label))
          return {
            ...trace,
            labels: points.map((point) => point.label),
            values: points.map((point) => point.value ?? 0),
          }
        }
        if (trace.x?.length && trace.y?.length) {
          const points = trace.x
            .map((value, index) => ({ category: value, value: trace.y?.[index] }))
            .filter((point) =>
              typeof point.category === 'string'
                ? crossFilterValues.includes(point.category)
                : false,
            )
          if (points.length > 0) {
            return {
              ...trace,
              x: points.map((point) => point.category),
              y: points.map((point) => point.value ?? 0),
            }
          }
        }
      }
      const whatIf = blocks.find((block) => block.kind === 'whatIf')
      if (whatIf?.kind === 'whatIf' && whatIf.value !== 0 && trace.y?.length) {
        const multiplier = 1 + whatIf.value / 100
        return {
          ...trace,
          y: trace.y.map((value) => (typeof value === 'number' ? value * multiplier : value)),
        }
      }
      return trace
    })
    return filtered
  }

  function setWhatIfValue(block: Extract<DashboardBlock, { kind: 'whatIf' }>, value: number) {
    updateBlock(block.id, { value })
  }

  function drillChart(block: Extract<DashboardBlock, { kind: 'chart' }>, direction: -1 | 1) {
    const levels =
      block.drillLevels ??
      columns
        .filter((column) => column.type === 'text' || column.type === 'date')
        .map((column) => column.name)
    if (levels.length < 2) return
    const current = block.drillLevel ?? 0
    const next = Math.max(0, Math.min(levels.length - 1, current + direction))
    updateBlock(block.id, {
      drillLevel: next,
      title: `${block.title} · ${levels[next]}`,
    })
  }

  function addMeasure() {
    const expression = measureExpression.trim()
    if (!expression) return
    setMeasures((current) => [...current, { name: measureName.trim() || 'Measure', expression }])
  }

  function addRelation() {
    if (columns.length < 2) return
    setRelations((current) => [
      ...current,
      {
        id: newId(),
        fromSheet: 'Workbook',
        fromColumnId: columns[0].id,
        toSheet: 'Workbook',
        toColumnId: columns[1].id,
        cardinality: 'manyToOne',
        crossFilterDirection: 'single',
      },
    ])
  }

  function addRlsRule() {
    const textColumn = columns.find((column) => column.type === 'text') ?? columns[0]
    if (!textColumn) return
    setRlsRules((current) => [
      ...current,
      {
        id: newId(),
        role: rlsRole.trim() || 'All users',
        columnId: textColumn.id,
        allowedValues: uniqueColumnValues(rows, textColumn.id).slice(0, 1),
      },
    ])
  }

  function setChartColor(block: Extract<DashboardBlock, { kind: 'chart' }>, color: string) {
    const graph = structuredClone(block.graph)
    graph.data = graph.data.map((trace) => ({ ...trace, color }))
    updateBlock(block.id, { chartColor: color, graph })
  }

  function exportDashboardJson() {
    const payload = JSON.stringify(
      {
        name: 'MeanStat Dashboard',
        exportedAt: new Date().toISOString(),
        blocks,
      },
      null,
      2,
    )
    const blob = new Blob([payload], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'meanstat-dashboard.json'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  function printDashboard() {
    window.print()
  }

  function handleSelect(event: ChangeEvent<HTMLSelectElement>) {
    setSelectedGraphId(event.target.value)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content dashboard-dialog">
          <div className="dialog-heading dashboard-powerbi-header">
            <div>
              <Dialog.Title className="dialog-title">
                {isSwedish ? 'Dashboard' : 'Dashboard'}
              </Dialog.Title>
              <Dialog.Description className="dialog-description">
                {isSwedish
                  ? 'Bygg en sparad vy av analysgrafer och egna textblock.'
                  : 'Build a saved view from analysis charts and text blocks.'}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                className="icon-button"
                type="button"
                aria-label={isSwedish ? 'Stäng dashboard' : 'Close dashboard'}
              >
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>
          <QuickGuide
            title="How to build a dashboard"
            summary="Add visuals, place them on the canvas, and format each selection."
            steps={[
              'Start with Add chart or drag a field into the canvas.',
              'Move or resize a block until its layout is clear.',
              'Use Format or the model panel for color, size, filters, and measures.',
            ]}
            tips={[
              'Use the grid toggle for precise placement.',
              'Keep titles short so charts remain easy to scan.',
            ]}
          />
          <div className="dashboard-toolbar dashboard-powerbi-toolbar">
            <label className="dialog-field">
              <span>{isSwedish ? 'Sök analysgraf' : 'Search analysis graphs'}</span>
              <input
                type="search"
                value={graphQuery}
                onChange={(event) => setGraphQuery(event.target.value)}
                placeholder={isSwedish ? 'Filtrera grafer' : 'Filter graphs'}
              />
            </label>
            <label className="dialog-field">
              <span>{isSwedish ? 'Analysgraf' : 'Analysis graph'}</span>
              <select
                value={selectedGraphId}
                onChange={handleSelect}
                disabled={graphs.length === 0}
              >
                {graphs.length === 0 && (
                  <option value="">{isSwedish ? 'Inga analysgrafer' : 'No analysis charts'}</option>
                )}
                {graphs
                  .filter((source) =>
                    source.label
                      .toLocaleLowerCase()
                      .includes(graphQuery.trim().toLocaleLowerCase()),
                  )
                  .map((source) => (
                    <option value={source.id} key={source.id}>
                      {source.label}
                    </option>
                  ))}
              </select>
            </label>
            <button
              className="quality-add-button"
              type="button"
              onClick={exportDashboardJson}
              disabled={blocks.length === 0}
            >
              <Download size={14} /> {isSwedish ? 'Exportera' : 'Export'}
            </button>
            <button
              className="quality-add-button"
              type="button"
              onClick={printDashboard}
              disabled={blocks.length === 0}
            >
              <Printer size={14} /> {isSwedish ? 'Skriv ut' : 'Print'}
            </button>
            <button className="quality-add-button" type="button" onClick={onCreateGraph}>
              <BarChart3 size={14} /> {isSwedish ? 'Skapa graf' : 'Create graph'}
            </button>
            <button
              className="quality-add-button"
              type="button"
              onClick={addChart}
              disabled={!selectedGraphId}
            >
              <LineChart size={14} /> {isSwedish ? 'Lägg till graf' : 'Add chart'}
            </button>
            <button className="quality-add-button" type="button" onClick={addSlicer}>
              <Grid3X3 size={14} /> {isSwedish ? 'Utsnitt' : 'Slicer'}
            </button>
            <button className="quality-add-button" type="button" onClick={addFieldParameter}>
              <Grid3X3 size={14} /> Field parameter
            </button>
            <button className="quality-add-button" type="button" onClick={addWhatIf}>
              <Type size={14} /> What-If
            </button>
            <button className="quality-add-button" type="button" onClick={addText}>
              <Plus size={14} /> {isSwedish ? 'Lägg till text' : 'Add text'}
            </button>
            {blocks.length > 0 && (
              <button className="quality-add-button" type="button" onClick={clearDashboard}>
                <Trash2 size={14} /> {isSwedish ? 'Rensa dashboard' : 'Clear dashboard'}
              </button>
            )}
            <button
              className="quality-add-button"
              type="button"
              disabled={!selectedBlockId}
              onClick={duplicateSelectedBlock}
            >
              <Copy size={14} /> {isSwedish ? 'Duplicera' : 'Duplicate'}
            </button>
            <button
              className="quality-add-button dashboard-tool-icon"
              type="button"
              aria-label={isSwedish ? 'Vänsterjustera markering' : 'Align selection left'}
              onClick={() => alignSelectedBlock('left')}
              disabled={!selectedBlockId}
            >
              <AlignCenter size={14} />
            </button>
            <button
              className="quality-add-button dashboard-tool-icon"
              type="button"
              aria-pressed={snapToGrid}
              aria-label={isSwedish ? 'Fäst mot rutnät' : 'Snap to grid'}
              onClick={() => setSnapToGrid((current) => !current)}
            >
              <Grid3X3 size={14} />
            </button>
            <button
              className="quality-add-button dashboard-tool-icon"
              type="button"
              aria-label={isSwedish ? 'Förminska canvas' : 'Zoom out'}
              disabled={canvasZoom <= 50}
              onClick={() => setCanvasZoom((zoom) => Math.max(50, zoom - 10))}
            >
              <ZoomOut size={14} />
            </button>
            <span className="dashboard-zoom-value">{canvasZoom}%</span>
            <button
              className="quality-add-button dashboard-tool-icon"
              type="button"
              aria-label={isSwedish ? 'Förstora canvas' : 'Zoom in'}
              disabled={canvasZoom >= 150}
              onClick={() => setCanvasZoom((zoom) => Math.min(150, zoom + 10))}
            >
              <ZoomIn size={14} />
            </button>
            {removedBlock && (
              <button className="quality-add-button" type="button" onClick={undoRemove}>
                <ArrowUp size={14} /> {isSwedish ? 'Ångra borttagning' : 'Undo removal'}
              </button>
            )}
            {graphs.length >= 2 && (
              <div className="dashboard-comparison-picker">
                <span>{isSwedish ? 'Jämför grafer' : 'Compare graphs'}</span>
                <div className="dashboard-comparison-options">
                  {graphs.map((source) => (
                    <label key={source.id}>
                      <input
                        type="checkbox"
                        checked={comparisonGraphIds.includes(source.id)}
                        onChange={() => toggleComparisonGraph(source.id)}
                      />
                      <span>{source.label}</span>
                    </label>
                  ))}
                </div>
                <button
                  className="quality-add-button"
                  type="button"
                  onClick={addComparison}
                  disabled={comparisonGraphIds.length < 2}
                >
                  <LineChart size={14} /> {isSwedish ? 'Jämför valda' : 'Compare selected'}
                </button>
              </div>
            )}
          </div>
          <div
            className={`dashboard-powerbi-workbench${mobileLayout ? ' dashboard-mobile-layout' : ''}`}
          >
            <aside
              className="dashboard-fields-pane"
              aria-label={isSwedish ? 'Datafält' : 'Data fields'}
            >
              <div className="dashboard-pane-heading">
                <span>{isSwedish ? 'Fält' : 'Fields'}</span>
                <Plus size={14} />
              </div>
              <div className="dashboard-data-source">
                <strong>MeanStat data</strong>
                <span>{isSwedish ? 'Arbetsbladets analysgrafer' : 'Workbook analysis graphs'}</span>
              </div>
              <div className="dashboard-field-list">
                {graphs.map((source) => (
                  <button
                    key={source.id}
                    type="button"
                    onClick={() => setSelectedGraphId(source.id)}
                    draggable
                    onDragStart={(event) =>
                      event.dataTransfer.setData('text/meanstat-source', source.id)
                    }
                  >
                    <BarChart3 size={13} />
                    <span>{source.label}</span>
                  </button>
                ))}
              </div>
            </aside>
            <section
              className={`dashboard-canvas-column${snapToGrid ? ' dashboard-canvas-snap' : ''}`}
              style={{ '--dashboard-zoom': canvasZoom / 100 } as CSSProperties}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                const sourceId = event.dataTransfer.getData('text/meanstat-source')
                const source = graphs.find((item) => item.id === sourceId)
                if (!source) return
                const snapshot = structuredClone(source.graph)
                delete snapshot.stableKey
                const bounds = canvasRef.current?.getBoundingClientRect()
                onBlocksChange([
                  ...blocks,
                  {
                    id: newId(),
                    kind: 'chart',
                    title: source.graph.title,
                    graph: snapshot,
                    layout: 'standard',
                    position: {
                      x: Math.max(12, event.clientX - (bounds?.left ?? 0) - 198),
                      y: Math.max(12, event.clientY - (bounds?.top ?? 0) - 195),
                      width: 396,
                      height: 390,
                    },
                  },
                ])
              }}
            >
              {blocks.length === 0 ? (
                <p className="session-caption" role="status">
                  {isSwedish ? 'Dashboarden är tom.' : 'The dashboard is empty.'}
                </p>
              ) : (
                <div ref={canvasRef} className="dashboard-blocks">
                  {blocks.map((block, index) => {
                    const position = blockPosition(block, index)
                    return (
                      <section
                        className={`dashboard-block dashboard-block-${block.kind} dashboard-block-${block.layout ?? 'standard'}${draggedBlockId === block.id ? ' dashboard-block-dragging' : ''}${dragOverBlockId === block.id ? ' dashboard-block-drop-target' : ''}${selectedBlockId === block.id ? ' dashboard-block-selected' : ''}`}
                        key={block.id}
                        onClick={() => setSelectedBlockId(block.id)}
                        style={{
                          left: position.x,
                          top: position.y,
                          width: position.width,
                          height: position.height,
                        }}
                        onPointerMove={movePointerAction}
                        onPointerUp={endPointerAction}
                        onPointerCancel={endPointerAction}
                        onDragStart={() => setDraggedBlockId(block.id)}
                        onDragOver={(event) => {
                          event.preventDefault()
                          setDragOverBlockId(block.id)
                        }}
                        onDragLeave={() => setDragOverBlockId(null)}
                        onDragEnd={() => {
                          setDraggedBlockId(null)
                          setDragOverBlockId(null)
                        }}
                        onDrop={() => dropBlock(block.id)}
                      >
                        <div className="dashboard-block-actions">
                          <button
                            className="dashboard-drag-handle"
                            type="button"
                            title={isSwedish ? 'Dra för att flytta' : 'Drag to move'}
                            aria-label={`${isSwedish ? 'Flytta block' : 'Move block'} ${index + 1}`}
                            onPointerDown={(event) =>
                              beginPointerAction(event, block, index, 'move')
                            }
                          >
                            <GripVertical size={15} />
                          </button>
                          {block.kind === 'chart' ? (
                            <input
                              className="dashboard-block-title"
                              aria-label={
                                isSwedish ? `Graftitel ${index + 1}` : `Chart title ${index + 1}`
                              }
                              value={block.title}
                              onChange={(event) =>
                                updateBlock(block.id, { title: event.target.value })
                              }
                            />
                          ) : block.kind === 'comparison' ? (
                            <input
                              className="dashboard-block-title"
                              aria-label={`${isSwedish ? 'Jämförelse titel' : 'Comparison title'} ${index + 1}`}
                              value={block.title}
                              onChange={(event) =>
                                updateBlock(block.id, { title: event.target.value })
                              }
                            />
                          ) : block.kind === 'text' ? (
                            <input
                              className="dashboard-block-title"
                              aria-label={
                                isSwedish ? `Texttitel ${index + 1}` : `Text title ${index + 1}`
                              }
                              placeholder={isSwedish ? 'Rubrik' : 'Heading'}
                              value={block.title}
                              onChange={(event) => setText(block, 'title', event.target.value)}
                            />
                          ) : (
                            <input
                              className="dashboard-block-title"
                              aria-label={`${isSwedish ? 'Blocktitel' : 'Block title'} ${index + 1}`}
                              value={block.title}
                              onChange={(event) =>
                                updateBlock(block.id, { title: event.target.value })
                              }
                            />
                          )}
                          {block.kind === 'chart' && (
                            <>
                              <button
                                className="icon-button"
                                type="button"
                                title={isSwedish ? 'Drill-down' : 'Drill down'}
                                aria-label={`${isSwedish ? 'Drill-down graf' : 'Drill down chart'} ${index + 1}`}
                                onClick={() => drillChart(block, 1)}
                              >
                                <ArrowDown size={14} />
                              </button>
                              <button
                                className="icon-button"
                                type="button"
                                title={isSwedish ? 'Drill-up' : 'Drill up'}
                                aria-label={`${isSwedish ? 'Drill-up graf' : 'Drill up chart'} ${index + 1}`}
                                onClick={() => drillChart(block, -1)}
                              >
                                <ArrowUp size={14} />
                              </button>
                              <input
                                className="dashboard-color-picker"
                                type="color"
                                aria-label={`${isSwedish ? 'Graffärg' : 'Chart color'} ${index + 1}`}
                                value={block.chartColor ?? '#2f7861'}
                                onChange={(event) => setChartColor(block, event.target.value)}
                              />
                            </>
                          )}
                          <select
                            className="dashboard-layout-select"
                            aria-label={`${isSwedish ? 'Blockstorlek' : 'Block size'} ${index + 1}`}
                            value={block.layout ?? 'standard'}
                            onChange={(event) =>
                              updateBlock(block.id, {
                                layout: event.target.value as DashboardBlockLayout,
                              })
                            }
                          >
                            <option value="compact">Compact</option>
                            <option value="standard">Standard</option>
                            <option value="wide">Wide</option>
                          </select>
                          <button
                            className="icon-button"
                            type="button"
                            title={isSwedish ? 'Flytta upp' : 'Move up'}
                            aria-label={`${isSwedish ? 'Flytta upp block' : 'Move block up'} ${index + 1}`}
                            disabled={index === 0}
                            onClick={() => moveBlock(block.id, -1)}
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            className="icon-button"
                            type="button"
                            title={isSwedish ? 'Flytta ned' : 'Move down'}
                            aria-label={`${isSwedish ? 'Flytta ned block' : 'Move block down'} ${index + 1}`}
                            disabled={index === blocks.length - 1}
                            onClick={() => moveBlock(block.id, 1)}
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button
                            className="icon-button"
                            type="button"
                            aria-label={`${isSwedish ? 'Ta bort dashboardblock' : 'Remove dashboard block'} ${index + 1}`}
                            onClick={() => removeBlock(block)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        {block.kind === 'chart' ? (
                          <GraphPlot
                            graph={{
                              ...applyCrossFilterAndWhatIf(block.graph),
                              title: block.title,
                            }}
                            language={language}
                            theme={theme}
                            onPointClick={(value) => {
                              setCrossFilterValues([value])
                              setSelectedBlockId(block.id)
                            }}
                          />
                        ) : block.kind === 'comparison' ? (
                          <div className="dashboard-comparison-grid">
                            {block.graphs.map((graph, graphIndex) => (
                              <GraphPlot
                                key={`${block.id}-${graphIndex}`}
                                graph={applyCrossFilterAndWhatIf(graph)}
                                onPointClick={(value) => {
                                  setCrossFilterValues([value])
                                  setSelectedBlockId(block.id)
                                }}
                                language={language}
                                theme={theme}
                              />
                            ))}
                          </div>
                        ) : block.kind === 'slicer' ? (
                          <div className="dashboard-slicer">
                            {uniqueColumnValues(rows, block.columnId).map((value) => (
                              <label key={value}>
                                <input
                                  type="checkbox"
                                  checked={block.selectedValues.includes(value)}
                                  onChange={() => toggleCrossFilterValue(block, value)}
                                />
                                <span>{value}</span>
                              </label>
                            ))}
                            {block.selectedValues.length > 0 && (
                              <button type="button" onClick={clearCrossFilter}>
                                {isSwedish ? 'Rensa filter' : 'Clear filter'}
                              </button>
                            )}
                          </div>
                        ) : block.kind === 'fieldParameter' ? (
                          <div className="dashboard-what-if">
                            <label>
                              <span>{isSwedish ? 'Aktivt fält' : 'Active field'}</span>
                              <select
                                value={block.selectedColumnId}
                                onChange={(event) =>
                                  updateBlock(block.id, { selectedColumnId: event.target.value })
                                }
                              >
                                {block.columnIds.map((columnId) => {
                                  const column = columns.find((item) => item.id === columnId)
                                  return column ? (
                                    <option key={columnId} value={columnId}>
                                      {column.name}
                                    </option>
                                  ) : null
                                })}
                              </select>
                            </label>
                          </div>
                        ) : block.kind === 'whatIf' ? (
                          <div className="dashboard-what-if">
                            <label>
                              <span>{block.parameterName}</span>
                              <strong>{block.value}%</strong>
                            </label>
                            <input
                              type="range"
                              min={block.minimum}
                              max={block.maximum}
                              step={block.step}
                              value={block.value}
                              onChange={(event) =>
                                setWhatIfValue(block, Number(event.target.value))
                              }
                            />
                          </div>
                        ) : (
                          <textarea
                            className="dashboard-text-block"
                            aria-label={
                              isSwedish
                                ? `Dashboardtext ${index + 1}`
                                : `Dashboard text ${index + 1}`
                            }
                            rows={5}
                            placeholder={
                              isSwedish
                                ? 'Skriv notering eller slutsats'
                                : 'Write a note or finding'
                            }
                            value={block.text}
                            onChange={(event) => setText(block, 'text', event.target.value)}
                          />
                        )}
                        <button
                          className="dashboard-resize-handle"
                          type="button"
                          title={isSwedish ? 'Ändra storlek' : 'Resize'}
                          aria-label={`${isSwedish ? 'Ändra storlek block' : 'Resize block'} ${index + 1}`}
                          onPointerDown={(event) =>
                            beginPointerAction(event, block, index, 'resize')
                          }
                        />
                      </section>
                    )
                  })}
                </div>
              )}
            </section>
            <aside
              className="dashboard-format-pane"
              aria-label={isSwedish ? 'Visualiseringar och format' : 'Visualizations and format'}
            >
              <div className="dashboard-pane-tabs">
                <button
                  type="button"
                  className={activeFormatTab === 'visual' ? 'active' : ''}
                  onClick={() => setActiveFormatTab('visual')}
                >
                  <LineChart size={14} />
                  {isSwedish ? 'Visualiseringar' : 'Visualizations'}
                </button>
                <button
                  type="button"
                  className={activeFormatTab === 'format' ? 'active' : ''}
                  onClick={() => setActiveFormatTab('format')}
                >
                  <Palette size={14} />
                  {isSwedish ? 'Format' : 'Format'}
                </button>
                <button
                  type="button"
                  className={activeFormatTab === 'model' ? 'active' : ''}
                  onClick={() => setActiveFormatTab('model')}
                >
                  <Grid3X3 size={14} />
                  {isSwedish ? 'Modell' : 'Model'}
                </button>
              </div>
              {activeFormatTab === 'model' ? (
                <div className="dashboard-model-panel">
                  <strong>{isSwedish ? 'Datamodell' : 'Data model'}</strong>
                  <div className="dashboard-model-tables">
                    <span>
                      <strong>Workbook</strong>
                      <small>
                        {columns.length} {isSwedish ? 'fält' : 'fields'} · {rows.length}{' '}
                        {isSwedish ? 'rader' : 'rows'}
                      </small>
                    </span>
                  </div>
                  <div className="dashboard-model-relations">
                    <div>
                      <span>{isSwedish ? 'Relationer' : 'Relations'}</span>
                      <button type="button" onClick={addRelation}>
                        +
                      </button>
                    </div>
                    {relations.map((relation) => (
                      <small key={relation.id}>
                        {relation.fromColumnId} → {relation.toColumnId} · {relation.cardinality}
                      </small>
                    ))}
                    {relations.length === 0 && (
                      <small>{isSwedish ? 'Ingen relation ännu' : 'No relation yet'}</small>
                    )}
                  </div>
                  <label>
                    <span>{isSwedish ? 'Måttnamn' : 'Measure name'}</span>
                    <input
                      value={measureName}
                      onChange={(event) => setMeasureName(event.target.value)}
                    />
                  </label>
                  <label>
                    <span>DAX-like expression</span>
                    <input
                      value={measureExpression}
                      onChange={(event) => setMeasureExpression(event.target.value)}
                    />
                  </label>
                  <button type="button" onClick={addMeasure}>
                    {isSwedish ? 'Lägg till mått' : 'Add measure'}
                  </button>
                  {measures.map((measure) => {
                    const value = rows[0]
                      ? evaluateDashboardExpression(measure.expression, rows[0], columns)
                      : null
                    return (
                      <small key={`${measure.name}:${measure.expression}`}>
                        {measure.name}: {String(value ?? '—')}
                      </small>
                    )
                  })}
                  <div className="dashboard-rls">
                    <span>RLS</span>
                    <input
                      aria-label="RLS role"
                      value={rlsRole}
                      onChange={(event) => setRlsRole(event.target.value)}
                    />
                    <button type="button" onClick={addRlsRule}>
                      + {isSwedish ? 'Regel' : 'Rule'}
                    </button>
                    {rlsRules.map((rule) => (
                      <small key={rule.id}>
                        {rule.role}: {rule.allowedValues.join(', ')}
                      </small>
                    ))}
                  </div>
                  <div className="dashboard-performance">
                    <span>{isSwedish ? 'Prestanda' : 'Performance'}</span>
                    <strong>{performanceMs.toFixed(2)} ms</strong>
                  </div>
                  <label className="dashboard-mobile-toggle">
                    <input
                      type="checkbox"
                      checked={mobileLayout}
                      onChange={(event) => setMobileLayout(event.target.checked)}
                    />
                    <span>{isSwedish ? 'Mobilrapportlayout' : 'Mobile report layout'}</span>
                  </label>
                </div>
              ) : (
                <>
                  <div className="dashboard-visual-type-grid">
                    <button type="button" onClick={addChart} title="Histogram">
                      <BarChart3 size={18} />
                    </button>
                    <button type="button" onClick={addChart} title="Line">
                      <LineChart size={18} />
                    </button>
                    <button type="button" onClick={addText} title="Text">
                      <Type size={18} />
                    </button>
                  </div>
                  <div className="dashboard-format-options">
                    <strong>{isSwedish ? 'Format för markering' : 'Format selection'}</strong>
                    {selectedBlockId ? (
                      (() => {
                        const selected = blocks.find((block) => block.id === selectedBlockId)
                        if (!selected) return null
                        return (
                          <>
                            <label>
                              <span>{isSwedish ? 'Bredd' : 'Width'}</span>
                              <input
                                type="number"
                                min="240"
                                value={selected.position?.width ?? 396}
                                onChange={(event) => {
                                  const position =
                                    selected.position ??
                                    blockPosition(selected, blocks.indexOf(selected))
                                  updateBlock(selected.id, {
                                    position: {
                                      ...position,
                                      width: Math.max(240, Number(event.target.value) || 240),
                                    },
                                  })
                                }}
                              />
                            </label>
                            <label>
                              <span>{isSwedish ? 'Höjd' : 'Height'}</span>
                              <input
                                type="number"
                                min="220"
                                value={selected.position?.height ?? 390}
                                onChange={(event) => {
                                  const position =
                                    selected.position ??
                                    blockPosition(selected, blocks.indexOf(selected))
                                  updateBlock(selected.id, {
                                    position: {
                                      ...position,
                                      height: Math.max(220, Number(event.target.value) || 220),
                                    },
                                  })
                                }}
                              />
                            </label>
                            {selected.kind === 'chart' && (
                              <label>
                                <span>{isSwedish ? 'Seriefärg' : 'Series color'}</span>
                                <input
                                  type="color"
                                  value={selected.chartColor ?? '#2f7861'}
                                  onChange={(event) => setChartColor(selected, event.target.value)}
                                />
                              </label>
                            )}
                          </>
                        )
                      })()
                    ) : (
                      <p>
                        {isSwedish
                          ? 'Markera ett visuellt objekt för att formattera det.'
                          : 'Select a visual to format it.'}
                      </p>
                    )}
                  </div>
                </>
              )}
            </aside>
          </div>
          <div className="quality-save-status" role="status">
            {isSwedish
              ? 'Dashboard sparas automatiskt lokalt; kontrollera eventuella lagringsfel.'
              : 'Dashboard autosaves locally; check for storage warnings.'}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
