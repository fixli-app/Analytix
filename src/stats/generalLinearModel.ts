import jStat from 'jstat'
import { Matrix, QrDecomposition } from 'ml-matrix'

export type GlmSource = 'factor1' | 'factor2' | 'interaction' | 'covariate' | 'error' | 'total'

export interface GlmTermRow {
  source: GlmSource
  sumSquares: number
  degreesOfFreedom: number
  meanSquare: number | null
  fStatistic: number | null
  pValue: number | null
  partialEtaSquared: number | null
}

export interface GeneralLinearModelResult {
  count: number
  droppedCount: number
  factor1Levels: string[]
  factor2Levels: string[]
  table: GlmTermRow[]
  residuals: number[]
  fitted: number[]
  residualDegreesOfFreedom: number
  residualMeanSquare: number
  rSquared: number
  adjustedRSquared: number
}

interface GlmRow {
  response: number
  factor1: number
  factor2: number
  covariate: number | null
}

function fitRss(designRows: readonly number[][], responses: readonly number[]) {
  const rowCount = responses.length
  const columnCount = designRows[0]?.length ?? 0
  if (columnCount === 0 || rowCount <= columnCount) {
    return { rss: 0, rank: 0, fitted: [] as number[] }
  }
  const design = new Matrix(rowCount, columnCount)
  const response = new Matrix(rowCount, 1)
  designRows.forEach((row, rowIndex) => {
    row.forEach((value, columnIndex) => design.set(rowIndex, columnIndex, value))
    response.set(rowIndex, 0, responses[rowIndex])
  })
  const qr = new QrDecomposition(design)
  if (!qr.isFullRank()) return { rss: 0, rank: 0, fitted: [] as number[] }
  const coefficients = qr.solve(response)
  const fitted = designRows.map((row) =>
    row.reduce((sum, value, columnIndex) => sum + value * coefficients.get(columnIndex, 0), 0),
  )
  const rss = responses.reduce((sum, value, index) => sum + (value - fitted[index]) ** 2, 0)
  return { rss, rank: columnCount, fitted }
}

