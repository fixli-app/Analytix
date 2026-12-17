import jStat from 'jstat'

export interface GageRrInput {
  parts: readonly (string | null | undefined)[]
  operators: readonly (string | null | undefined)[]
  measurements: readonly (number | null | undefined)[]
  tolerance?: number | null
}

export interface GageRrAnovaRow {
  source: 'part' | 'operator' | 'partOperator' | 'repeatability'
  sumSquares: number
  degreesOfFreedom: number
  meanSquare: number
  fStatistic: number | null
  pValue: number | null
}

export interface GageRrResult {
  partCount: number
  operatorCount: number
  replicatesPerCell: number
  measurementCount: number
  tolerance: number | null
  anova: GageRrAnovaRow[]
  varianceComponents: {
    repeatability: number
    operator: number
    partOperator: number
    reproducibility: number
    gageRr: number
    partToPart: number
    total: number
  }
  percentContribution: {
    repeatability: number
    reproducibility: number
    gageRr: number
    partToPart: number
  }
  studyVariation: {
    repeatability: number
    reproducibility: number
    gageRr: number
    partToPart: number
    total: number
  }
  percentStudyVariation: {
    repeatability: number
    reproducibility: number
    gageRr: number
    partToPart: number
  }
  percentTolerance: number | null
  numberOfDistinctCategories: number
}

export interface DestructiveGageRrInput {
  batches: readonly (string | null | undefined)[]
  operators: readonly (string | null | undefined)[]
  specimenIds: readonly (string | null | undefined)[]
  measurements: readonly (number | null | undefined)[]
  tolerance?: number | null
}

export interface DestructiveGageRrResult {
  batchCount: number
  operatorCount: number
  specimensPerCell: number
  specimenCount: number
  analysis: GageRrResult
}

interface Cell {
  part: string
  operator: string
  values: number[]
}

