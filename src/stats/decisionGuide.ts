export type AnalysisGoal =
  | 'compare-means'
  | 'compare-proportions'
  | 'normality'
  | 'variation'
  | 'relationship'
  | 'control'
  | 'capability'
  | 'msa'
  | 'survival'
  | 'forecast'

export interface DecisionRecommendation {
  id: string
  name: string
  reason: string
  verificationStatus: 'fixture-tested' | 'not-externally-verified'
}

export function recommendAnalyses(
  goal: AnalysisGoal,
  groupCount: number,
): DecisionRecommendation[] {
  switch (goal) {
    case 'compare-means':
      if (groupCount === 1)
        return [
          recommendation(
            'one-sample-t',
            'One-sample t-test',
            'One numeric sample compared with a reference mean.',
          ),
        ]
      if (groupCount === 2)
        return [
          recommendation(
            'two-sample-t',
            'Two-sample Welch t-test',
            'Two independent numeric groups with unequal variance support.',
          ),
        ]
      return [
        recommendation(
          'one-way-anova',
          'One-way ANOVA',
          'More than two independent numeric groups.',
        ),
      ]
    case 'compare-proportions':
      return [
        recommendation(
          'two-proportions',
          'Two-proportion Z-test',
          'Compare two independent binary proportions.',
        ),
      ]
    case 'normality':
      return [
        recommendation(
          'normal-ad',
          'Anderson-Darling normality',
          'Tests estimated normality with no user-specified distribution parameters.',
        ),
      ]
    case 'variation':
      return [
        recommendation(
          'compare-variances',
          'Variance comparison',
          'Compare F/Bartlett/Levene evidence for two groups.',
        ),
      ]
    case 'relationship':
      return [
        recommendation(
          'correlation',
          'Correlation and covariance',
          'Quantify linear numeric association.',
        ),
      ]
    case 'control':
      return [
        recommendation('imr', 'I-MR control chart', 'Individual measurements with moving range.'),
      ]
    case 'capability':
      return [
        recommendation(
          'process-capability',
          'Normal process capability',
          'Cp/Cpk/Pp/Ppk with known/balanced data assumptions.',
        ),
      ]
    case 'msa':
      return [
        recommendation(
          'crossed-gage-rr',
          'Crossed Gage R&R',
          'Balanced parts × operators × replicates.',
        ),
      ]
    case 'survival':
      return [
        recommendation(
          'kaplan-meier',
          'Kaplan-Meier / log-rank',
          'Time-to-event data with censoring indicators.',
        ),
      ]
    case 'forecast':
      return [
        recommendation(
          'time-series',
          'Time-series forecast',
          'Trend or smoothing forecast for ordered numeric observations.',
        ),
      ]
  }
}

function recommendation(id: string, name: string, reason: string): DecisionRecommendation {
  return { id, name, reason, verificationStatus: 'not-externally-verified' }
}
