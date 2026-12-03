import { EigenvalueDecomposition, Matrix } from 'ml-matrix'

export interface PcaComponent {
  eigenvalue: number
  proportion: number
  cumulativeProportion: number
  loadings: number[]
  scores: number[]
}

export interface PcaResult {
  count: number
  variables: number
  components: PcaComponent[]
}

export interface ClusterPoint {
  row: number
  cluster: number
  distance: number
}

export interface KMeansResult {
  count: number
  clusters: number
  iterations: number
  converged: boolean
  withinClusterSumSquares: number
  centroids: number[][]
  assignments: ClusterPoint[]
}

export function principalComponentAnalysis(
  columns: readonly (readonly (number | null | undefined)[])[],
  componentCount = Math.min(columns.length, 3),
): PcaResult {
  if (columns.length < 2) throw new Error('PCA requires at least two numeric variables.')
  if (!Number.isInteger(componentCount) || componentCount < 1 || componentCount > columns.length) {
    throw new Error('PCA component count must be an integer between 1 and the number of variables.')
  }
  const rowCount = columns[0]?.length ?? 0
  if (rowCount < 2 || columns.some((column) => column.length !== rowCount)) {
    throw new Error('PCA variables must have equal length and at least two rows.')
  }
  const completeRows: number[][] = []
  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const row = columns.map((column) => column[rowIndex])
    if (row.some((value) => value == null || !Number.isFinite(value))) continue
    completeRows.push(row as number[])
  }
  if (completeRows.length < 2) throw new Error('PCA requires at least two complete observations.')

  const variableCount = columns.length
  const means = Array.from(
    { length: variableCount },
    (_, variableIndex) =>
      completeRows.reduce((sum, row) => sum + row[variableIndex], 0) / completeRows.length,
  )
  const standardized = completeRows.map((row) =>
    row.map((value, variableIndex) => {
      const standardDeviation = Math.sqrt(
        completeRows.reduce(
          (sum, candidate) => sum + (candidate[variableIndex] - means[variableIndex]) ** 2,
          0,
        ) /
          (completeRows.length - 1),
      )
      return standardDeviation === 0 ? 0 : (value - means[variableIndex]) / standardDeviation
    }),
  )
  const covariance = Matrix.zeros(variableCount, variableCount)
  for (let left = 0; left < variableCount; left += 1) {
    for (let right = 0; right < variableCount; right += 1) {
      const value =
        standardized.reduce((sum, row) => sum + row[left] * row[right], 0) /
        (standardized.length - 1)
      covariance.set(left, right, value)
    }
  }

  const decomposition = new EigenvalueDecomposition(covariance)
  const eigenvalues = decomposition.realEigenvalues
  const eigenVectors = decomposition.eigenvectorMatrix
  const components: PcaComponent[] = []
  const order = Array.from({ length: variableCount }, (_, index) => index).sort(
    (left, right) => eigenvalues[right] - eigenvalues[left],
  )
  const totalVariance = eigenvalues.reduce((sum, value) => sum + Math.max(0, value), 0)
  let cumulative = 0
  for (let componentIndex = 0; componentIndex < componentCount; componentIndex += 1) {
    const eigenIndex = order[componentIndex]
    const eigenvalue = Math.max(0, eigenvalues[eigenIndex] ?? 0)
    const proportion = totalVariance === 0 ? 0 : eigenvalue / totalVariance
    cumulative += proportion
    const loading = Array.from({ length: variableCount }, (_, variableIndex) =>
      eigenVectors.get(variableIndex, eigenIndex),
    )
    const sign = loading.find((value) => Math.abs(value) > 1e-12) ?? 1
    if (sign < 0)
      loading.forEach((_, index) => {
        loading[index] *= -1
      })
    const scores = standardized.map((row) =>
      row.reduce((sum, value, index) => sum + value * loading[index], 0),
    )
    components.push({
      eigenvalue,
      proportion,
      cumulativeProportion: cumulative,
      loadings: loading,
      scores,
    })
  }
  return { count: completeRows.length, variables: variableCount, components }
}

export function kMeans(
  points: readonly (readonly (number | null | undefined)[])[],
  clusters: number,
  maxIterations = 100,
): KMeansResult {
  if (!Number.isInteger(clusters) || clusters < 2)
    throw new Error('K-means requires at least 2 clusters.')
  if (!Number.isInteger(maxIterations) || maxIterations < 1)
    throw new Error('Maximum iterations must be positive.')
  if (points.length < 1) throw new Error('K-means requires at least one numeric variable.')
  const dimensions = points.length
  const rowCount = points[0]?.length ?? 0
  if (rowCount < clusters || points.some((point) => point.length !== rowCount)) {
    throw new Error(
      'K-means requires at least as many rows as clusters and equal variable lengths.',
    )
  }
  const completeRows: number[][] = []
  const sourceRows: number[] = []
  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const row = points.map((column) => column[rowIndex])
    if (row.some((value) => value == null || !Number.isFinite(value))) continue
    completeRows.push(row as number[])
    sourceRows.push(rowIndex)
  }
  if (completeRows.length < clusters)
    throw new Error('K-means requires at least as many complete rows as clusters.')

  const centroids = Array.from({ length: clusters }, (_, clusterIndex) => [
    ...completeRows[Math.floor((clusterIndex * completeRows.length) / clusters)],
  ])
  let assignments: number[] = []
  let converged = false
  let iterations = 0
  for (; iterations < maxIterations; iterations += 1) {
    assignments = completeRows.map((row) => {
      let closest = 0
      let closestDistance = Number.POSITIVE_INFINITY
      centroids.forEach((centroid, clusterIndex) => {
        const distance = row.reduce(
          (sum, value, dimension) => sum + (value - centroid[dimension]) ** 2,
          0,
        )
        if (distance < closestDistance) {
          closestDistance = distance
          closest = clusterIndex
        }
      })
      return closest
    })
    const next = centroids.map((_, clusterIndex) => {
      const members = completeRows.filter((__, rowIndex) => assignments[rowIndex] === clusterIndex)
      if (members.length === 0) return centroids[clusterIndex]
      return Array.from(
        { length: dimensions },
        (_, dimension) => members.reduce((sum, row) => sum + row[dimension], 0) / members.length,
      )
    })
    const change = next.reduce(
      (maximum, centroid, clusterIndex) =>
        Math.max(
          maximum,
          centroid.reduce(
            (sum, value, dimension) => sum + Math.abs(value - centroids[clusterIndex][dimension]),
            0,
          ),
        ),
      0,
    )
    centroids.splice(0, centroids.length, ...next)
    if (change < 1e-8) {
      converged = true
      iterations += 1
      break
    }
  }
  const assignmentsWithDistance = completeRows.map((row, rowIndex) => {
    const cluster = assignments[rowIndex]
    const distance = row.reduce(
      (sum, value, dimension) => sum + (value - centroids[cluster][dimension]) ** 2,
      0,
    )
    return { row: sourceRows[rowIndex], cluster, distance }
  })
  const withinClusterSumSquares = assignmentsWithDistance.reduce(
    (sum, assignment) => sum + assignment.distance,
    0,
  )
  return {
    count: completeRows.length,
    clusters,
    iterations,
    converged,
    withinClusterSumSquares,
    centroids,
    assignments: assignmentsWithDistance,
  }
}
