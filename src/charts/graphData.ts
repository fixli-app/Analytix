import jStat from 'jstat'

export type GraphBuilderKind =
  | 'histogram'
  | 'boxplot'
  | 'individual'
  | 'scatter'
  | 'bar'
  | 'pareto'
  | 'ecdf'
  | 'normalQQ'
  | 'timeSeries'
  | 'violin'
  | 'line'
  | 'bubble'
  | 'scatter3d'
  | 'heatmap'
  | 'stackedColumn'
  | 'clusteredColumn'
  | 'stackedBar'
  | 'clusteredBar'
  | 'percentStackedColumn'
  | 'percentStackedBar'
  | 'area'
  | 'stackedArea'
  | 'percentStackedArea'
  | 'funnel'
  | 'waterfall'
  | 'pie'
  | 'doughnut'
  | 'gauge'
  | 'card'
  | 'table'

export type GraphKind = GraphBuilderKind | 'survival' | 'autocorrelation' | 'powerCurve' | 'ocCurve'

export interface GraphTrace {
  type:
    | 'histogram'
    | 'box'
    | 'violin'
    | 'scatter'
    | 'bar'
    | 'scatter3d'
    | 'heatmap'
    | 'pie'
    | 'funnel'
    | 'waterfall'
    | 'indicator'
    | 'table'
  name: string
  x?: (number | string)[]
  y?: (number | string)[]
  mode?: 'markers' | 'lines+markers' | 'lines'
  lineShape?: 'hv'
  lineDash?: 'solid' | 'dash' | 'dot' | 'dashdot'
  color?: string
  fill?: 'tonexty'
  fillColor?: string
  showLegend?: boolean
  yAxis?: 'y2'
  z?: number[]
  size?: number[]
  labels?: string[]
  values?: number[]
  value?: number
  target?: number
  text?: string
  hole?: number
  orientation?: 'v' | 'h'
  headers?: string[]
  cells?: (string | number)[][]
}

export interface GraphModel {
  kind: GraphKind
  stableKey?: object
  title: string
  xTitle: string
  yTitle: string
  sampleCount: number
  sampleLabel?: string
  data: GraphTrace[]
  cumulativeAxis: boolean
}

export interface GraphInput {
  kind: GraphBuilderKind
  values?: readonly (number | null | undefined)[]
  xValues?: readonly (number | null | undefined)[]
  zValues?: readonly (number | null | undefined)[]
  categories?: readonly (string | null | undefined)[]
  categoryCounts?: readonly { category: string; count: number }[]
  language: string
}

