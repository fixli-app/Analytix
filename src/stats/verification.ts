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
