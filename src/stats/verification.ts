export type VerificationSource = 'hand-calculation' | 'nist' | 'r' | 'scipy' | 'minitab'

export type VerificationStatus = 'unverified' | 'fixture' | 'externally-verified'

export interface VerificationRecord {
  methodId: string
  methodName: string
  status: VerificationStatus
  source: VerificationSource[]
  fixtureCount: number
  tolerance?: string
  note: string
}

const records: VerificationRecord[] = [
  {
    methodId: 'descriptive',
    methodName: 'Descriptive statistics',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 1,
    tolerance: '1e-12',
    note: 'Hand-calculated mean, variance, quartile, and range fixtures.',
  },
  {
    methodId: 'one-sample-t',
    methodName: 'One-sample t-test',
    status: 'externally-verified',
    source: ['hand-calculation', 'scipy'],
    fixtureCount: 2,
    tolerance: '1e-12',
    note: 'Passed hand-calculated and SciPy 1.18.1 statistic/p-value comparisons.',
  },
  {
    methodId: 'two-sample-t',
    methodName: 'Two-sample t-test',
    status: 'externally-verified',
    source: ['hand-calculation', 'scipy'],
    fixtureCount: 2,
    tolerance: '1e-12',
    note: 'Passed SciPy 1.18.1 Welch statistic fixture.',
  },
  {
    methodId: 'mann-whitney',
    methodName: 'Mann-Whitney test',
    status: 'externally-verified',
    source: ['hand-calculation', 'scipy'],
    fixtureCount: 1,
    tolerance: '1e-12',
    note: 'Passed SciPy 1.18.1 U-statistic fixture.',
  },
  {
    methodId: 'pearson-correlation',
    methodName: 'Pearson correlation',
    status: 'externally-verified',
    source: ['hand-calculation', 'scipy'],
    fixtureCount: 1,
    tolerance: '1e-12',
    note: 'Passed SciPy 1.18.1 correlation fixture.',
  },
  {
    methodId: 'chi-square-gof',
    methodName: 'Chi-square goodness-of-fit',
    status: 'externally-verified',
    source: ['hand-calculation', 'scipy'],
    fixtureCount: 1,
    tolerance: '1e-12',
    note: 'Passed SciPy 1.18.1 chi-square statistic fixture.',
  },
  {
    methodId: 'one-way-anova',
    methodName: 'One-way ANOVA',
    status: 'externally-verified',
    source: ['hand-calculation', 'scipy'],
    fixtureCount: 1,
    tolerance: '1e-12',
    note: 'Passed SciPy 1.18.1 one-way F-statistic fixture.',
  },
  {
    methodId: 'poisson-rate',
    methodName: 'Poisson rate / mean',
    status: 'externally-verified',
    source: ['hand-calculation', 'scipy'],
    fixtureCount: 1,
    tolerance: '1e-12',
    note: 'Passed SciPy 1.18.1 Poisson mean fixture.',
  },
  {
    methodId: 'gage-rr-crossed',
    methodName: 'Crossed Gage R&R',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 1,
    tolerance: 'documented in test',
    note: 'Balanced fixture only; Minitab/R/NIST-equivalent output not independently compared.',
  },
  {
    methodId: 'gage-rr-nested',
    methodName: 'Nested Gage R&R',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 1,
    tolerance: 'documented in test',
    note: 'Balanced nested fixture only.',
  },
  {
    methodId: 'cox',
    methodName: 'Cox proportional hazards',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 1,
    tolerance: 'documented in test',
    note: 'Partial-likelihood convergence fixture only.',
  },
  {
    methodId: 'equivalence-tost',
    methodName: 'Equivalence TOST',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 3,
    tolerance: '1e-12',
    note: 'One-sample, two-sample, and paired fixtures.',
  },
  {
    methodId: 'graph-variants',
    methodName: 'Line, violin, bubble, 3D and heatmap graphs',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 5,
    tolerance: 'exact trace/point expectations',
    note: 'Fixture-tested trace structures; Plotly image export and browser rendering remain checked separately.',
  },
  {
    methodId: 'power-t-anova',
    methodName: 't and one-way ANOVA power approximations',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 3,
    tolerance: 'documented in test',
    note: 'Approximation methods only; exact noncentral t/F reference verification remains pending.',
  },
  {
    methodId: 'cox-ties-residuals',
    methodName: 'Cox tied-event and residual diagnostics',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 3,
    tolerance: 'documented in test',
    note: 'Breslow tied-event and martingale residual fixture only; PH diagnostics and external Cox references remain pending.',
  },
  {
    methodId: 'taguchi-doe',
    methodName: 'Taguchi arrays and S/N ratio tools',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 7,
    tolerance: 'exact array/desirability expectations',
    note: 'Balanced arrays and hand-calculated S/N/desirability fixtures only.',
  },
  {
    methodId: 'browser-workbook-benchmark',
    methodName: 'Chromium 50k/500k workbook state benchmark',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 1,
    tolerance: 'row/index invariants; elapsed ms reported',
    note: 'Measures store replaceData mutation in Chromium; not a real scroll/edit/IndexedDB benchmark claim.',
  },
  {
    methodId: 'browser-500k-edit-idb',
    methodName: 'Chromium 500k-row edit and IndexedDB save/load benchmark',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 1,
    tolerance: 'row/last-value/undo and loaded-row invariants',
    note: 'Playwright store edit plus IndexedDB save/load measured; virtual scroll/paste remain separate browser checks.',
  },
  {
    methodId: 'browser-500k-virtual-scroll',
    methodName: 'Chromium 500k-row virtual scroll, edit, and TSV paste',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 1,
    tolerance: 'last-row visibility/value and rendered-row bound',
    note: 'Playwright verified virtualized DOM remains under 100 cells, final row can be edited, and 20k TSV paste reaches workbook state; timings are environment-specific.',
  },
  {
    methodId: 'zone-chart',
    methodName: 'Zone control chart',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 2,
    tolerance: 'exact rule output',
    note: 'Minimum observations and side-run fixture.',
  },
]

export function verificationRecords(): VerificationRecord[] {
  return records.map((record) => ({ ...record, source: [...record.source] }))
}

export function verificationRecord(methodId: string): VerificationRecord | undefined {
  const record = records.find((item) => item.methodId === methodId)
  return record ? { ...record, source: [...record.source] } : undefined
}

export function verificationSummary(methodIds: readonly string[]) {
  const fixtureCount = methodIds.filter((id) => verificationRecord(id)?.status === 'fixture').length
  const externalCount = methodIds.filter(
    (id) => verificationRecord(id)?.status === 'externally-verified',
  ).length
  const unverifiedCount = methodIds.length - fixtureCount - externalCount
  return { fixtureCount, externalCount, unverifiedCount }
}