export function buildGraph(input: GraphInput): GraphModel {
  const isSwedish = input.language === 'sv'
  const numeric = input.values ? numericValues(input.values) : []
  const categorical = input.categories ?? []

  switch (input.kind) {
    case 'histogram': {
      requireNumeric(numeric)
      return model(input.kind, isSwedish, numeric.length, [
        { type: 'histogram', name: isSwedish ? 'Frekvens' : 'Frequency', x: numeric },
      ])
    }
    case 'boxplot':
    case 'individual': {
      const paired = pairWithCategories(input.values ?? [], categorical)
      if (categorical.length > 0 && paired.length === 0) {
        throw new Error(
          'Inga kompletta numeriska observationer med gruppvärden finns för diagrammet.',
        )
      }
      requireNumeric(paired.length ? paired.map((point) => point.value) : numeric)
      if (categorical.length > 0) {
        const groups = groupByCategory(paired)
        return model(
          input.kind,
          isSwedish,
          paired.length,
          input.kind === 'boxplot'
            ? groups.map(([name, values]) => ({ type: 'box', name, y: values }))
            : groups.map(([name, values]) => ({
                type: 'scatter',
                mode: 'markers',
                name,
                x: values.map(() => name),
                y: values,
              })),
        )
      }
      return model(input.kind, isSwedish, numeric.length, [
        input.kind === 'boxplot'
          ? { type: 'box', name: isSwedish ? 'Mätvärden' : 'Measurements', y: numeric }
          : {
              type: 'scatter',
              mode: 'markers',
              name: isSwedish ? 'Mätvärde' : 'Measurement',
              x: numeric.map((_, index) => index + 1),
              y: numeric,
            },
      ])
    }
    case 'scatter': {
      const pairCount = Math.min(input.values?.length ?? 0, input.xValues?.length ?? 0)
      const points: { x: number; y: number }[] = []
      for (let index = 0; index < pairCount; index += 1) {
        const x = input.xValues?.[index]
        const y = input.values?.[index]
        if (x === null || x === undefined || y === null || y === undefined) continue
        if (!Number.isFinite(x) || !Number.isFinite(y)) {
          throw new Error('Punktdiagrammet innehåller värden som inte är ändliga tal.')
        }
        points.push({ x, y })
      }
      requireNumeric(points.map((point) => point.x))
      return model(input.kind, isSwedish, points.length, [
        {
          type: 'scatter',
          mode: 'markers',
          name: isSwedish ? 'Observationer' : 'Observations',
          x: points.map((point) => point.x),
          y: points.map((point) => point.y),
        },
      ])
    }
    case 'bar':
    case 'pareto': {
      const validCategories = categorical.filter(isCategory)
      const counts = input.categoryCounts
        ? aggregateCategoryCounts(input.categoryCounts)
        : countCategories(validCategories)
      const total = counts.reduce((sum, item) => sum + item.count, 0)
      if (counts.length === 0 || total === 0)
        throw new Error('Minst en kategorisk observation krävs för diagrammet.')
      const ordered =
        input.kind === 'pareto'
          ? [...counts].sort(
              (left, right) => right.count - left.count || left.name.localeCompare(right.name),
            )
          : counts
      const labels = ordered.map((item) => item.name)
      const frequencies = ordered.map((item) => item.count)
      const data: GraphTrace[] = [
        {
          type: 'bar',
          name: isSwedish ? 'Frekvens' : 'Frequency',
          x: labels,
          y: frequencies,
        },
      ]
      if (input.kind === 'pareto') {
        let cumulative = 0
        data.push({
          type: 'scatter',
          mode: 'lines+markers',
          name: isSwedish ? 'Kumulativ procent' : 'Cumulative percent',
          x: labels,
          y: frequencies.map((frequency) => {
            cumulative += frequency
            return (100 * cumulative) / total
          }),
          yAxis: 'y2',
        })
      }
      return model(input.kind, isSwedish, total, data)
    }
    case 'pie':
    case 'doughnut': {
      const counts = countCategories(categorical.filter(isCategory))
      if (counts.length === 0)
        throw new Error('Minst en kategorisk observation krävs för diagrammet.')
      return model(
        input.kind,
        isSwedish,
        counts.reduce((sum, item) => sum + item.count, 0),
        [
          {
            type: 'pie',
            hole: input.kind === 'doughnut' ? 0.55 : 0,
            name:
              input.kind === 'doughnut'
                ? isSwedish
                  ? 'Ringdiagram'
                  : 'Doughnut chart'
                : isSwedish
                  ? 'Cirkeldiagram'
                  : 'Pie chart',
            labels: counts.map((item) => item.name),
            values: counts.map((item) => item.count),
          },
        ],
      )
    }
    case 'funnel': {
      const counts = countCategories(categorical.filter(isCategory))
      if (counts.length === 0)
        throw new Error('Minst en kategorisk observation krävs för trattdiagrammet.')
      return model(
        input.kind,
        isSwedish,
        counts.reduce((sum, item) => sum + item.count, 0),
        [
          {
            type: 'funnel',
            name: isSwedish ? 'Tratt' : 'Funnel',
            labels: counts.map((item) => item.name),
            values: counts.map((item) => item.count),
          },
        ],
      )
    }
    case 'waterfall': {
      requireNumeric(numeric)
      const changes = numeric.map((value, index) => ({
        name: `${isSwedish ? 'Steg' : 'Step'} ${index + 1}`,
        value,
      }))
      return model(input.kind, isSwedish, numeric.length, [
        {
          type: 'waterfall',
          name: isSwedish ? 'Förändringar' : 'Changes',
          labels: changes.map((item) => item.name),
          values: changes.map((item) => item.value),
        },
      ])
    }
    case 'gauge':
    case 'card': {
      requireNumeric(numeric)
      const value = numeric.reduce((sum, item) => sum + item, 0) / numeric.length
      return model(input.kind, isSwedish, numeric.length, [
        {
          type: 'indicator',
          name:
            input.kind === 'gauge' ? (isSwedish ? 'Mätare' : 'Gauge') : isSwedish ? 'Kort' : 'Card',
          value,
          target: 0,
          text: isSwedish ? 'Medelvärde' : 'Mean',
        },
      ])
    }
    case 'table': {
      const headers = categorical.length > 0 ? ['Kategori', 'Antal'] : ['Värde']
      const cells =
        categorical.length > 0
          ? countCategories(categorical.filter(isCategory)).map((item) => [item.name, item.count])
          : numeric.map((value) => [value])
      return model(input.kind, isSwedish, cells.length, [
        { type: 'table', name: isSwedish ? 'Tabell' : 'Table', headers, cells },
      ])
    }
    case 'stackedColumn':
    case 'clusteredColumn':
    case 'percentStackedColumn':
    case 'stackedBar':
    case 'clusteredBar':
    case 'percentStackedBar': {
      const counts = countCategories(categorical.filter(isCategory))
      if (counts.length === 0)
        throw new Error('Minst en kategorisk observation krävs för stapeldiagrammet.')
      const horizontal = input.kind.includes('Bar')
      const percent = input.kind.startsWith('percent')
      const total = counts.reduce((sum, item) => sum + item.count, 0)
      return model(input.kind, isSwedish, total, [
        {
          type: 'bar',
          name: isSwedish ? 'Frekvens' : 'Frequency',
          x: horizontal ? counts.map((item) => item.count) : counts.map((item) => item.name),
          y: horizontal
            ? counts.map((item) => item.name)
            : counts.map((item) => (percent ? (100 * item.count) / total : item.count)),
          orientation: horizontal ? 'h' : 'v',
        },
      ])
    }
    case 'area':
    case 'stackedArea':
    case 'percentStackedArea': {
      requireNumeric(numeric)
      const total = numeric.reduce((sum, value) => sum + value, 0)
      return model(input.kind, isSwedish, numeric.length, [
        {
          type: 'scatter',
          mode: 'lines',
          name: isSwedish ? 'Yta' : 'Area',
          x: numeric.map((_, index) => index + 1),
          y: numeric.map((value) =>
            input.kind === 'percentStackedArea' && total !== 0 ? (100 * value) / total : value,
          ),
          fill: 'tonexty',
        },
      ])
    }
    case 'ecdf': {
      requireNumeric(numeric)
      const ordered = [...numeric].sort((left, right) => left - right)
      return model(input.kind, isSwedish, ordered.length, [
        {
          type: 'scatter',
          mode: 'lines',
          lineShape: 'hv',
          name: isSwedish ? 'Empirisk CDF' : 'Empirical CDF',
          x: ordered,
          y: ordered.map((_, index) => (index + 1) / ordered.length),
        },
      ])
    }
    case 'normalQQ': {
      requireNumeric(numeric)
      const ordered = [...numeric].sort((left, right) => left - right)
      const { mean, standardDeviation } = numericSummary(ordered)
      const theoreticalQuantiles = ordered.map((_, index) =>
        jStat.normal.inv((index + 0.625) / (ordered.length + 0.25), 0, 1),
      )
      return model(input.kind, isSwedish, ordered.length, [
        {
          type: 'scatter',
          mode: 'markers',
          name: isSwedish ? 'Observerade kvantiler' : 'Observed quantiles',
          x: theoreticalQuantiles,
          y: ordered,
        },
        {
          type: 'scatter',
          mode: 'lines',
          name: isSwedish ? 'Normal referenslinje' : 'Normal reference line',
          x: theoreticalQuantiles,
          y: theoreticalQuantiles.map((quantile) => mean + quantile * standardDeviation),
        },
      ])
    }
    case 'line': {
      const observations = (input.values ?? [])
        .map((value, index) => ({ value, observation: index + 1 }))
        .filter(
          (point): point is { value: number; observation: number } =>
            point.value != null && Number.isFinite(point.value),
        )
      requireNumeric(observations.map((point) => point.value))
      return model(input.kind, isSwedish, observations.length, [
        {
          type: 'scatter',
          mode: 'lines+markers',
          name: isSwedish ? 'Linje' : 'Line',
          x: observations.map((point) => point.observation),
          y: observations.map((point) => point.value),
        },
      ])
    }
    case 'violin': {
      const paired = pairWithCategories(input.values ?? [], categorical)
      if (categorical.length > 0) {
        const groups = groupByCategory(paired)
        return model(
          input.kind,
          isSwedish,
          paired.length,
          groups.map(([name, values]) => ({
            type: 'violin',
            name,
            x: values.map(() => name),
            y: values,
          })),
        )
      }
      requireNumeric(numeric)
      return model(input.kind, isSwedish, numeric.length, [
        { type: 'violin', name: isSwedish ? 'Mätvärden' : 'Measurements', y: numeric },
      ])
    }
    case 'scatter3d': {
      const pairCount = Math.min(
        input.xValues?.length ?? 0,
        input.values?.length ?? 0,
        input.zValues?.length ?? 0,
      )
      const points: { x: number; y: number; z: number }[] = []
      for (let index = 0; index < pairCount; index += 1) {
        const x = input.xValues?.[index]
        const y = input.values?.[index]
        const z = input.zValues?.[index]
        if (
          x == null ||
          y == null ||
          z == null ||
          !Number.isFinite(x) ||
          !Number.isFinite(y) ||
          !Number.isFinite(z)
        )
          continue
        points.push({ x, y, z })
      }
      requireNumeric(points.map((point) => point.x))
      return model(input.kind, isSwedish, points.length, [
        {
          type: 'scatter3d',
          name: isSwedish ? '3D-punkter' : '3D points',
          x: points.map((point) => point.x),
          y: points.map((point) => point.y),
          z: points.map((point) => point.z),
        },
      ])
    }
    case 'heatmap': {
      requireNumeric(numeric)
      const xValues =
        input.xValues?.filter(
          (value): value is number => value != null && Number.isFinite(value),
        ) ?? []
      return model(input.kind, isSwedish, numeric.length, [
        {
          type: 'heatmap',
          name: isSwedish ? 'Heatmap' : 'Heatmap',
          x: xValues.length > 0 ? xValues : numeric.map((_, index) => index + 1),
          y: numeric,
          z: numeric,
        },
      ])
    }
    case 'bubble': {
      const pairCount = Math.min(input.values?.length ?? 0, input.xValues?.length ?? 0)
      const points: { x: number; y: number; size: number }[] = []
      for (let index = 0; index < pairCount; index += 1) {
        const x = input.xValues?.[index]
        const y = input.values?.[index]
        if (x == null || y == null || !Number.isFinite(x) || !Number.isFinite(y)) continue
        points.push({ x, y, size: Math.max(5, Math.min(30, 5 + Math.sqrt(Math.abs(y)) * 3)) })
      }
      requireNumeric(points.map((point) => point.x))
      return model(input.kind, isSwedish, points.length, [
        {
          type: 'scatter',
          mode: 'markers',
          name: isSwedish ? 'Bubblor' : 'Bubbles',
          x: points.map((point) => point.x),
          y: points.map((point) => point.y),
          size: points.map((point) => point.size),
        },
      ])
    }
    case 'timeSeries': {
      const observations = (input.values ?? [])
        .map((value, index) => ({ value, observation: index + 1 }))
        .filter(
          (point): point is { value: number; observation: number } =>
            point.value !== null && point.value !== undefined,
        )
      if (observations.some((point) => !Number.isFinite(point.value))) {
        throw new Error('Tidsserien innehåller värden som inte är ändliga tal.')
      }
      requireNumeric(observations.map((point) => point.value))
      return model(input.kind, isSwedish, observations.length, [
        {
          type: 'scatter',
          mode: 'lines+markers',
          name: isSwedish ? 'Mätvärde' : 'Measurement',
          x: observations.map((point) => point.observation),
          y: observations.map((point) => point.value),
        },
      ])
    }
  }
}