export function generalLinearModel(
  response: readonly (number | null | undefined)[],
  factor1: readonly (string | null | undefined)[],
  factor2: readonly (string | null | undefined)[] | null = null,
  covariate: readonly (number | null | undefined)[] | null = null,
  alpha = 0.05,
): GeneralLinearModelResult {
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha >= 1)
    throw new Error('Alpha must be greater than 0 and less than 1.')
  if (
    factor1.length !== response.length ||
    (factor2 && factor2.length !== response.length) ||
    (covariate && covariate.length !== response.length)
  )
    throw new Error('Response and model columns must have the same number of rows.')

  const factor1Levels = [
    ...new Set(
      factor1
        .filter((value): value is string => typeof value === 'string' && value.trim() !== '')
        .map((value) => value.trim()),
    ),
  ].sort((left, right) => left.localeCompare(right, 'sv'))
  const factor2Levels = factor2
    ? [
        ...new Set(
          factor2
            .filter((value): value is string => typeof value === 'string' && value.trim() !== '')
            .map((value) => value.trim()),
        ),
      ].sort((left, right) => left.localeCompare(right, 'sv'))
    : []
  if (factor1Levels.length < 2) throw new Error('GLM requires at least two levels for factor 1.')

  const rows: GlmRow[] = []
  for (let index = 0; index < response.length; index += 1) {
    const y = response[index]
    const first = factor1[index]?.trim()
    const second = factor2?.[index]?.trim()
    const x = covariate?.[index]
    if (y == null || !first || (factor2 && !second) || (covariate && x == null)) continue
    if (!Number.isFinite(y) || (x != null && !Number.isFinite(x)))
      throw new Error(`GLM contains a non-finite value on row ${index + 1}.`)
    rows.push({
      response: y,
      factor1: factor1Levels.indexOf(first),
      factor2: factor2 ? factor2Levels.indexOf(second!) : 0,
      covariate: covariate ? (x as number) : null,
    })
  }
  if (rows.length < 3) throw new Error('GLM requires at least three complete observations.')

  const factor1Width = factor1Levels.length - 1
  const factor2Width = factor2Levels.length > 0 ? factor2Levels.length - 1 : 0
  const covariateWidth = covariate ? 1 : 0
  const interactionWidth = factor2 ? factor1Width * factor2Width : 0

  const buildDesign = (excluded: Set<GlmSource> = new Set()) => {
    const designRows = rows.map((row) => {
      const columns = [1]
      if (!excluded.has('factor1')) {
        for (let level = 1; level < factor1Levels.length; level += 1)
          columns.push(row.factor1 === level ? 1 : 0)
      }
      if (factor2 && !excluded.has('factor2')) {
        for (let level = 1; level < factor2Levels.length; level += 1)
          columns.push(row.factor2 === level ? 1 : 0)
      }
      if (covariate && !excluded.has('covariate')) columns.push(row.covariate ?? 0)
      if (factor2 && !excluded.has('interaction')) {
        for (let first = 1; first < factor1Levels.length; first += 1) {
          for (let second = 1; second < factor2Levels.length; second += 1)
            columns.push(row.factor1 === first && row.factor2 === second ? 1 : 0)
        }
      }
      return columns
    })
    return designRows
  }

  const fullDesign = buildDesign()
  const responses = rows.map((row) => row.response)
  const full = fitRss(fullDesign, responses)
  if (full.rank === 0 || full.fitted.length !== rows.length)
    throw new Error('GLM design is rank deficient or overparameterized.')
  const residualDegreesOfFreedom = rows.length - full.rank
  if (residualDegreesOfFreedom <= 0)
    throw new Error('GLM requires residual degrees of freedom greater than zero.')
  const residualMeanSquare = full.rss / residualDegreesOfFreedom
  if (!(residualMeanSquare > 0))
    throw new Error('GLM residual variation must be greater than zero.')

  const terms: { source: GlmSource; excluded: Set<GlmSource>; df: number }[] = []
  if (factor1Width > 0)
    terms.push({ source: 'factor1', excluded: new Set(['factor1']), df: factor1Width })
  if (factor2) terms.push({ source: 'factor2', excluded: new Set(['factor2']), df: factor2Width })
  if (factor2)
    terms.push({ source: 'interaction', excluded: new Set(['interaction']), df: interactionWidth })
  if (covariate)
    terms.push({ source: 'covariate', excluded: new Set(['covariate']), df: covariateWidth })

  const table: GlmTermRow[] = terms.map((term) => {
    const reduced = fitRss(buildDesign(term.excluded), responses)
    const sumSquares = Math.max(0, reduced.rss - full.rss)
    const meanSquare = sumSquares / term.df
    const fStatistic = meanSquare / residualMeanSquare
    return {
      source: term.source,
      sumSquares,
      degreesOfFreedom: term.df,
      meanSquare,
      fStatistic,
      pValue: 1 - jStat.centralF.cdf(fStatistic, term.df, residualDegreesOfFreedom),
      partialEtaSquared: sumSquares / (sumSquares + full.rss),
    }
  })

  table.push({
    source: 'error',
    sumSquares: full.rss,
    degreesOfFreedom: residualDegreesOfFreedom,
    meanSquare: residualMeanSquare,
    fStatistic: null,
    pValue: null,
    partialEtaSquared: null,
  })
  const responseMean = responses.reduce((sum, value) => sum + value, 0) / responses.length
  const totalRss = responses.reduce((sum, value) => sum + (value - responseMean) ** 2, 0)
  table.push({
    source: 'total',
    sumSquares: totalRss,
    degreesOfFreedom: rows.length - 1,
    meanSquare: null,
    fStatistic: null,
    pValue: null,
    partialEtaSquared: null,
  })

  const rSquared = totalRss === 0 ? 1 : 1 - full.rss / totalRss
  const adjustedRSquared = 1 - ((1 - rSquared) * (rows.length - 1)) / residualDegreesOfFreedom
  return {
    count: rows.length,
    droppedCount: response.length - rows.length,
    factor1Levels,
    factor2Levels,
    table,
    residuals: full.fitted.map((value, index) => responses[index] - value),
    fitted: full.fitted,
    residualDegreesOfFreedom,
    residualMeanSquare,
    rSquared,
    adjustedRSquared,
  }
}
