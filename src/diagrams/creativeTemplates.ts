import type { Edge, Node } from '@xyflow/react'

export type CreativeTemplateKind =
  'fishbone' | 'manMachines' | 'cto' | 'mindMap' | 'ideaMap' | '4s' | '8p'

export interface CreativeTemplate {
  kind: CreativeTemplateKind
  title: [string, string]
  description: [string, string]
}

export const creativeTemplates: CreativeTemplate[] = [
  {
    kind: 'fishbone',
    title: ['Fiskbensdiagram', 'Fishbone'],
    description: ['Orsak och effekt för rotorsaksanalys', 'Cause and effect analysis'],
  },
  {
    kind: 'manMachines',
    title: ['Människa & maskiner', 'Man & machines'],
    description: ['6M-orienterad processanalys', 'Man, machine and process analysis'],
  },
  {
    kind: 'cto',
    title: ['CTO-träd', 'CTO tree'],
    description: ['Kritiska till egenskaper och mått', 'Critical to objectives tree'],
  },
  {
    kind: 'mindMap',
    title: ['Tankekarta', 'Mind map'],
    description: ['Utforska ett ämne i grenar', 'Explore a topic in branches'],
  },
  {
    kind: 'ideaMap',
    title: ['Idékarta', 'Idea map'],
    description: ['Koppla problem, idéer och nästa steg', 'Connect problems, ideas and next steps'],
  },
  {
    kind: '4s',
    title: ['4S', '4S'],
    description: [
      'Synlighet, struktur, standard och systematik',
      'See, structure, standardize and sustain',
    ],
  },
  {
    kind: '8p',
    title: ['8P', '8P'],
    description: ['Produkt, pris, plats, kampanj och mer', 'Marketing and process planning'],
  },
]

export interface CreativeTemplateResult {
  nodes: Node[]
  edges: Edge[]
}

function node(
  id: string,
  label: string,
  x: number,
  y: number,
  color = '#d8eee4',
  shape = 'process',
): Node {
  return {
    id,
    type: 'flowShape',
    position: { x, y },
    data: { label, shape, color },
  }
}

function edge(id: string, source: string, target: string, label = ''): Edge {
  return {
    id,
    source,
    target,
    type: 'smoothstep',
    label,
    data: {
      label,
      color: '#49665b',
      arrow: 'closed',
      direction: 'forward',
      line: 'solid',
      route: 'smoothstep',
    },
  }
}

export function createCreativeTemplate(
  kind: CreativeTemplateKind,
  isSwedish = false,
): CreativeTemplateResult {
  if (kind === 'fishbone') {
    const groups = isSwedish
      ? ['Metod', 'Maskin', 'Material', 'Människa', 'Miljö', 'Mätning']
      : ['Method', 'Machine', 'Material', 'Man', 'Environment', 'Measurement']
    const nodes = [
      node(
        'effect',
        isSwedish ? 'Effekt / problem' : 'Effect / problem',
        780,
        300,
        '#f9ddd2',
        'decision',
      ),
    ]
    const edges: Edge[] = []
    groups.forEach((group, index) => {
      const above = index < 3
      const x = 130 + (index % 3) * 210
      const y = above ? 100 + index * 20 : 400 + (index - 3) * 20
      nodes.push(node(`group-${index}`, group, x, y, index % 2 === 0 ? '#dceaf5' : '#faedc6'))
      edges.push(edge(`bone-${index}`, `group-${index}`, 'effect'))
    })
    nodes.push(
      node(
        'spine',
        isSwedish ? 'Mittlinje / rotorsak' : 'Spine / root cause',
        440,
        300,
        '#d8eee4',
        'subprocess',
      ),
    )
    edges.push(edge('spine-effect', 'spine', 'effect'))
    return { nodes, edges }
  }

  if (kind === 'mindMap' || kind === 'ideaMap') {
    const centerLabel =
      kind === 'mindMap'
        ? isSwedish
          ? 'Huvudämne'
          : 'Main topic'
        : isSwedish
          ? 'Idé eller problem'
          : 'Idea or problem'
    const branchLabels =
      kind === 'mindMap'
        ? isSwedish
          ? ['Lägg till gren 1', 'Lägg till gren 2', 'Lägg till gren 3', 'Lägg till gren 4']
          : ['Add branch 1', 'Add branch 2', 'Add branch 3', 'Add branch 4']
        : isSwedish
          ? ['Problem', 'Insikt', 'Idé', 'Nästa steg']
          : ['Problem', 'Insight', 'Idea', 'Next step']
    const nodes = [node('center', centerLabel, 420, 260, '#d8eee4', 'decision')]
    const edges: Edge[] = []
    const positions = [
      [130, 80],
      [660, 80],
      [130, 440],
      [660, 440],
    ]
    branchLabels.forEach((label, index) => {
      nodes.push(
        node(
          `branch-${index}`,
          label,
          positions[index][0],
          positions[index][1],
          index % 2 === 0 ? '#dceaf5' : '#f9ddd2',
        ),
      )
      edges.push(edge(`branch-edge-${index}`, 'center', `branch-${index}`))
    })
    return { nodes, edges }
  }

  const standardLabels: Record<
    Exclude<CreativeTemplateKind, 'fishbone' | 'mindMap' | 'ideaMap'>,
    string[]
  > = {
    manMachines: isSwedish
      ? ['Människa', 'Maskin', 'Metod', 'Material', 'Miljö', 'Mätning']
      : ['Man', 'Machine', 'Method', 'Material', 'Environment', 'Measurement'],
    cto: isSwedish
      ? ['Mål', 'Kritisk egenskap', 'Underliggande faktor', 'Mått']
      : ['Objective', 'Critical characteristic', 'Underlying factor', 'Measure'],
    '4s': isSwedish
      ? ['Se', 'Strukturera', 'Standardisera', 'Säkerställ']
      : ['See', 'Structure', 'Standardize', 'Sustain'],
    '8p': isSwedish
      ? ['Produkt', 'Pris', 'Plats', 'Kampanj', 'Process', 'Personal', 'Paket', 'Prestanda']
      : ['Product', 'Price', 'Place', 'Promotion', 'Process', 'People', 'Packaging', 'Performance'],
  }
  const labels = standardLabels[kind]
  const nodes = labels.map((label, index) => {
    const columns = kind === '8p' ? 4 : kind === 'manMachines' ? 3 : 2
    const x = 140 + (index % columns) * 230
    const y = 100 + Math.floor(index / columns) * 180
    return node(
      `node-${index}`,
      label,
      x,
      y,
      index % 2 === 0 ? '#dceaf5' : '#d8eee4',
      kind === '4s' ? 'document' : 'process',
    )
  })
  const edges = nodes.slice(1).map((item, index) => edge(`edge-${index}`, nodes[index].id, item.id))
  return { nodes, edges }
}