function model(
  kind: GraphBuilderKind,
  isSwedish: boolean,
  sampleCount: number,
  data: GraphTrace[],
): GraphModel {
  const labels: Record<GraphBuilderKind, [string, string, string]> = {
    histogram: [
      isSwedish ? 'Histogram' : 'Histogram',
      isSwedish ? 'Mätvärde' : 'Measurement',
      isSwedish ? 'Frekvens' : 'Frequency',
    ],
    boxplot: [
      isSwedish ? 'Lådagram' : 'Boxplot',
      isSwedish ? 'Grupp' : 'Group',
      isSwedish ? 'Mätvärde' : 'Measurement',
    ],
    individual: [
      isSwedish ? 'Individvärdediagram' : 'Individual value plot',
      isSwedish ? 'Grupp / observation' : 'Group / observation',
      isSwedish ? 'Mätvärde' : 'Measurement',
    ],
    scatter: [
      isSwedish ? 'Punktdiagram' : 'Scatterplot',
      isSwedish ? 'X-värde' : 'X value',
      isSwedish ? 'Y-värde' : 'Y value',
    ],
    bar: [
      isSwedish ? 'Stapeldiagram' : 'Bar chart',
      isSwedish ? 'Kategori' : 'Category',
      isSwedish ? 'Frekvens' : 'Frequency',
    ],
    pareto: [
      'Pareto',
      isSwedish ? 'Kategori' : 'Category',
      isSwedish ? 'Frekvens / kumulativ procent' : 'Frequency / cumulative percent',
    ],
    ecdf: [
      isSwedish ? 'Empirisk fördelningsfunktion' : 'Empirical CDF',
      isSwedish ? 'Mätvärde' : 'Measurement',
      'F(x)',
    ],
    normalQQ: [
      isSwedish ? 'Normal Q-Q-diagram' : 'Normal Q-Q plot',
      isSwedish ? 'Teoretisk normal kvantil' : 'Theoretical normal quantile',
      isSwedish ? 'Observerad kvantil' : 'Observed quantile',
    ],
    timeSeries: [
      isSwedish ? 'Tidsseriediagram' : 'Time series plot',
      isSwedish ? 'Observation' : 'Observation',
      isSwedish ? 'Mätvärde' : 'Measurement',
    ],
    line: [
      isSwedish ? 'Linjediagram' : 'Line chart',
      isSwedish ? 'Observation' : 'Observation',
      isSwedish ? 'Mätvärde' : 'Measurement',
    ],
    violin: [
      isSwedish ? 'Violinplot' : 'Violin plot',
      isSwedish ? 'Grupp' : 'Group',
      isSwedish ? 'Mätvärde' : 'Measurement',
    ],
    bubble: [
      isSwedish ? 'Bubbeldiagram' : 'Bubble chart',
      isSwedish ? 'X-värde' : 'X value',
      isSwedish ? 'Y-värde / storlek' : 'Y value / size',
    ],
    scatter3d: [
      isSwedish ? '3D-punktdiagram' : '3D scatterplot',
      isSwedish ? 'X-värde' : 'X value',
      isSwedish ? 'Y-värde' : 'Y value',
    ],
    heatmap: ['Heatmap', isSwedish ? 'Kolumn' : 'Column', isSwedish ? 'Rader' : 'Rows'],
    stackedColumn: ['Staplat kolumndiagram', 'Category', 'Frequency'],
    clusteredColumn: ['Grupperat kolumndiagram', 'Category', 'Frequency'],
    stackedBar: ['Staplat liggande stapeldiagram', 'Frequency', 'Category'],
    clusteredBar: ['Grupperat liggande stapeldiagram', 'Frequency', 'Category'],
    percentStackedColumn: ['100% staplat kolumndiagram', 'Category', 'Percent'],
    percentStackedBar: ['100% staplat liggande stapeldiagram', 'Percent', 'Category'],
    area: ['Ytdiagram', 'Observation', 'Value'],
    stackedArea: ['Staplat ytdiagram', 'Observation', 'Value'],
    percentStackedArea: ['100% staplat ytdiagram', 'Observation', 'Percent'],
    funnel: ['Trattdiagram', 'Stage', 'Count'],
    waterfall: ['Vattenfallsdiagram', 'Step', 'Change'],
    pie: ['Cirkeldiagram', 'Category', 'Count'],
    doughnut: ['Ringdiagram', 'Category', 'Count'],
    gauge: ['Mätare', 'Value', ''],
    card: ['Kort', 'Value', ''],
    table: ['Tabell', 'Row', 'Value'],
  }
  const [title, xTitle, yTitle] = labels[kind]
  return { kind, title, xTitle, yTitle, sampleCount, data, cumulativeAxis: kind === 'pareto' }
}

