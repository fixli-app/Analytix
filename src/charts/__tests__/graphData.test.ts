import { describe, expect, it } from 'vitest'
import { buildGraph } from '../graphData'

describe('buildGraph', () => {
  it('builds a histogram from complete numeric observations', () => {
    const graph = buildGraph({ kind: 'histogram', values: [1, null, 2, 3], language: 'sv' })

    expect(graph.title).toBe('Histogram')
    expect(graph.sampleCount).toBe(3)
    expect(graph.data[0]).toMatchObject({ type: 'histogram', x: [1, 2, 3] })
  })

  it('groups boxplots and individual value plots by category', () => {
    const input = {
      values: [2, 3, 5, null, 7],
      categories: ['B', 'A', 'B', 'A', 'A'],
      language: 'sv',
    }
    const boxplot = buildGraph({ ...input, kind: 'boxplot' })
    const individuals = buildGraph({ ...input, kind: 'individual' })

    expect(boxplot.data.map((trace) => [trace.name, trace.y])).toEqual([
      ['A', [3, 7]],
      ['B', [2, 5]],
    ])
    expect(individuals.data[0]).toMatchObject({ type: 'scatter', x: ['A', 'A'], y: [3, 7] })
    expect(individuals.sampleCount).toBe(4)
  })

  it('uses only complete pairs for scatterplots', () => {
    const graph = buildGraph({
      kind: 'scatter',
      values: [10, null, 30],
      xValues: [1, 2, 3],
      language: 'en',
    })

    expect(graph.sampleCount).toBe(2)
    expect(graph.data[0]).toMatchObject({ x: [1, 3], y: [10, 30] })

    const missingX = buildGraph({
      kind: 'scatter',
      values: [10, 20, 30],
      xValues: [1, null, 3],
      language: 'en',
    })
    expect(missingX.data[0]).toMatchObject({ x: [1, 3], y: [10, 30] })
  })

  it('aggregates bar frequencies and sorts Pareto categories by count', () => {
    const categories = ['B', 'A', 'B', 'C', 'A', 'B', null, '']
    const bar = buildGraph({ kind: 'bar', categories, language: 'en' })
    const pareto = buildGraph({ kind: 'pareto', categories, language: 'en' })

    expect(bar.data[0]).toMatchObject({ x: ['A', 'B', 'C'], y: [2, 3, 1] })
    expect(pareto.data[0]).toMatchObject({ x: ['B', 'A', 'C'], y: [3, 2, 1] })
    expect(pareto.data[1]).toMatchObject({
      x: ['B', 'A', 'C'],
      y: [50, 83.33333333333333, 100],
      yAxis: 'y2',
    })
    expect(pareto.cumulativeAxis).toBe(true)
  })

  it('builds a Pareto chart directly from aggregated check-sheet counts', () => {
    const pareto = buildGraph({
      kind: 'pareto',
      categoryCounts: [
        { category: 'A', count: 2 },
        { category: 'B', count: 4 },
        { category: 'A', count: 1 },
        { category: 'Ignored', count: 0 },
      ],
      language: 'en',
    })

    expect(pareto.sampleCount).toBe(7)
    expect(pareto.data[0]).toMatchObject({ x: ['B', 'A'], y: [4, 3] })
    expect(pareto.data[1]).toMatchObject({ x: ['B', 'A'], y: [57.142857142857146, 100] })
  })

  it('rejects invalid aggregated Pareto counts and unlabeled positive counts', () => {
    expect(() =>
      buildGraph({
        kind: 'pareto',
        categoryCounts: [{ category: 'A', count: 1.5 }],
        language: 'sv',
      }),
    ).toThrow('Paretofrekvenser måste vara icke-negativa heltal.')
    expect(() =>
      buildGraph({
        kind: 'pareto',
        categoryCounts: [{ category: ' ', count: 1 }],
        language: 'sv',
      }),
    ).toThrow('Varje positiv Paretofrekvens måste ha en kategori.')
  })

  it('builds native proportion, waterfall, KPI, and table visual models', () => {
    const pie = buildGraph({ kind: 'pie', categories: ['A', 'B', 'A'], language: 'en' })
    const doughnut = buildGraph({ kind: 'doughnut', categories: ['A', 'B', 'A'], language: 'en' })
    const waterfall = buildGraph({ kind: 'waterfall', values: [10, -3, 5], language: 'en' })
    const card = buildGraph({ kind: 'card', values: [10, 20, 30], language: 'en' })
    const table = buildGraph({ kind: 'table', categories: ['A', 'B', 'A'], language: 'en' })

    expect(pie.data[0]).toMatchObject({ type: 'pie', labels: ['A', 'B'], values: [2, 1] })
    expect(doughnut.data[0]).toMatchObject({ hole: 0.55 })
    expect(waterfall.data[0]).toMatchObject({ type: 'waterfall', values: [10, -3, 5] })
    expect(card.data[0]).toMatchObject({ type: 'indicator', value: 20 })
    expect(table.data[0]).toMatchObject({ type: 'table', headers: ['Kategori', 'Antal'] })
  })

  it('builds ordered ECDF and time series points', () => {
    const ecdf = buildGraph({ kind: 'ecdf', values: [3, 1, 2], language: 'en' })
    const timeSeries = buildGraph({ kind: 'timeSeries', values: [4, null, 8], language: 'en' })

    expect(ecdf.data[0]).toMatchObject({ x: [1, 2, 3], y: [1 / 3, 2 / 3, 1] })
    expect(timeSeries.data[0]).toMatchObject({ x: [1, 3], y: [4, 8] })
  })

  it('builds normal Q-Q points and a fitted reference line', () => {
    const graph = buildGraph({ kind: 'normalQQ', values: [8, 1, 4, 2, 6, 3, 5, 7], language: 'en' })
    const points = graph.data[0]
    const reference = graph.data[1]

    expect(graph.title).toBe('Normal Q-Q plot')
    expect(graph.sampleCount).toBe(8)
    expect(points.y).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(points.x).toEqual([...points.x!].sort((left, right) => Number(left) - Number(right)))
    expect(reference.x).toEqual(points.x)
    expect(reference.y).toHaveLength(8)
    expect(reference.y![0]).toBeLessThan(4.5)
    expect(reference.y![7]).toBeGreaterThan(4.5)
  })

  it('builds line, violin, and bubble chart variants', () => {
    const line = buildGraph({ kind: 'line', values: [1, null, 3], language: 'en' })
    expect(line.data[0]).toMatchObject({
      type: 'scatter',
      mode: 'lines+markers',
      x: [1, 3],
      y: [1, 3],
    })

    const violin = buildGraph({
      kind: 'violin',
      values: [1, 2, 3, 4],
      categories: ['A', 'A', 'B', 'B'],
      language: 'en',
    })
    expect(violin.data.map((trace) => trace.type)).toEqual(['violin', 'violin'])

    const bubble = buildGraph({
      kind: 'bubble',
      values: [10, 20, 30],
      xValues: [1, 2, 3],
      language: 'en',
    })
    expect(bubble.data[0]).toMatchObject({ type: 'scatter', x: [1, 2, 3], y: [10, 20, 30] })
    expect(bubble.data[0].size).toHaveLength(3)
  })

  it('builds 3D and heatmap variants', () => {
    const scatter3d = buildGraph({
      kind: 'scatter3d',
      xValues: [1, 2, 3],
      values: [4, 5, 6],
      zValues: [7, 8, 9],
      language: 'en',
    })
    expect(scatter3d.data[0]).toMatchObject({
      type: 'scatter3d',
      x: [1, 2, 3],
      y: [4, 5, 6],
      z: [7, 8, 9],
    })

    const heatmap = buildGraph({
      kind: 'heatmap',
      values: [1, 2, 3],
      xValues: [10, 20, 30],
      language: 'en',
    })
    expect(heatmap.data[0].type).toBe('heatmap')
  })

  it('rejects empty and non-finite input', () => {
    expect(() => buildGraph({ kind: 'histogram', values: [null], language: 'sv' })).toThrow(
      'Minst ett numeriskt värde krävs för diagrammet.',
    )
    expect(() => buildGraph({ kind: 'bar', categories: [], language: 'sv' })).toThrow(
      'Minst en kategorisk observation krävs för diagrammet.',
    )
    expect(() => buildGraph({ kind: 'histogram', values: [Number.NaN], language: 'sv' })).toThrow(
      'Diagrammet innehåller värden som inte är ändliga tal.',
    )
  })
})
