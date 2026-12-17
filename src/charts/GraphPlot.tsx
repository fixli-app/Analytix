import { useEffect, useRef, useState } from 'react'
import type { Layout } from 'plotly.js'
import { englishLegacyGraph, type GraphModel } from './graphData'
import { toPlotlyTrace } from './toPlotlyTrace'

interface GraphPlotProps {
  graph: GraphModel
  language: string
  theme: 'light' | 'dark'
  onRendered?: (plot: HTMLDivElement) => void
  onPointClick?: (value: string) => void
}

export function GraphPlot({ graph, language, theme, onRendered, onPointClick }: GraphPlotProps) {
  const plotRef = useRef<HTMLDivElement>(null)
  const graphRef = useRef(graph)
  const onRenderedRef = useRef(onRendered)
  const renderVersionRef = useRef(0)
  const [loadError, setLoadError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const isSwedish = language === 'sv'
  const graphRevision = graph.stableKey ?? graph
  if (graph.stableKey === undefined || graph.stableKey !== graphRef.current.stableKey) {
    graphRef.current = graph
  }
  onRenderedRef.current = onRendered

  useEffect(() => {
    const activeGraph = isSwedish ? graphRef.current : englishLegacyGraph(graphRef.current)
    const element = plotRef.current
    if (!element) return
    let active = true
    const renderVersion = ++renderVersionRef.current
    setLoadError(false)
    setIsLoading(true)
    let plotly: typeof import('plotly.js') | null = null
    const data = activeGraph.data.map((trace, index) => toPlotlyTrace(trace, index))
    const textColor = theme === 'dark' ? '#e4eee8' : '#23322d'
    const gridColor = theme === 'dark' ? '#35483f' : '#dce3dd'
    const layout: Partial<Layout> = {
      title: { text: activeGraph.title, x: 0.02, xanchor: 'left' },
      autosize: true,
      height: 390,
      margin: { l: 58, r: activeGraph.cumulativeAxis ? 58 : 20, t: 54, b: 55 },
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      font: { family: 'DM Sans, sans-serif', color: textColor, size: 11 },
      showlegend: activeGraph.data.length > 1,
      legend: { orientation: 'h', y: 1.14, x: 0 },
      bargap: 0.15,
      barmode:
        activeGraph.kind === 'clusteredColumn' || activeGraph.kind === 'clusteredBar'
          ? 'group'
          : 'relative',
      xaxis: { title: { text: activeGraph.xTitle }, automargin: true, gridcolor: gridColor },
      yaxis: {
        title: { text: activeGraph.yTitle },
        automargin: true,
        gridcolor: gridColor,
        zeroline: false,
        ...(activeGraph.kind === 'survival' || activeGraph.kind === 'ocCurve'
          ? { range: [0, 1], tickformat: '.0%' }
          : activeGraph.kind === 'autocorrelation'
            ? { range: [-1, 1], zeroline: true }
            : activeGraph.kind === 'powerCurve'
              ? { range: [0, 1], tickformat: '.0%' }
              : {}),
      },
      ...(activeGraph.cumulativeAxis
        ? {
            yaxis2: {
              title: { text: isSwedish ? 'Kumulativ procent' : 'Cumulative percent' },
              overlaying: 'y',
              side: 'right',
              range: [0, 100],
              ticksuffix: '%',
              automargin: true,
            },
          }
        : {}),
    }

    void import('plotly.js-dist-min')
      .then(({ default: loadedPlotly }) => {
        plotly = loadedPlotly
        if (!active || renderVersion !== renderVersionRef.current) return
        return loadedPlotly
          .react(element, data, layout, { responsive: true, displaylogo: false })
          .then(() => {
            const clickHandler = (event: Event) => {
              const detail = (event as CustomEvent<{ points?: { x?: unknown; label?: unknown }[] }>)
                .detail
              const value = detail?.points?.[0]
              const selected = value?.label ?? value?.x
              if (typeof selected === 'string' || typeof selected === 'number') {
                onPointClick?.(String(selected))
              }
            }
            element.addEventListener('plotly_click', clickHandler)
            if (!active) return
            setIsLoading(false)
            onRenderedRef.current?.(element)
          })
          .catch(() => {
            if (active) {
              setLoadError(true)
              setIsLoading(false)
            }
          })
      })
      .catch(() => {
        if (active) {
          setLoadError(true)
          setIsLoading(false)
        }
      })

    return () => {
      active = false
      plotly?.purge(element)
    }
  }, [graphRevision, isSwedish, theme, onPointClick])

  const displayGraph = isSwedish ? graph : englishLegacyGraph(graph)
  const displayTitle = displayGraph.title
  return (
    <section className="general-graph" aria-label={displayTitle}>
      <header className="general-graph-heading">
        <div>
          <h4>{displayTitle}</h4>
          <p>
            {displayGraph.sampleLabel ??
              (isSwedish
                ? `${graph.sampleCount} kompletta observationer`
                : `${graph.sampleCount} complete observations`)}
          </p>
        </div>
      </header>
      <div
        ref={plotRef}
        className="graph-plot"
        role="img"
        aria-label={
          isSwedish ? `${displayTitle}, interaktivt diagram` : `${displayTitle}, interactive chart`
        }
      />
      {isLoading && !loadError && (
        <p className="graph-loading" role="status">
          {isSwedish ? 'Laddar diagram…' : 'Loading chart…'}
        </p>
      )}
      {loadError && (
        <p className="session-caption" role="alert">
          {isSwedish ? 'Diagrammet kunde inte laddas.' : 'The chart could not be loaded.'}
        </p>
      )}
    </section>
  )
}
