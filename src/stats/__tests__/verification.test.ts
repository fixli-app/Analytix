import { describe, expect, it } from 'vitest'
import { verificationForResult, verificationLabel } from '../verification'

describe('verificationForResult', () => {
  it('uses the analysis rather than its accompanying descriptive summary', () => {
    const record = verificationForResult({ summary: {}, twoSampleT: {} })
    expect(record?.methodId).toBe('two-sample-t')
    expect(record?.note).toContain('Welch')
    expect(verificationLabel(record)).toBe('Reference checks: selected cases only')
  })

  it('does not apply descriptive or related-method evidence to a different analysis', () => {
    expect(verificationForResult({ summary: {}, oneSampleZ: {} })).toBeUndefined()
    expect(verificationForResult({ oneWayAnova: {}, twoWayAnova: {} })).toBeUndefined()
    expect(verificationLabel(undefined)).toBe('Unverified analysis')
  })

  it('links fixture-only and method-specific nonparametric results', () => {
    const descriptive = verificationForResult({ title: 'Descriptive statistics', summary: {} })
    expect(descriptive?.methodId).toBe('descriptive')
    expect(verificationLabel(descriptive)).toBe('Fixture checks: selected cases only')
    expect(verificationForResult({ nonparametric: { kind: 'mannWhitney' } })?.methodId).toBe(
      'mann-whitney',
    )
    const exact = verificationForResult({ nonparametric: { kind: 'exactMannWhitney' } })
    expect(exact?.methodId).toBe('mann-whitney-exact')
    expect(exact?.status).toBe('externally-verified')
    expect(exact?.note).toContain('rejects ties')
  })

  it('links external verification only to contingency table results', () => {
    const record = verificationForResult({ contingencyTable: {} })

    expect(record?.methodId).toBe('chi-square-contingency')
    expect(record?.status).toBe('externally-verified')
    expect(verificationLabel(record)).toBe('Reference checks: selected cases only')
  })

  it('links chi-square independence and goodness-of-fit results to their own references', () => {
    expect(verificationForResult({ chiSquare: {} })?.methodId).toBe('chi-square-independence')
    expect(verificationForResult({ chiSquareGoodnessOfFit: {} })?.methodId).toBe('chi-square-gof')
  })

  it('describes the selected Pearson reference coverage without claiming full verification', () => {
    const record = verificationForResult({ correlation: {} })

    expect(record?.status).toBe('externally-verified')
    expect(record?.fixtureCount).toBe(6)
    expect(record?.note).toContain('Other cases and assumptions remain unverified')
  })
})
