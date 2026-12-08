import type { SheetColumn, SheetRow } from '../store/workbook'

export interface SampleDataset {
  id: string
  name: string
  description: string
  columns: SheetColumn[]
  rows: SheetRow[]
}

const columns = (
  names: string[],
  types: ('numeric' | 'text')[] = names.map(() => 'numeric'),
): SheetColumn[] =>
  names.map((name, index) => ({ id: `C${index + 1}`, name, type: types[index] ?? 'numeric' }))

const numericRows = (
  headers: SheetColumn[],
  values: readonly (readonly (number | string)[])[],
): SheetRow[] =>
  values.map((row) =>
    Object.fromEntries(headers.map((column, index) => [column.id, String(row[index] ?? '')])),
  )

const numeric = (id: string, name: string, values: readonly number[]): SampleDataset => {
  const headers = columns([name])
  return {
    id,
    name,
    description: `${values.length} hand-worked numeric observations.`,
    columns: headers,
    rows: numericRows(
      headers,
      values.map((value) => [value]),
    ),
  }
}

const datasets: SampleDataset[] = [
  numeric('descriptive-basics', 'Descriptive basics', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
  numeric('one-sample-t', 'One-sample t fixture', [2, 3, 5, 4, 6]),
  numeric('one-sample-z', 'One-sample Z fixture', [1, 2, 3, 4, 5]),
  numeric('paired-t', 'Paired t fixture', [10, 11, 13, 14, 16]),
  numeric('poisson-rate', 'Poisson rate fixture', [0, 1, 2, 3, 2, 1]),
  numeric('process-capability', 'Process capability fixture', [1, 2, 3, 4, 5, 6, 5, 4, 3, 2]),
  numeric('i-mr-control', 'I-MR control chart fixture', [1, 2, 3, 4, 5, 4, 3, 2, 10, 3]),
  numeric('time-trend', 'Linear time trend fixture', [4, 6, 8, 10, 12, 14, 16, 18]),
  numeric(
    'seasonal-series',
    'Seasonal series fixture',
    [10, 12, 14, 16, 12, 14, 16, 18, 14, 16, 18, 20],
  ),
  numeric('survival-times', 'Survival times fixture', [1, 2, 3, 4, 5, 6, 7, 8]),
]

const addCategorical = (
  id: string,
  name: string,
  headers: SheetColumn[],
  rows: readonly (readonly (number | string)[])[],
  description: string,
): void => {
  datasets.push({ id, name, description, columns: headers, rows: numericRows(headers, rows) })
}

addCategorical(
  'two-sample-t',
  'Two-sample t fixture',
  columns(['Group', 'Response'], ['text', 'numeric']),
  [
    ['A', 2],
    ['A', 3],
    ['A', 5],
    ['A', 4],
    ['A', 6],
    ['B', 3],
    ['B', 4],
    ['B', 6],
    ['B', 5],
    ['B', 7],
  ],
  'Two independent hand-worked groups.',
)
datasets[datasets.length - 1] = {
  id: 'paired-comparison',
  name: 'Paired comparison fixture',
  description: 'Five complete before/after pairs.',
  columns: columns(['Before', 'After']),
  rows: numericRows(columns(['Before', 'After']), [
    [10, 9],
    [11, 11],
    [13, 12],
    [14, 13],
    [16, 15],
  ]),
}

addCategorical(
  'anova-one-way',
  'One-way ANOVA fixture',
  columns(['Group', 'Response'], ['text', 'numeric']),
  [
    ['A', 1],
    ['A', 2],
    ['A', 3],
    ['B', 2],
    ['B', 3],
    ['B', 4],
    ['C', 3],
    ['C', 4],
    ['C', 5],
  ],
  'Three independent groups with a known hand-worked ANOVA pattern.',
)
addCategorical(
  'anova-two-way',
  'Two-way ANOVA fixture',
  columns(['Factor A', 'Factor B', 'Response'], ['text', 'text', 'numeric']),
  [
    ['A', 'low', 5],
    ['A', 'low', 7],
    ['A', 'high', 8],
    ['A', 'high', 10],
    ['B', 'low', 11],
    ['B', 'low', 15],
    ['B', 'high', 18],
    ['B', 'high', 20],
  ],
  'Unbalanced 2×2 fixture with a covariate-ready response.',
)
addCategorical(
  'regression-linear',
  'Linear regression fixture',
  columns(['X', 'Z', 'Y']),
  [
    [-2, -1, 5],
    [-1, 0, 7],
    [0, 1, 9],
    [1, 2, 11],
    [2, 3, 13],
  ],
  'Three-column numeric fixture for multiple linear regression.',
)
addCategorical(
  'logistic-regression',
  'Logistic regression fixture',
  columns(['X', 'Outcome'], ['numeric', 'text']),
  [
    [1, '0'],
    [2, '0'],
    [3, '0'],
    [4, '1'],
    [5, '1'],
    [6, '1'],
  ],
  'Binary logistic fixture.',
)
addCategorical(
  'poisson-regression',
  'Poisson regression fixture',
  columns(['Exposure', 'X', 'Count'], ['numeric', 'numeric', 'numeric']),
  [
    [10, 1, 2],
    [10, 2, 3],
    [10, 3, 5],
    [10, 4, 7],
  ],
  'Poisson counts with exposure.',
)
addCategorical(
  'correlation',
  'Correlation fixture',
  columns(['X', 'Y']),
  [
    [1, 2],
    [2, 4],
    [3, 6],
    [4, 8],
    [5, 10],
  ],
  'Perfect positive Pearson correlation fixture.',
)
addCategorical(
  'chi-square-independence',
  'Chi-square independence fixture',
  columns(['Row', 'Column'], ['text', 'text']),
  [
    ['A', 'X'],
    ['A', 'X'],
    ['A', 'Y'],
    ['A', 'Y'],
    ['B', 'X'],
    ['B', 'Y'],
    ['B', 'Y'],
    ['B', 'Y'],
  ],
  'Classic small contingency-table fixture.',
)
addCategorical(
  'attribute-agreement',
  'Attribute agreement fixture',
  columns(['Item', 'Appraiser A', 'Appraiser B', 'Standard'], ['text', 'text', 'text', 'text']),
  [
    ['I1', 'Good', 'Good', 'Good'],
    ['I2', 'Bad', 'Bad', 'Bad'],
    ['I3', 'Good', 'Bad', 'Good'],
    ['I4', 'Bad', 'Bad', 'Bad'],
  ],
  'Attribute agreement with repeated items.',
)
addCategorical(
  'gage-rr',
  'Crossed Gage R&R fixture',
  columns(['Part', 'Operator', 'Measurement'], ['text', 'text', 'numeric']),
  [
    ['P1', 'A', 9.9],
    ['P1', 'A', 10.1],
    ['P1', 'B', 10.0],
    ['P1', 'B', 10.2],
    ['P2', 'A', 12.0],
    ['P2', 'A', 12.2],
    ['P2', 'B', 12.1],
    ['P2', 'B', 12.3],
  ],
  'Balanced crossed Gage R&R fixture.',
)
addCategorical(
  'doe-two-level',
  'Two-level DOE fixture',
  columns(['A', 'B', 'Response']),
  [
    [-1, -1, 10],
    [-1, 1, 14],
    [1, -1, 12],
    [1, 1, 18],
  ],
  'Orthogonal two-factor DOE response.',
)
addCategorical(
  'survival-events',
  'Right-censored survival fixture',
  columns(['Time', 'Status', 'Group'], ['numeric', 'numeric', 'text']),
  [
    [1, 1, 'A'],
    [2, 1, 'A'],
    [3, 0, 'A'],
    [4, 1, 'A'],
    [5, 1, 'B'],
    [6, 1, 'B'],
    [7, 0, 'B'],
    [8, 1, 'B'],
  ],
  'Right-censored time-to-event fixture.',
)
addCategorical(
  'control-p-chart',
  'P-chart fixture',
  columns(['Subgroup', 'Defects', 'Units'], ['text', 'numeric', 'numeric']),
  [
    ['S1', 2, 100],
    ['S2', 3, 100],
    ['S3', 1, 100],
    ['S4', 4, 100],
    ['S5', 2, 100],
  ],
  'Attribute control-chart fixture.',
)
addCategorical(
  'acceptance-sampling',
  'Acceptance sampling fixture',
  columns(['Lot', 'Defects', 'Sample size'], ['text', 'numeric', 'numeric']),
  [
    ['Lot 1', 1, 50],
    ['Lot 2', 3, 50],
    ['Lot 3', 0, 50],
    ['Lot 4', 2, 50],
  ],
  'Acceptance-sampling planning fixture.',
)
addCategorical(
  'multivariate-pca',
  'PCA/K-means fixture',
  columns(['X', 'Y', 'Z']),
  [
    [1, 1, 2],
    [2, 2, 3],
    [3, 4, 1],
    [9, 9, 8],
    [10, 11, 7],
    [11, 10, 9],
  ],
  'Two separated clusters for PCA/K-means.',
)
addCategorical(
  'quality-oee',
  'OEE fixture',
  columns(
    ['Plan time', 'Downtime', 'Ideal cycle', 'Produced', 'Good', 'Demand'],
    ['numeric', 'numeric', 'numeric', 'numeric', 'numeric', 'numeric'],
  ),
  [[480, 60, 0.5, 840, 820, 800]],
  'OEE and takt planning fixture.',
)

export function sampleDatasets(): SampleDataset[] {
  return datasets.map((dataset) => ({
    ...dataset,
    columns: dataset.columns.map((column) => ({ ...column })),
    rows: dataset.rows.map((row) => ({ ...row })),
  }))
}