export function crossedGageRr(input: GageRrInput): GageRrResult {
  const { parts, operators, measurements, tolerance = null } = input
  if (parts.length !== operators.length || parts.length !== measurements.length) {
    throw new Error('Part, operator, and measurement columns must have the same number of rows.')
  }
  if (tolerance !== null && (!Number.isFinite(tolerance) || tolerance <= 0)) {
    throw new Error('Tolerance must be a finite number greater than 0.')
  }

  const partLabels = new Set<string>()
  const operatorLabels = new Set<string>()
  const cells = new Map<string, Cell>()
  for (let index = 0; index < measurements.length; index += 1) {
    const part = parts[index]
    const operator = operators[index]
    const measurement = measurements[index]
    if (!part || !operator || measurement === null || measurement === undefined) {
      throw new Error(
        'Gage R&R requires complete part, operator, and measurement values on every row.',
      )
    }
    if (!Number.isFinite(measurement)) {
      throw new Error('Measurements must be finite numbers.')
    }
    partLabels.add(part)
    operatorLabels.add(operator)
    const key = JSON.stringify([part, operator])
    const cell = cells.get(key) ?? { part, operator, values: [] }
    cell.values.push(measurement)
    cells.set(key, cell)
  }

  const orderedParts = [...partLabels].sort((left, right) => left.localeCompare(right))
  const orderedOperators = [...operatorLabels].sort((left, right) => left.localeCompare(right))
  if (orderedParts.length < 2 || orderedOperators.length < 2) {
    throw new Error('Crossed Gage R&R requires at least two parts and two operators.')
  }

  const replicatesPerCell = cells.values().next().value?.values.length ?? 0
  if (replicatesPerCell < 2) {
    throw new Error('At least two replicates per part-operator combination are required.')
  }
  if (
    cells.size !== orderedParts.length * orderedOperators.length ||
    [...cells.values()].some((cell) => cell.values.length !== replicatesPerCell)
  ) {
    throw new Error(
      'Crossed Gage R&R requires a complete, balanced number of replicates per combination.',
    )
  }

  const grandMean = mean(measurements as readonly number[])
  const partMeans = new Map(
    orderedParts.map((part) => [
      part,
      mean(orderedOperators.flatMap((operator) => getCell(cells, part, operator).values)),
    ]),
  )
  const operatorMeans = new Map(
    orderedOperators.map((operator) => [
      operator,
      mean(orderedParts.flatMap((part) => getCell(cells, part, operator).values)),
    ]),
  )

  let partSumSquares = 0
  orderedParts.forEach((part) => {
    partSumSquares +=
      orderedOperators.length * replicatesPerCell * (partMeans.get(part)! - grandMean) ** 2
  })
  let operatorSumSquares = 0
  orderedOperators.forEach((operator) => {
    operatorSumSquares +=
      orderedParts.length * replicatesPerCell * (operatorMeans.get(operator)! - grandMean) ** 2
  })
  let partOperatorSumSquares = 0
  let repeatabilitySumSquares = 0
  orderedParts.forEach((part) => {
    orderedOperators.forEach((operator) => {
      const cell = getCell(cells, part, operator)
      const cellMean = mean(cell.values)
      const interaction = cellMean - partMeans.get(part)! - operatorMeans.get(operator)! + grandMean
      partOperatorSumSquares += replicatesPerCell * interaction ** 2
      cell.values.forEach((value) => {
        repeatabilitySumSquares += (value - cellMean) ** 2
      })
    })
  })

  const sumSquaresScale = Math.max(
    partSumSquares,
    operatorSumSquares,
    partOperatorSumSquares,
    repeatabilitySumSquares,
  )
  if (partOperatorSumSquares <= Number.EPSILON * sumSquaresScale * 64) {
    partOperatorSumSquares = 0
  }

  const partDf = orderedParts.length - 1
  const operatorDf = orderedOperators.length - 1
  const interactionDf = partDf * operatorDf
  const repeatabilityDf = orderedParts.length * orderedOperators.length * (replicatesPerCell - 1)
  const partOperatorMeanSquare = partOperatorSumSquares / interactionDf
  const repeatabilityMeanSquare = repeatabilitySumSquares / repeatabilityDf
  const partMeanSquare = partSumSquares / partDf
  const operatorMeanSquare = operatorSumSquares / operatorDf
  const partOperatorComponent = Math.max(
    0,
    (partOperatorMeanSquare - repeatabilityMeanSquare) / replicatesPerCell,
  )
  const operatorComponent = Math.max(
    0,
    (operatorMeanSquare - partOperatorMeanSquare) / (orderedParts.length * replicatesPerCell),
  )
  const partComponent = Math.max(
    0,
    (partMeanSquare - partOperatorMeanSquare) / (orderedOperators.length * replicatesPerCell),
  )
  const repeatabilityComponent = repeatabilityMeanSquare
  const reproducibilityComponent = operatorComponent + partOperatorComponent
  const gageRrComponent = repeatabilityComponent + reproducibilityComponent
  const totalComponent = gageRrComponent + partComponent
  if (totalComponent <= 0) {
    throw new Error('Gage R&R cannot be calculated when total measurement variation is 0.')
  }

  const varianceComponents = {
    repeatability: repeatabilityComponent,
    operator: operatorComponent,
    partOperator: partOperatorComponent,
    reproducibility: reproducibilityComponent,
    gageRr: gageRrComponent,
    partToPart: partComponent,
    total: totalComponent,
  }
  const percentContribution = {
    repeatability: percentage(repeatabilityComponent, totalComponent),
    reproducibility: percentage(reproducibilityComponent, totalComponent),
    gageRr: percentage(gageRrComponent, totalComponent),
    partToPart: percentage(partComponent, totalComponent),
  }
  const studyVariation = {
    repeatability: studyVariationValue(repeatabilityComponent),
    reproducibility: studyVariationValue(reproducibilityComponent),
    gageRr: studyVariationValue(gageRrComponent),
    partToPart: studyVariationValue(partComponent),
    total: studyVariationValue(totalComponent),
  }
  const percentStudyVariation = {
    repeatability: percentage(studyVariation.repeatability, studyVariation.total),
    reproducibility: percentage(studyVariation.reproducibility, studyVariation.total),
    gageRr: percentage(studyVariation.gageRr, studyVariation.total),
    partToPart: percentage(studyVariation.partToPart, studyVariation.total),
  }
  const anova: GageRrAnovaRow[] = [
    {
      source: 'part',
      sumSquares: partSumSquares,
      degreesOfFreedom: partDf,
      meanSquare: partMeanSquare,
      fStatistic: safeRatio(partMeanSquare, partOperatorMeanSquare),
      pValue: fUpperTail(partMeanSquare, partOperatorMeanSquare, partDf, interactionDf),
    },
    {
      source: 'operator',
      sumSquares: operatorSumSquares,
      degreesOfFreedom: operatorDf,
      meanSquare: operatorMeanSquare,
      fStatistic: safeRatio(operatorMeanSquare, partOperatorMeanSquare),
      pValue: fUpperTail(operatorMeanSquare, partOperatorMeanSquare, operatorDf, interactionDf),
    },
    {
      source: 'partOperator',
      sumSquares: partOperatorSumSquares,
      degreesOfFreedom: interactionDf,
      meanSquare: partOperatorMeanSquare,
      fStatistic: safeRatio(partOperatorMeanSquare, repeatabilityMeanSquare),
      pValue: fUpperTail(
        partOperatorMeanSquare,
        repeatabilityMeanSquare,
        interactionDf,
        repeatabilityDf,
      ),
    },
    {
      source: 'repeatability',
      sumSquares: repeatabilitySumSquares,
      degreesOfFreedom: repeatabilityDf,
      meanSquare: repeatabilityMeanSquare,
      fStatistic: null,
      pValue: null,
    },
  ]

  return {
    partCount: orderedParts.length,
    operatorCount: orderedOperators.length,
    replicatesPerCell,
    measurementCount: measurements.length,
    tolerance,
    anova,
    varianceComponents,
    percentContribution,
    studyVariation,
    percentStudyVariation,
    percentTolerance: tolerance === null ? null : percentage(studyVariation.gageRr, tolerance),
    numberOfDistinctCategories:
      gageRrComponent <= 0
        ? Number.POSITIVE_INFINITY
        : Math.floor(1.41 * Math.sqrt(partComponent / gageRrComponent)),
  }
}

