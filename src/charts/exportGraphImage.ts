import type { GraphModel } from './graphData'
import { toPlotlyTrace } from './toPlotlyTrace'

const width = 1200
const height = 720

export async function exportGraphImage(graph: GraphModel): Promise<string> {
  const { default: plotly } = await import('plotly.js-dist-min')
  const element = document.createElement('div')
  const gridColor = '#dce3dd'
  try {
    await plotly.newPlot(
      element,
      graph.data.map(toPlotlyTrace),
      {
        title: { text: graph.title, x: 0.02, xanchor: 'left' },
        width,
        height,
        margin: { l: 78, r: graph.cumulativeAxis ? 78 : 32, t: 72, b: 72 },
        paper_bgcolor: '#ffffff',
        plot_bgcolor: '#ffffff',
        font: { family: 'Arial, sans-serif', color: '#23322d', size: 15 },
        showlegend: graph.data.length > 1,
        legend: { orientation: 'h', y: 1.12, x: 0 },
        bargap: 0.15,
        barmode:
          graph.kind === 'clusteredColumn' || graph.kind === 'clusteredBar' ? 'group' : 'relative',
        xaxis: { title: { text: graph.xTitle }, automargin: true, gridcolor: gridColor },
        yaxis: { title: { text: graph.yTitle }, automargin: true, gridcolor: gridColor },
        ...(graph.cumulativeAxis
          ? {
              yaxis2: {
                title: { text: 'Cumulative percent' },
                overlaying: 'y',
                side: 'right',
                range: [0, 100],
                ticksuffix: '%',
                automargin: true,
              },
            }
          : {}),
      },
      { staticPlot: true, displaylogo: false, responsive: false },
    )
    return await plotly.toImage(element, { format: 'png', width, height, scale: 1 })
  } finally {
    plotly.purge(element)
  }
}

export function imageDataUriToBytes(dataUri: string): Uint8Array {
  const separator = dataUri.indexOf(',')
  if (separator < 0 || !dataUri.startsWith('data:image/png;base64,')) {
    throw new Error('Unsupported report chart image.')
  }
  const binary = atob(dataUri.slice(separator + 1))
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}
