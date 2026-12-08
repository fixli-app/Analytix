import { EigenvalueDecomposition, LuDecomposition, Matrix } from 'ml-matrix'

export interface FactorAnalysisResult {
  factorCount: number
  communalities: number[]
  loadings: number[][]
  eigenvalues: number[]
}

export function factorAnalysis(
  columns: readonly (readonly (number | null | undefined)[])[],
  factorCount: number,
): FactorAnalysisResult {
  if (columns.length < 2)
    throw new Error('Factor analysis requires at least two numeric variables.')
  if (!Number.isInteger(factorCount) || factorCount < 1 || factorCount >= columns.length) {
    throw new Error('Factor count must be from 1 to the number of variables minus one.')
  }
  if (columns.some((column) => column.length !== columns[0].length)) {
    throw new Error('Factor analysis columns must have equal length.')
  }
  const rows: number[][] = []
  for (let rowIndex = 0; rowIndex < columns[0].length; rowIndex += 1) {
    const row = columns.map((column) => column[rowIndex])
    if (row.every((value) => value != null && Number.isFinite(value))) rows.push(row as number[])
  }
  if (rows.length < 3)
    throw new Error('Factor analysis requires at least three complete observations.')

  const variableCount = columns.length
  const means = Array.from(
    { length: variableCount },
    (_, index) => rows.reduce((sum, row) => sum + row[index], 0) / rows.length,
  )
  const covariance = Matrix.zeros(variableCount, variableCount)
  for (let left = 0; left < variableCount; left += 1) {
    for (let right = 0; right < variableCount; right += 1) {
      const value =
        rows.reduce(
          (sum, row) => sum + (row[left] - means[left]) * (row[right] - means[right]),
          0,
        ) /
        (rows.length - 1)
      covariance.set(left, right, value)
    }
  }
  const decomposition = new EigenvalueDecomposition(covariance)
  const eigenvalues = decomposition.realEigenvalues
    .map((value) => Math.max(0, value))
    .sort((left, right) => right - left)
  const eigenvectors = decomposition.eigenvectorMatrix
  const loadings = eigenvectors.to2DArray().map((_, variableIndex) =>
    Array.from({ length: factorCount }, (_, factorIndex) => {
      const eigenvalue = eigenvalues[factorIndex]
      const columnValue = eigenvectors.get(variableIndex, eigenvalues.indexOf(eigenvalue))
      return Number.isFinite(columnValue) ? columnValue * Math.sqrt(eigenvalue) : 0
    }),
  )
  const communalities = loadings.map((row) => row.reduce((sum, value) => sum + value ** 2, 0))
  return { factorCount, communalities, loadings, eigenvalues }
}

export interface HierarchicalCluster {
  clusterId: number
  members: number[]
  distance: number
}

export function hierarchicalClustering(
  rows: readonly (readonly (number | null | undefined)[])[],
  clusterCount: number,
): HierarchicalCluster[] {
  if (rows.length < 2)
    throw new Error('Hierarchical clustering requires at least two observations.')
  if (!Number.isInteger(clusterCount) || clusterCount < 1 || clusterCount > rows.length) {
    throw new Error('Cluster count must be between 1 and the number of observations.')
  }
  const data = rows.filter((row) =>
    row.every((value) => value != null && Number.isFinite(value)),
  ) as number[][]
  if (data.length < 2) throw new Error('Hierarchical clustering requires complete observations.')

  let clusters: number[][] = data.map((_, index) => [index])
  let nextClusterId = data.length
  let merges: HierarchicalCluster[] = clusters.map((members, index) => ({
    clusterId: index,
    members,
    distance: 0,
  }))
  while (clusters.length > clusterCount) {
    let bestDistance = Number.POSITIVE_INFINITY
    let bestLeft = 0
    let bestRight = 1
    for (let left = 0; left < clusters.length; left += 1) {
      for (let right = left + 1; right < clusters.length; right += 1) {
        let maximum = 0
        clusters[left].forEach((leftIndex) => {
          clusters[right].forEach((rightIndex) => {
            let sum = 0
            for (let column = 0; column < data[leftIndex].length; column += 1) {
              sum += (data[leftIndex][column] - data[rightIndex][column]) ** 2
            }
            maximum = Math.max(maximum, Math.sqrt(sum))
          })
        })
        if (maximum < bestDistance) {
          bestDistance = maximum
          bestLeft = left
          bestRight = right
        }
      }
    }
    const merged = [...clusters[bestLeft], ...clusters[bestRight]]
    const remaining = clusters.filter((_, index) => index !== bestLeft && index !== bestRight)
    clusters = [...remaining, merged]
    merges = [...merges, { clusterId: nextClusterId++, members: merged, distance: bestDistance }]
  }
  return clusters.map((members, index) => ({ clusterId: index, members, distance: 0 }))
}