export function destructiveGageRr(input: DestructiveGageRrInput): DestructiveGageRrResult {
  const { batches, operators, specimenIds, measurements, tolerance = null } = input
  if (
    batches.length !== operators.length ||
    batches.length !== specimenIds.length ||
    batches.length !== measurements.length
  ) {
    throw new Error(
      'Batch, operator, specimen ID, and measurement columns must have the same number of rows.',
    )
  }
  const normalizedSpecimenIds = specimenIds.map((id) => id?.trim() ?? '')
  if (normalizedSpecimenIds.some((id) => !id)) {
    throw new Error('Every destructive specimen must have a unique, non-empty specimen ID.')
  }
  if (new Set(normalizedSpecimenIds).size !== normalizedSpecimenIds.length) {
    throw new Error('Each destructive specimen ID must occur exactly once.')
  }

  const normalizedBatches = batches.map((batch) => batch?.trim() || null)
  const normalizedOperators = operators.map((operator) => operator?.trim() || null)
  const analysis = crossedGageRr({
    parts: normalizedBatches,
    operators: normalizedOperators,
    measurements,
    tolerance,
  })
  return {
    batchCount: analysis.partCount,
    operatorCount: analysis.operatorCount,
    specimensPerCell: analysis.replicatesPerCell,
    specimenCount: analysis.measurementCount,
    analysis,
  }
}

function getCell(cells: Map<string, Cell>, part: string, operator: string): Cell {
  return cells.get(JSON.stringify([part, operator]))!
}

function mean(values: readonly number[]): number {
  let average = 0
  values.forEach((value, index) => {
    average += (value - average) / (index + 1)
  })
  return average
}

function percentage(part: number, total: number): number {
  return (part / total) * 100
}

function studyVariationValue(varianceComponent: number): number {
  return 6 * Math.sqrt(varianceComponent)
}

function safeRatio(numerator: number, denominator: number): number {
  if (denominator === 0) return numerator === 0 ? 0 : Number.POSITIVE_INFINITY
  return numerator / denominator
}

function fUpperTail(
  numeratorMeanSquare: number,
  denominatorMeanSquare: number,
  numeratorDf: number,
  denominatorDf: number,
): number {
  const statistic = safeRatio(numeratorMeanSquare, denominatorMeanSquare)
  if (statistic === Number.POSITIVE_INFINITY) return 0
  return Math.max(0, 1 - jStat.centralF.cdf(statistic, numeratorDf, denominatorDf))
}
