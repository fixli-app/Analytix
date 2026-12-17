export interface OeeTaktInput {
  availableTime: number
  plannedDowntime: number
  unplannedDowntime: number
  idealCycleTime: number
  totalUnits: number
  goodUnits: number
  customerDemand: number
}

export interface OeeTaktResult {
  plannedProductionTime: number
  operatingTime: number
  availability: number
  performance: number
  quality: number
  oee: number
  taktTime: number
  theoreticalCapacity: number
  capacityGap: number
  warnings: string[]
}

export function calculateOeeTakt(input: OeeTaktInput): OeeTaktResult {
  const {
    availableTime,
    plannedDowntime,
    unplannedDowntime,
    idealCycleTime,
    totalUnits,
    goodUnits,
    customerDemand,
  } = input
  if (!Number.isFinite(availableTime) || availableTime <= 0) {
    throw new Error('Available time must be greater than 0.')
  }
  if (
    !Number.isFinite(plannedDowntime) ||
    plannedDowntime < 0 ||
    plannedDowntime >= availableTime
  ) {
    throw new Error('Planned downtime must be at least 0 and less than available time.')
  }
  const plannedProductionTime = availableTime - plannedDowntime
  if (
    !Number.isFinite(unplannedDowntime) ||
    unplannedDowntime < 0 ||
    unplannedDowntime >= plannedProductionTime
  ) {
    throw new Error('Unplanned downtime must be at least 0 and less than planned production time.')
  }
  if (!Number.isFinite(idealCycleTime) || idealCycleTime <= 0) {
    throw new Error('Ideal cycle time must be greater than 0.')
  }
  if (!Number.isInteger(totalUnits) || totalUnits <= 0) {
    throw new Error('Total units must be a positive integer.')
  }
  if (!Number.isInteger(goodUnits) || goodUnits < 0 || goodUnits > totalUnits) {
    throw new Error('Good units must be an integer between 0 and total units.')
  }
  if (!Number.isInteger(customerDemand) || customerDemand <= 0) {
    throw new Error('Customer demand must be a positive integer.')
  }

  const operatingTime = plannedProductionTime - unplannedDowntime
  const availability = operatingTime / plannedProductionTime
  const performance = (idealCycleTime * totalUnits) / operatingTime
  const quality = goodUnits / totalUnits
  const oee = availability * performance * quality
  const taktTime = plannedProductionTime / customerDemand
  const theoreticalCapacity = plannedProductionTime / idealCycleTime
  const capacityGap = theoreticalCapacity - customerDemand
  const warnings: string[] = []
  if (performance > 1) {
    warnings.push('Performance exceeds 100%: check ideal cycle time, time units, and counts.')
  }
  if (oee > 1) warnings.push('OEE exceeds 100%: check inputs and time units.')
  if (taktTime < idealCycleTime) {
    warnings.push('Customer takt time is shorter than the theoretical cycle time.')
  }

  return {
    plannedProductionTime,
    operatingTime,
    availability,
    performance,
    quality,
    oee,
    taktTime,
    theoreticalCapacity,
    capacityGap,
    warnings,
  }
}
