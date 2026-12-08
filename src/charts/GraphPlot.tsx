import { useEffect, useRef, useState } from 'react'
import type { Data, Layout } from 'plotly.js'
import type { GraphModel, GraphTrace } from './graphData'

interface GraphPlotProps {
  graph: GraphModel
  language: string
  theme: 'light' | 'dark'
  onRendered?: (plot: HTMLDivElement) => void
  onPointClick?: (value: string) => void
}

const palette = ['#2f7861', '#e16d4c', '#d2a23b', '#6484a2', '#8e6e9e']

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
    const activeGraph = graphRef.current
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

  return (
    <section className="general-graph" aria-label={graph.title}>
      <header className="general-graph-heading">
        <div>
          <h4>{graph.title}</h4>
          <p>
            {graph.sampleLabel ??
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
          isSwedish ? `${graph.title}, interaktivt diagram` : `${graph.title}, interactive chart`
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

function toPlotlyTrace(trace: GraphTrace, index: number): Data {
  const color = trace.color ?? palette[index % palette.length]
  if (trace.type === 'histogram') {
    return { type: 'histogram', x: trace.x as number[], name: trace.name, marker: { color } }
  }
  if (trace.type === 'violin') {
    return {
      type: 'violin',
      y: trace.y,
      x: trace.x as string[] | undefined,
      name: trace.name,
      points: 'outliers',
      box: { visible: true },
      meanline: { visible: true },
      marker: { color },
    } as Data
  }
  if (trace.type === 'box') {
    return {
      type: 'box',
      y: trace.y,
      x: trace.x as string[] | undefined,
      name: trace.name,
      marker: { color },
    }
  }
  if (trace.type === 'scatter3d') {
    return {
      type: 'scatter3d',
      x: trace.x as number[],
      y: trace.y,
      z: trace.z,
      mode: 'markers',
      name: trace.name,
      marker: { color, size: trace.size ?? 5 },
    } as Data
  }
  if (trace.type === 'heatmap') {
    return {
      type: 'heatmap',
      z: trace.z ? [trace.z] : [],
      x: trace.x as (number | string)[],
      y: trace.y,
      name: trace.name,
      colorscale: 'Greens',
    } as Data
  }
  if (trace.type === 'bar') {
    return {
      type: 'bar',
      x: trace.orientation === 'h' ? trace.x : (trace.x as (number | string)[]),
      y: trace.orientation === 'h' ? trace.y : trace.y,
      orientation: trace.orientation ?? 'v',
      name: trace.name,
      marker: { color },
    }
  }
  if (trace.type === 'pie') {
    return {
      type: 'pie',
      labels: trace.labels,
      values: trace.values,
      name: trace.name,
      hole: trace.hole ?? 0,
      marker: { colors: palette },
    } as Data
  }
  if (trace.type === 'funnel') {
    return {
      type: 'funnel',
      y: trace.labels,
      x: trace.values,
      name: trace.name,
      marker: { color },
    } as Data
  }
  if (trace.type === 'waterfall') {
    return {
      type: 'waterfall',
      x: trace.labels,
      y: trace.values,
      name: trace.name,
      connector: { line: { color } },
    } as Data
  }
  if (trace.type === 'indicator') {
    return {
      type: 'indicator',
      mode: 'number+delta',
      value: trace.value,
      title: { text: trace.text ?? trace.name },
      delta: { reference: trace.target ?? 0 },
      number: { font: { color } },
    } as Data
  }
  if (trace.type === 'table') {
    return {
      type: 'table',
      header: {
        values: trace.headers ?? [],
        fill: { color: '#203d35' },
        font: { color: '#ffffff' },
      },
      cells: {
        values: (trace.cells ?? []).length
          ? (trace.cells ?? [])[0].map((_, columnIndex) =>
              (trace.cells ?? []).map((row) => row[columnIndex]),
            )
          : [],
        align: 'left',
      },
    } as Data
  }
  return {
    type: (trace.x?.length ?? 0) > 5000 ? 'scattergl' : 'scatter',
    x: trace.x as (number | string)[],
    y: trace.y,
    mode: trace.mode,
    name: trace.name,
    showlegend: trace.showLegend,
    yaxis: trace.yAxis,
    fill: trace.fill,
    fillcolor: trace.fillColor,
    marker: {
      color,
      size: trace.size ?? 7,
    },
    line: {
      color,
      shape: trace.lineShape ?? 'linear',
      dash: trace.lineDash,
      width: 1.6,
    },
  }
}