export interface LinearDiscriminantResult {
  groups: string[]
  centroids: { group: string; values: number[] }[]
  classifications: { sourceRow: number; observed: string; predicted: string; score: number }[]
  accuracy: number
}

export function linearDiscriminantAnalysis(
  predictorRows: readonly (readonly (number | null | undefined)[])[],
  groupLabels: readonly (string | null | undefined)[],
): LinearDiscriminantResult {
  if (predictorRows.length < 2)
    throw new Error('Linear discriminant analysis requires at least two predictor rows.')
  if (groupLabels.length !== predictorRows.length)
    throw new Error('Predictor rows and groups must have equal length.')
  const complete: { sourceRow: number; group: string; values: number[] }[] = []
  predictorRows.forEach((row, index) => {
    const group = groupLabels[index]?.trim()
    if (!group || row.some((value) => value == null || !Number.isFinite(value))) return
    complete.push({ sourceRow: index + 1, group, values: row as number[] })
  })
  const groups = [...new Set(complete.map((row) => row.group))].sort((left, right) =>
    left.localeCompare(right, 'sv'),
  )
  if (groups.length < 2)
    throw new Error('Linear discriminant analysis requires at least two groups.')
  const centroids = groups.map((group) => {
    const rows = complete.filter((row) => row.group === group)
    return {
      group,
      values: rows[0].values.map(
        (_, column) => rows.reduce((sum, row) => sum + row.values[column], 0) / rows.length,
      ),
    }
  })
  const pooled = Matrix.zeros(complete[0].values.length, complete[0].values.length)
  centroids.forEach((centroid) => {
    complete
      .filter((row) => row.group === centroid.group)
      .forEach((row) => {
        for (let left = 0; left < row.values.length; left += 1) {
          for (let right = 0; right < row.values.length; right += 1) {
            pooled.set(
              left,
              right,
              pooled.get(left, right) +
                (row.values[left] - centroid.values[left]) *
                  (row.values[right] - centroid.values[right]),
            )
          }
        }
      })
  })
  const decomposition = new LuDecomposition(pooled)
  if (decomposition.isSingular()) throw new Error('Linear discriminant covariance is singular.')
  const inverse = decomposition.solve(Matrix.eye(pooled.rows))
  const classifications = complete.map((row) => {
    let predicted = groups[0]
    let bestScore = Number.NEGATIVE_INFINITY
    centroids.forEach((centroid) => {
      let distance = 0
      const difference = row.values.map((value, index) => value - centroid.values[index])
      for (let left = 0; left < difference.length; left += 1) {
        for (let right = 0; right < difference.length; right += 1) {
          distance += difference[left] * inverse.get(left, right) * difference[right]
        }
      }
      const score = -distance / 2
      if (score > bestScore) {
        bestScore = score
        predicted = centroid.group
      }
    })
    return { sourceRow: row.sourceRow, observed: row.group, predicted, score: bestScore }
  })
  const correct = classifications.filter((item) => item.observed === item.predicted).length
  return { groups, centroids, classifications, accuracy: correct / classifications.length }
}

export function cronbachAlpha(items: readonly (readonly (number | null | undefined)[])[]): number {
  if (items.length < 2) throw new Error('Cronbach alpha requires at least two items.')
  if (items.some((item) => item.length !== items[0].length))
    throw new Error('All item columns must have equal length.')
  const rowCount = items[0].length
  const itemVariances = items.map((item) => {
    const complete = item.filter(
      (value): value is number => value != null && Number.isFinite(value),
    )
    if (complete.length < 2) return 0
    const mean = complete.reduce((sum, value) => sum + value, 0) / complete.length
    return complete.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (complete.length - 1)
  })
  const rowScores: number[] = []
  for (let row = 0; row < rowCount; row += 1) {
    const values = items.map((item) => item[row])
    if (values.every((value) => value != null && Number.isFinite(value))) {
      rowScores.push(values.reduce((sum, value) => sum + (value as number), 0))
    }
  }
  if (rowScores.length < 2)
    throw new Error('Cronbach alpha requires at least two complete item rows.')
  const mean = rowScores.reduce((sum, value) => sum + value, 0) / rowScores.length
  const totalVariance =
    rowScores.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (rowScores.length - 1)
  const itemVarianceSum = itemVariances.reduce((sum, value) => sum + value, 0)
  if (totalVariance <= 0) throw new Error('Cronbach alpha requires varying total scores.')
  return (items.length / (items.length - 1)) * (1 - itemVarianceSum / totalVariance)
}
