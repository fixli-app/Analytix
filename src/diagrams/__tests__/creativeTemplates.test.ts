import { describe, expect, it } from 'vitest'
import { createCreativeTemplate, creativeTemplates } from '../creativeTemplates'

describe('creative diagram templates', () => {
  it('offers all requested templates', () => {
    expect(creativeTemplates.map((template) => template.kind)).toEqual([
      'fishbone',
      'manMachines',
      'cto',
      'mindMap',
      'ideaMap',
      '4s',
      '8p',
    ])
  })

  it.each(creativeTemplates.map((template) => template.kind))(
    'creates unique nodes and valid edges for %s',
    (kind) => {
      const result = createCreativeTemplate(kind)
      const explicitEnglish = createCreativeTemplate(kind, false)
      expect(result.nodes.length).toBeGreaterThan(3)
      expect(result.nodes.map((node) => node.data.label)).toEqual(
        explicitEnglish.nodes.map((node) => node.data.label),
      )
      expect(new Set(result.nodes.map((node) => node.id)).size).toBe(result.nodes.length)
      result.edges.forEach((edge) => {
        expect(result.nodes.some((node) => node.id === edge.source)).toBe(true)
        expect(result.nodes.some((node) => node.id === edge.target)).toBe(true)
      })
    },
  )

  it('uses the requested Swedish labels and English mode', () => {
    const sv = createCreativeTemplate('4s', true)
    const en = createCreativeTemplate('4s', false)
    expect(sv.nodes.map((node) => node.data.label)).toEqual([
      'Se',
      'Strukturera',
      'Standardisera',
      'Säkerställ',
    ])
    expect(en.nodes.map((node) => node.data.label)).toEqual([
      'See',
      'Structure',
      'Standardize',
      'Sustain',
    ])
  })
})
