import type { Data } from 'plotly.js'
import type { GraphTrace } from './graphData'

const palette = ['#2f7861', '#e16d4c', '#d2a23b', '#6484a2', '#8e6e9e']

export function toPlotlyTrace(trace: GraphTrace, index: number): Data {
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
      y: trace.y,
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
