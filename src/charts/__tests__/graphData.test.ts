import { describe, expect, it } from 'vitest'
import { buildGraph, englishLegacyGraph, type GraphModel } from '../graphData'

describe('buildGraph', () => {
  it('displays generated legacy graph labels in English without changing user data', () => {
    const input = { kind: 'pareto' as const, categories: ['Mätvärden', 'B', 'B'] }
    const saved = buildGraph({ ...input, language: 'sv' })
    const displayed = englishLegacyGraph(saved)
    const english = buildGraph({ ...input, language: 'en' })

    expect(displayed).toMatchObject(english)
    expect(saved.data[0].name).toBe('Frekvens')
    expect(displayed.data[0].x).toContain('Mätvärden')
  })

  it('converts legacy table headings while retaining cells and custom graph titles', () => {
    const table = buildGraph({ kind: 'table', categories: ['Kategori'], language: 'sv' })
    const displayed = englishLegacyGraph(table)
    expect(displayed.title).toBe('Table')
    expect(displayed.data[0]).toMatchObject({
      headers: ['Category', 'Count'],
      cells: [['Kategori', 1]],
    })
    expect(table.data[0].headers).toEqual(['Kategori', 'Antal'])
    const custom = { ...table, title: 'My chart' }
    expect(englishLegacyGraph(custom)).toBe(custom)
  })

  it('preserves a user-defined boxplot group even when it resembles a default label', () => {
    const graph = buildGraph({
      kind: 'boxplot',
      categories: ['Mätvärden', 'Mätvärden'],
      values: [1, 2],
      language: 'sv',
    })
    expect(englishLegacyGraph(graph).data[0].name).toBe('Mätvärden')
  })

  it('displays generated legacy analysis graphs in English without translating group data', () => {
    const graph = (values: Partial<GraphModel>): GraphModel => ({
      kind: 'powerCurve',
      title: 'Powerkurva',
      xTitle: 'Stickprovsstorlek per grupp',
      yTitle: 'Power',
      sampleCount: 1,
      cumulativeAxis: false,
      data: [{ type: 'scatter', name: 'Uppnådd power', x: [1], y: [0.5] }],
      ...values,
    })
    const power = graph({})
    expect(englishLegacyGraph(power)).toMatchObject({
      title: 'Power curve',
      xTitle: 'Sample size per group',
      data: [{ name: 'Achieved power' }],
    })
    expect(power.title).toBe('Powerkurva')
    const survival = graph({
      kind: 'survival',
      title: 'Kaplan–Meier-överlevnad',
      xTitle: 'Tid',
      yTitle: 'Överlevnadssannolikhet',
      data: [
        { type: 'scatter', mode: 'lines', name: 'Censurerad · Grupp A' },
        { type: 'scatter', mode: 'markers', showLegend: false, name: 'Censurerad · Grupp A' },
      ],
    })
    expect(englishLegacyGraph(survival)).toMatchObject({
      title: 'Kaplan-Meier survival',
      xTitle: 'Time',
      yTitle: 'Survival probability',
      data: [{ name: 'Censurerad · Grupp A' }, { name: 'Censored · Grupp A' }],
    })
    expect(
      englishLegacyGraph(
        graph({
          kind: 'autocorrelation',
          title: 'ACF / PACF',
          xTitle: 'Lagg',
        }),
      ).xTitle,
    ).toBe('Lag')
    expect(
      englishLegacyGraph(
        graph({
          kind: 'timeSeries',
          title: 'Tidsserieanalys',
          xTitle: 'Observation',
          yTitle: 'Mätvärde',
          data: [
            { type: 'scatter', name: 'Observerat' },
            { type: 'scatter', name: 'Prognos' },
          ],
        }),
      ),
    ).toMatchObject({
      title: 'Time-series analysis',
      yTitle: 'Value',
      data: [{ name: 'Observed' }, { name: 'Forecast' }],
    })
  })

  it('translates legacy control chart and acceptance curve labels without changing custom text', () => {
    const control: GraphModel = {
      kind: 'timeSeries',
      title: 'P-diagram',
      xTitle: 'Subgrupp',
      yTitle: 'P-diagram',
      sampleCount: 1,
      cumulativeAxis: false,
      data: [
        { type: 'scatter', name: 'P-diagram' },
        { type: 'scatter', name: 'Centrumlinje' },
      ],
    }
    expect(englishLegacyGraph(control)).toMatchObject({
      title: 'P chart',
      xTitle: 'Subgroup',
      yTitle: 'P chart',
      data: [{ name: 'P chart' }, { name: 'Center line' }],
    })
    const acceptance: GraphModel = {
      ...control,
      kind: 'ocCurve',
      title: 'OC-kurva',
      xTitle: 'Andel defekta (%)',
      yTitle: 'Sannolikhet att acceptera',
      sampleLabel: 'Stickprovsstorlek n = 50, acceptanstal c = 2',
      data: [{ type: 'scatter', name: 'Sannolikhet att acceptera' }],
    }
    expect(englishLegacyGraph(acceptance)).toMatchObject({
      title: 'OC curve',
      xTitle: 'Percent defective (%)',
      yTitle: 'Probability of acceptance',
      sampleLabel: 'Sample size n = 50, acceptance number c = 2',
      data: [{ name: 'Probability of acceptance' }],
    })
    const custom = { ...acceptance, title: 'My chart', sampleLabel: 'Min egen text' }
    expect(englishLegacyGraph(custom)).toBe(custom)
  })

  it('uses English titles and table headings for English graphs', () => {
    const table = buildGraph({ kind: 'table', categories: ['A', 'B', 'A'], language: 'en' })
    expect(table.title).toBe('Table')
    expect(table.data[0]).toMatchObject({ headers: ['Category', 'Count'] })
    expect(buildGraph({ kind: 'pie', categories: ['A'], language: 'en' }).title).toBe('Pie chart')
    expect(buildGraph({ kind: 'area', values: [1, 2], language: 'en' }).title).toBe('Area chart')
  })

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
    ).toThrow('Pareto frequencies must be non-negative integers.')
    expect(() =>
      buildGraph({
        kind: 'pareto',
        categoryCounts: [{ category: ' ', count: 1 }],
        language: 'sv',
      }),
    ).toThrow('Every positive Pareto frequency must have a category.')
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
    expect(table.data[0]).toMatchObject({ type: 'table', headers: ['Category', 'Count'] })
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
      'At least one numeric value is required for the chart.',
    )
    expect(() => buildGraph({ kind: 'bar', categories: [], language: 'sv' })).toThrow(
      'At least one categorical observation is required for the chart.',
    )
    expect(() => buildGraph({ kind: 'histogram', values: [Number.NaN], language: 'sv' })).toThrow(
      'The chart contains non-finite values.',
    )
  })
})