function numericSummary(values: readonly number[]) {
  let mean = 0
  let sumSquaredDifferences = 0
  values.forEach((value, index) => {
    const delta = value - mean
    mean += delta / (index + 1)
    sumSquaredDifferences += delta * (value - mean)
  })
  return {
    mean,
    standardDeviation: Math.sqrt(sumSquaredDifferences / (values.length - 1)),
  }
}

function numericValues(values: readonly (number | null | undefined)[]): number[] {
  const present = values.filter(isPresent)
  if (present.some((value) => !Number.isFinite(value))) {
    throw new Error('Diagrammet innehåller värden som inte är ändliga tal.')
  }
  return present
}

function requireNumeric(values: readonly number[]) {
  if (values.length === 0) throw new Error('Minst ett numeriskt värde krävs för diagrammet.')
}

function pairWithCategories(
  values: readonly (number | null | undefined)[],
  categories: readonly (string | null | undefined)[],
): { value: number; category: string }[] {
  if (categories.length === 0) return []
  const points: { value: number; category: string }[] = []
  for (let index = 0; index < Math.min(values.length, categories.length); index += 1) {
    const value = values[index]
    const category = categories[index]
    if (
      value === null ||
      value === undefined ||
      category === null ||
      category === undefined ||
      category === ''
    )
      continue
    if (!Number.isFinite(value))
      throw new Error('Diagrammet innehåller värden som inte är ändliga tal.')
    points.push({ value, category })
  }
  return points
}

