import { describe, expect, it } from 'vitest'
import { chiSquareGoodnessOfFit, chiSquareUniformGoodnessOfFit } from '../chiSquareGoodnessOfFit'
import reference from './fixtures/chi-square-gof-scipy.json'

describe('chiSquareUniformGoodnessOfFit', () => {
  it('tests equal expected category frequencies', () => {
    const result = chiSquareUniformGoodnessOfFit(['A', 'A', 'A', 'A', 'B', 'B', 'B', 'C'])

    expect(result.categories).toEqual(['A', 'B', 'C'])
    expect(result.observed).toEqual([4, 3, 1])
    expect(result.expected).toEqual([8 / 3, 8 / 3, 8 / 3])
    expect(result.statistic).toBeCloseTo(1.75, 12)
    expect(result.degreesOfFreedom).toBe(2)
    expect(result.pValue).toBeCloseTo(0.4168620196785084, 12)
    expect(result.cellsBelowFive).toBe(3)
  })

  it('ignores missing values', () => {
    const result = chiSquareUniformGoodnessOfFit(['A', 'B', null, 'A', undefined, 'B'])

    expect(result.count).toBe(4)
    expect(result.observed).toEqual([2, 2])
  })

  it('uses specified category probabilities, including categories with zero observations', () => {
    const result = chiSquareGoodnessOfFit(
      ['A', 'A', 'A', 'A', 'A', 'B', 'B', 'B', 'C', 'C'],
      [
        { category: 'A', probability: 0.4 },
        { category: 'B', probability: 0.4 },
        { category: 'C', probability: 0.2 },
        { category: 'D', probability: 0.001 },
      ].map((item) => ({
        ...item,
        probability: item.category === 'D' ? 0.001 : item.probability * (0.999 / 1),
      })),
    )

    expect(result.categories).toEqual(['A', 'B', 'C', 'D'])
    expect(result.observed).toEqual([5, 3, 2, 0])
    expect(result.expected.slice(0, 3)).toEqual([3.996, 3.996, 1.998])
    expect(result.probabilitySource).toBe('specified')
    expect(result.degreesOfFreedom).toBe(3)
    expect(result.statistic).toBeCloseTo(
      (5 - 3.996) ** 2 / 3.996 +
        (3 - 3.996) ** 2 / 3.996 +
        (2 - 1.998) ** 2 / 1.998 +
        0.01 ** 2 / 0.01,
      12,
    )
  })

  it('matches a hand-checked specified-probability fixture and rejects invalid mappings', () => {
    const result = chiSquareGoodnessOfFit(
      ['A', 'A', 'A', 'A', 'A', 'B', 'B', 'B', 'C', 'C'],
      [
        { category: 'A', probability: 0.4 },
        { category: 'B', probability: 0.4 },
        { category: 'C', probability: 0.2 },
      ],
    )
    expect(result.expected).toEqual([4, 4, 2])
    expect(result.statistic).toBeCloseTo(0.5, 12)
    expect(result.pValue).toBeCloseTo(0.7788007830714049, 12)
    expect(result.degreesOfFreedom).toBe(2)

    expect(() =>
      chiSquareGoodnessOfFit(
        ['A', 'B'],
        [
          { category: 'A', probability: 0.2 },
          { category: 'B', probability: 0.2 },
        ],
      ),
    ).toThrow('Expected probabilities must be positive and sum to 1.')
    expect(() =>
      chiSquareGoodnessOfFit(
        ['A', 'C'],
        [
          { category: 'A', probability: 0.5 },
          { category: 'B', probability: 0.5 },
        ],
      ),
    ).toThrow('An observation has a category without a specified probability.')
  })

  it('matches selected SciPy 1.18.1 equal and specified probability references', () => {
    for (const fixture of reference.cases) {
      const values = fixture.observed.flatMap((count, index) =>
        Array.from({ length: count }, () => String(index)),
      )
      const result =
        fixture.probabilities === null
          ? chiSquareUniformGoodnessOfFit(values)
          : chiSquareGoodnessOfFit(
              values,
              fixture.probabilities.map((probability, index) => ({
                category: String(index),
                probability,
              })),
            )

      expect(result.observed).toEqual(fixture.observed)
      expect(result.expected).toEqual(fixture.expected)
      expect(result.statistic).toBeCloseTo(fixture.statistic, 11)
      expect(result.degreesOfFreedom).toBe(fixture.degreesOfFreedom)
      if (fixture.pValue < 1e-8) {
        expect(Math.abs(result.pValue / fixture.pValue - 1)).toBeLessThan(1e-9)
      } else {
        expect(result.pValue).toBeCloseTo(fixture.pValue, 11)
      }
    }
  })

  it('rejects invalid alpha, empty, single-category, and invalid categorical values', () => {
    expect(() => chiSquareUniformGoodnessOfFit(['A', 'B'], 1)).toThrow(
      'Alpha must be greater than 0 and less than 1.',
    )
    expect(() => chiSquareUniformGoodnessOfFit([null, undefined])).toThrow(
      'There are no observations for the goodness-of-fit test.',
    )
    expect(() => chiSquareUniformGoodnessOfFit(['A', 'A'])).toThrow(
      'The goodness-of-fit test requires at least two categories.',
    )
    expect(() => chiSquareUniformGoodnessOfFit(['A', ''])).toThrow(
      'The category column contains invalid values.',
    )
  })
})
