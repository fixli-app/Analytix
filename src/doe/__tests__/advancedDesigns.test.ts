import { describe, expect, it } from 'vitest'
import {
  createBoxBehnken,
  createCentralComposite,
  createSimplexLattice,
  createTaguchiArray,
} from '../advancedDesigns'

describe('advanced DOE designs', () => {
  const factors = [
    { name: 'A', low: -1, high: 1 },
    { name: 'B', low: 10, high: 20 },
    { name: 'C', low: 50, high: 70 },
  ]

  it('creates reproducible Box-Behnken and central-composite designs', () => {
    const box = createBoxBehnken(factors, 3, 17)
    const boxAgain = createBoxBehnken(factors, 3, 17)
    expect(box.runs.map((run) => run.standardized)).toEqual(
      boxAgain.runs.map((run) => run.standardized),
    )
    expect(box.runs).toHaveLength(15)

    const central = createCentralComposite(factors, 3, 'face', 17)
    expect(central.runs).toHaveLength(17)
  })

  it('creates simplex-lattice proportions with unit sum', () => {
    const runs = createSimplexLattice(3, 2)
    expect(runs).toHaveLength(6)
    runs.forEach((run) => {
      expect(run.proportions.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1, 12)
    })
  })

  it('creates balanced two-level Taguchi arrays', () => {
    const l4 = createTaguchiArray(3, 5)
    expect(l4).toHaveLength(4)
    l4.forEach((run) => expect(run.levels).toHaveLength(3))

    const l8 = createTaguchiArray(7, 5)
    expect(l8).toHaveLength(8)
  })

  it('rejects invalid factor and component settings', () => {
    expect(() => createBoxBehnken(factors.slice(0, 2))).toThrow('3 to 7')
    expect(() => createSimplexLattice(1, 2)).toThrow('2 to 10')
  })
})