function groupByCategory(
  points: readonly { value: number; category: string }[],
): [string, number[]][] {
  const groups = new Map<string, number[]>()
  points.forEach(({ category, value }) => {
    const values = groups.get(category) ?? []
    values.push(value)
    groups.set(category, values)
  })
  return [...groups.entries()].sort(([left], [right]) => left.localeCompare(right))
}

function countCategories(categories: readonly (string | null | undefined)[]) {
  const counts = new Map<string, number>()
  categories.forEach((category) => {
    if (!isPresent(category) || category === '') return
    counts.set(category, (counts.get(category) ?? 0) + 1)
  })
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => left.name.localeCompare(right.name))
}

function aggregateCategoryCounts(entries: readonly { category: string; count: number }[]) {
  const counts = new Map<string, number>()
  entries.forEach(({ category, count }) => {
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new Error('Paretofrekvenser måste vara icke-negativa heltal.')
    }
    if (count === 0) return
    const name = category.trim()
    if (!name) throw new Error('Varje positiv Paretofrekvens måste ha en kategori.')
    counts.set(name, (counts.get(name) ?? 0) + count)
  })
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => left.name.localeCompare(right.name))
}

function isPresent<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined
}

function isCategory(value: string | null | undefined): value is string {
  return value !== null && value !== undefined && value.length > 0
}
