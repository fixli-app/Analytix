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
    fixtureCount: 3,
    tolerance:
      'Statistic 5e-12 absolute; p 5e-9 absolute or 1e-9 relative; interval 5e-7 absolute.',
    note: 'SciPy 1.18.1: nonzero null, 90% interval, and small two-sided tail. Other inputs and assumptions are not fully verified.',
  },
  {
    methodId: 'two-sample-t',
    methodName: 'Two-sample t-test',
    status: 'externally-verified',
    source: ['hand-calculation', 'scipy'],
    fixtureCount: 3,
    tolerance:
      'Statistic 5e-12 absolute; p 5e-9 absolute or 1e-9 relative; interval 5e-7 absolute.',
    note: 'SciPy 1.18.1: unequal-size Welch test, nonzero null, 90% interval, and small two-sided tail. Other inputs and assumptions are not fully verified.',
  },
  {
    methodId: 'paired-t',
    methodName: 'Paired t-test',
    status: 'externally-verified',
    source: ['hand-calculation', 'scipy'],
    fixtureCount: 3,
    tolerance:
      'Statistic 5e-12 absolute; p 5e-9 absolute or 1e-9 relative; interval 5e-7 absolute.',
    note: 'SciPy 1.18.1: missing pair, nonzero null, 90% interval, and small two-sided tail. Other inputs and assumptions are not fully verified.',
  },
  {
    methodId: 'mann-whitney',
    methodName: 'Mann-Whitney test (asymptotic)',
    status: 'externally-verified',
    source: ['scipy'],
    fixtureCount: 5,
    tolerance:
      'U 1e-12 absolute; ordinary two-sided p-values 5e-12 absolute; p-values below 1e-8 within 2e-6 relative.',
    note: 'SciPy 1.18.1 asymptotic comparisons use two-sided inference with continuity correction and cover ties, unequal group sizes, missing observations, and a small p-value. Only U and p are externally compared; other inputs and assumptions remain unverified.',
  },
  {
    methodId: 'mann-whitney-exact',
    methodName: 'Mann-Whitney test (exact)',
    status: 'externally-verified',
    source: ['scipy'],
    fixtureCount: 3,
    tolerance: 'U and two-sided p-value 1e-12 absolute.',
    note: 'SciPy 1.18.1 exact comparisons cover selected untied samples, including a boundary U, unequal group sizes, and a singleton group. MeanStat exact inference is limited to at most 20 pooled observations and rejects ties; other inputs remain unverified.',
  },
  {
    methodId: 'pearson-correlation',
    methodName: 'Pearson correlation',
    status: 'externally-verified',
    source: ['hand-calculation', 'scipy'],
    fixtureCount: 6,
    tolerance:
      'Correlation, covariance and t statistic 5e-11 absolute; p 5e-9 absolute or 1e-8 relative for small values; interval limits 5e-7 absolute.',
    note: 'Six SciPy 1.18.1 cases compare correlation, sample covariance, t statistic, degrees of freedom, p-value and Fisher-z interval; they include missing pairs, minimum n, perfect correlation and a small p-value. Other cases and assumptions remain unverified.',
  },
  {
    methodId: 'chi-square-independence',
    methodName: 'Chi-square test of independence',
    status: 'externally-verified',
    source: ['scipy'],
    fixtureCount: 3,
    tolerance:
      'Statistic and expected counts 1e-11 absolute; ordinary p-values 1e-11 absolute; p-values below 1e-8 within 1e-9 relative.',
    note: 'SciPy 1.18.1 comparisons use Pearson chi-square without Yates correction and cover a 2-by-2 and a 3-by-3 table, including zero observed cells and a small p-value. Other table shapes, sparse-data inference and assumptions remain unverified.',
  },
  {
    methodId: 'chi-square-contingency',
    methodName: 'Chi-square test of independence',
    status: 'externally-verified',
    source: ['scipy'],
    fixtureCount: 3,
    tolerance:
      'Statistic, expected counts, cell percentages and standardized residuals 1e-11 absolute; ordinary p-values 1e-11 absolute; p-values below 1e-8 within 1e-9 relative.',
    note: 'SciPy 1.18.1 comparisons use Pearson chi-square without Yates correction and cover a 2-by-2 and a 3-by-3 table, including zero observed cells and a small p-value. Other table shapes, sparse-data inference and assumptions remain unverified.',
  },
  {
    methodId: 'chi-square-gof',
    methodName: 'Chi-square goodness-of-fit',
    status: 'externally-verified',
    source: ['hand-calculation', 'scipy'],
    fixtureCount: 3,
    tolerance:
      'Statistic and expected counts 1e-11 absolute; ordinary p-values 1e-11 absolute; p-values below 1e-8 within 1e-9 relative.',
    note: 'SciPy 1.18.1 comparisons cover equal probabilities, a specified model with a zero-observed category, and a small p-value. Small expected counts and other inputs or assumptions remain unverified.',
  },
  {
    methodId: 'one-way-anova',
    methodName: 'One-way ANOVA',
    status: 'externally-verified',
    source: ['hand-calculation', 'scipy'],
    fixtureCount: 11,
    tolerance:
      'F 5e-11 absolute; p 5e-9 absolute or 1e-8 relative in the tested two-group tail; Tukey p and 90%/95% intervals 5e-5 absolute; 99.99% interval 5e-4 absolute; selected directly integrated multi-group tails 1e-3 relative.',
    note: 'SciPy 1.18.1 fixtures and separate SciPy adaptive integration cover selected balanced and unbalanced groups, intervals, and small multi-group tails. Other inputs and assumptions remain unverified.',
  },
  {
    methodId: 'poisson-rate',
    methodName: 'Poisson rate / mean',
    status: 'fixture',
    source: ['hand-calculation'],
    fixtureCount: 1,
    tolerance: '1e-12',
    note: 'Hand-calculated rate fixture; a distribution mean alone does not independently verify this rate test.',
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

const resultMethodIds: Record<string, string> = {
  summary: 'descriptive',
  oneSampleT: 'one-sample-t',
  twoSampleT: 'two-sample-t',
  pairedT: 'paired-t',
  oneWayAnova: 'one-way-anova',
  correlation: 'pearson-correlation',
  chiSquare: 'chi-square-independence',
  contingencyTable: 'chi-square-contingency',
  chiSquareGoodnessOfFit: 'chi-square-gof',
  equivalence: 'equivalence-tost',
  oneSamplePoissonRate: 'poisson-rate',
}

export function verificationForResult(result: object): VerificationRecord | undefined {
  const fields = Object.entries(result)
    .filter(
      ([key, value]) =>
        !['title', 'columnName', 'createdAt', 'summary'].includes(key) && value != null,
    )
    .map(([key]) => key)
  if (fields.length > 1) return undefined
  const field = fields[0] ?? ('summary' in result && result.summary != null ? 'summary' : '')
  if (field === 'nonparametric' && 'nonparametric' in result) {
    const value = result.nonparametric
    if (
      typeof value === 'object' &&
      value !== null &&
      'kind' in value &&
      (value.kind === 'mannWhitney' || value.kind === 'exactMannWhitney')
    ) {
      return verificationRecord(
        value.kind === 'exactMannWhitney' ? 'mann-whitney-exact' : 'mann-whitney',
      )
    }
    return undefined
  }
  const methodId = Object.prototype.hasOwnProperty.call(resultMethodIds, field)
    ? resultMethodIds[field]
    : undefined
  return methodId ? verificationRecord(methodId) : undefined
}

export function verificationLabel(record: VerificationRecord | undefined): string {
  if (record?.status === 'externally-verified') return 'Reference checks: selected cases only'
  if (record?.status === 'fixture') return 'Fixture checks: selected cases only'
  return 'Unverified analysis'
}

export function verificationDescription(result: object): string {
  const record = verificationForResult(result)
  return record
    ? `Unverified analysis. ${verificationLabel(record)}. ${record.note} These checks do not verify this particular result or its assumptions.`
    : 'Unverified analysis. No verification details are linked to this result.'
}

export function verificationSummary(methodIds: readonly string[]) {
  const fixtureCount = methodIds.filter((id) => verificationRecord(id)?.status === 'fixture').length
  const externalCount = methodIds.filter(
    (id) => verificationRecord(id)?.status === 'externally-verified',
  ).length
  const unverifiedCount = methodIds.length - fixtureCount - externalCount
  return { fixtureCount, externalCount, unverifiedCount }
}
