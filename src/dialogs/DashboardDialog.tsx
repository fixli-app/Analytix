import { useEffect, useState, type ChangeEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowDown, ArrowUp, LineChart, Plus, Trash2, X } from 'lucide-react'
import { GraphPlot } from '../charts/GraphPlot'
import type { GraphModel } from '../charts/graphData'

export interface DashboardGraphSource {
  id: string
  label: string
  graph: GraphModel
}

export type DashboardBlockLayout = 'compact' | 'standard' | 'wide'

export type DashboardBlock =
  | { id: string; kind: 'chart'; title: string; graph: GraphModel; layout?: DashboardBlockLayout }
  | {
      id: string
      kind: 'comparison'
      title: string
      graphs: GraphModel[]
      layout?: DashboardBlockLayout
    }
  | { id: string; kind: 'text'; title: string; text: string; layout?: DashboardBlockLayout }

interface DashboardDialogProps {
  open: boolean
  graphs: DashboardGraphSource[]
  blocks: DashboardBlock[]
  language: string
  theme: 'light' | 'dark'
  onBlocksChange: (blocks: DashboardBlock[]) => void
  onOpenChange: (open: boolean) => void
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
}: DashboardDialogProps) {
  const [selectedGraphId, setSelectedGraphId] = useState('')
  const [comparisonGraphIds, setComparisonGraphIds] = useState<string[]>([])
  const [graphQuery, setGraphQuery] = useState('')
  const [removedBlock, setRemovedBlock] = useState<DashboardBlock | null>(null)
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null)
  const isSwedish = language === 'sv'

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
      },
    ])
  }

  function addText() {
    onBlocksChange([
      ...blocks,
      { id: newId(), kind: 'text', title: '', text: '', layout: 'compact' },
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

  function handleSelect(event: ChangeEvent<HTMLSelectElement>) {
    setSelectedGraphId(event.target.value)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content dashboard-dialog">
          <div className="dialog-heading">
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
          <div className="dashboard-toolbar">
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
              onClick={addChart}
              disabled={!selectedGraphId}
            >
              <LineChart size={14} /> {isSwedish ? 'Lägg till graf' : 'Add chart'}
            </button>
            <button className="quality-add-button" type="button" onClick={addText}>
              <Plus size={14} /> {isSwedish ? 'Lägg till text' : 'Add text'}
            </button>
            {blocks.length > 0 && (
              <button className="quality-add-button" type="button" onClick={clearDashboard}>
                <Trash2 size={14} /> {isSwedish ? 'Rensa dashboard' : 'Clear dashboard'}
              </button>
            )}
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
          {blocks.length === 0 ? (
            <p className="session-caption" role="status">
              {isSwedish ? 'Dashboarden är tom.' : 'The dashboard is empty.'}
            </p>
          ) : (
            <div className="dashboard-blocks">
              {blocks.map((block, index) => (
                <section
                  className={`dashboard-block dashboard-block-${block.kind} dashboard-block-${block.layout ?? 'standard'}`}
                  key={block.id}
                  draggable
                  onDragStart={() => setDraggedBlockId(block.id)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => dropBlock(block.id)}
                >
                  <div className="dashboard-block-actions">
                    {block.kind === 'chart' ? (
                      <input
                        className="dashboard-block-title"
                        aria-label={
                          isSwedish ? `Graftitel ${index + 1}` : `Chart title ${index + 1}`
                        }
                        value={block.title}
                        onChange={(event) => updateBlock(block.id, { title: event.target.value })}
                      />
                    ) : block.kind === 'comparison' ? (
                      <input
                        className="dashboard-block-title"
                        aria-label={`${isSwedish ? 'Jämförelse titel' : 'Comparison title'} ${index + 1}`}
                        value={block.title}
                        onChange={(event) => updateBlock(block.id, { title: event.target.value })}
                      />
                    ) : (
                      <input
                        className="dashboard-block-title"
                        aria-label={
                          isSwedish ? `Texttitel ${index + 1}` : `Text title ${index + 1}`
                        }
                        placeholder={isSwedish ? 'Rubrik' : 'Heading'}
                        value={block.title}
                        onChange={(event) => setText(block, 'title', event.target.value)}
                      />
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
                      graph={{ ...block.graph, title: block.title }}
                      language={language}
                      theme={theme}
                    />
                  ) : block.kind === 'comparison' ? (
                    <div className="dashboard-comparison-grid">
                      {block.graphs.map((graph, graphIndex) => (
                        <GraphPlot
                          key={`${block.id}-${graphIndex}`}
                          graph={graph}
                          language={language}
                          theme={theme}
                        />
                      ))}
                    </div>
                  ) : (
                    <textarea
                      className="dashboard-text-block"
                      aria-label={
                        isSwedish ? `Dashboardtext ${index + 1}` : `Dashboard text ${index + 1}`
                      }
                      rows={5}
                      placeholder={
                        isSwedish ? 'Skriv notering eller slutsats' : 'Write a note or finding'
                      }
                      value={block.text}
                      onChange={(event) => setText(block, 'text', event.target.value)}
                    />
                  )}
                </section>
              ))}
            </div>
          )}
          <div className="quality-save-status" role="status">
            {isSwedish ? 'Dashboard sparas automatiskt lokalt' : 'Dashboard is saved locally'}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
