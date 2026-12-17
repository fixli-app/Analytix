export type InnovationPhase =
  'define' | 'contradiction' | 'principles' | 'resources' | 'experiment' | 'decision'

export interface InnovationApplication {
  id: string
  label: string
  prompt: string
}

export const innovationApplications: InnovationApplication[] = [
  {
    id: 'improve',
    label: 'Improve a product or process',
    prompt: 'Define the useful feature and the improvement constraint.',
  },
  {
    id: 'alternative',
    label: 'Improve a useful function',
    prompt: 'Find a better way to deliver the same useful function.',
  },
  {
    id: 'harmful-factor',
    label: 'Eliminate a harmful factor',
    prompt: 'Identify the harmful factor and its current mechanism.',
  },
  {
    id: 'harmful-function',
    label: 'Eliminate a harmful function',
    prompt: 'Separate the harmful function from the useful system.',
  },
  {
    id: 'contradiction',
    label: 'Resolve a contradiction',
    prompt: 'Separate improving and worsening parameters.',
  },
  {
    id: 'synthesize',
    label: 'Synthesize a new system',
    prompt: 'Combine or derive a new useful system.',
  },
  {
    id: 'measurement',
    label: 'Develop a measurement system',
    prompt: 'Measure the quantity directly or substitute an indirect signal.',
  },
  {
    id: 'failure-analysis',
    label: 'Failure analysis',
    prompt: 'State the original failure and reconstruct causal mechanisms.',
  },
  {
    id: 'failure-prediction',
    label: 'Failure prediction',
    prompt: 'Find leading signals and prevent the failure before it occurs.',
  },
  {
    id: 'resources',
    label: 'Utilize resources',
    prompt: 'Use substance, field, information, time, space, and waste resources.',
  },
]

export type InnovationRoute =
  'improve' | 'harmful' | 'contradiction' | 'idealize' | 'synthesize' | 'next-generation'

export interface InnovationProject {
  id: string
  title: string
  problem: string
  desiredOutcome: string
  harmfulEffect: string
  improvingParameter: string
  worseningParameter: string
  selectedPrinciples: string[]
  selectedIdea?: string
  resources: string[]
  experiment: string
  evidence: string
  resourceCategories: string[]
  failureMode: string
  failureCause: string
  failureDetection: string
  failureSeverity: number
  failureLikelihood: number
  failureRisk: number
  applicationId: string
  route: InnovationRoute
  typicalProblems: string[]
  systemName: string
  supersystem: string
  subsystems: string[]
  inputs: string[]
  processDescription: string
  outputs: string[]
  successCriteria: string[]
  constraints: string[]
  ideaNotes: string[]
  decision: 'pending' | 'adopt' | 'adapt' | 'stop'
}

export const innovationPhases: { id: InnovationPhase; label: string; description: string }[] = [
  {
    id: 'define',
    label: 'Define',
    description: 'State the problem, useful result, and harmful effect.',
  },
  {
    id: 'contradiction',
    label: 'Contradiction',
    description: 'Identify what improves and what worsens.',
  },
  {
    id: 'principles',
    label: 'Principles',
    description: 'Explore TRIZ principles and concrete ideas.',
  },
  {
    id: 'resources',
    label: 'Resources',
    description: 'Use existing substances, fields, information, time, and space.',
  },
  { id: 'experiment', label: 'Experiment', description: 'Test the strongest idea with evidence.' },
  { id: 'decision', label: 'Decision', description: 'Adopt, adapt, or stop based on the result.' },
]

export const trizPrinciples: {
  number: number
  name: string
  prompt: string
  examples: string[]
}[] = [
  {
    number: 1,
    name: 'Segmentation',
    prompt: 'Divide the object or process into independent parts.',
    examples: ['Modular components', 'Separate stages', 'Smaller removable units'],
  },
  {
    number: 2,
    name: 'Taking out',
    prompt: 'Remove only the harmful or interfering part.',
    examples: [
      'Add a protective barrier',
      'Separate useful and harmful functions',
      'Isolate a noisy step',
    ],
  },
  {
    number: 10,
    name: 'Preliminary action',
    prompt: 'Perform a needed change before the problem occurs.',
    examples: ['Pre-position resources', 'Pre-treat material', 'Detect conditions early'],
  },
  {
    number: 13,
    name: 'The other way round',
    prompt: 'Invert a fixed arrangement or direction.',
    examples: [
      'Move the force instead of the object',
      'Make the system move around the fixed part',
      'Reverse the sequence',
    ],
  },
  {
    number: 15,
    name: 'Dynamics',
    prompt: 'Make the system adjust automatically to changing conditions.',
    examples: ['Adaptive geometry', 'Variable stiffness', 'Adjustable stages'],
  },
  {
    number: 25,
    name: 'Self-service',
    prompt: 'Let the system maintain or improve itself.',
    examples: ['Internal feedback', 'Automatic cleaning', 'Built-in indicators'],
  },
  {
    number: 35,
    name: 'Parameter changes',
    prompt: 'Change state, concentration, flexibility, temperature, or other parameters.',
    examples: ['Change a threshold', 'Change phase or state', 'Change surface properties'],
  },
  {
    number: 3,
    name: 'Local quality',
    prompt: 'Make only the necessary part local or different.',
    examples: ['Localize heat', 'Use a harder edge', 'Change one region'],
  },
  {
    number: 4,
    name: 'Asymmetry',
    prompt: 'Move from symmetry to asymmetry or increase an existing asymmetry.',
    examples: ['Use asymmetric loading', 'Offset a channel', 'Shape only the active side'],
  },
  {
    number: 5,
    name: 'Merging',
    prompt: 'Combine similar objects or operations.',
    examples: ['Combine functions', 'Merge measurement and control', 'Use one shared structure'],
  },
  {
    number: 6,
    name: 'Universality',
    prompt: 'Let one object perform several functions.',
    examples: ['Multi-purpose tool', 'Shared fixture', 'Combined sensor and actuator'],
  },
  {
    number: 7,
    name: 'Nesting',
    prompt: 'Place objects inside or through others.',
    examples: ['Nested housings', 'Telescoping parts', 'Stacked components'],
  },
  {
    number: 8,
    name: 'Anti-weight',
    prompt: 'Use external forces or media to compensate weight.',
    examples: ['Use buoyancy', 'Use a counterweight', 'Use aerodynamics'],
  },
  {
    number: 9,
    name: 'Preliminary anti-action',
    prompt: 'Create a useful counter-effect before the harmful action appears.',
    examples: ['Add controlled prestress', 'Preload a joint', 'Prepare a safe state'],
  },
  {
    number: 11,
    name: 'Beforehand cushioning',
    prompt: 'Provide emergency protection for a known failure.',
    examples: ['Add a fuse', 'Add a guard', 'Create a safe fallback'],
  },
  {
    number: 12,
    name: 'Equipotentiality',
    prompt: 'Remove unnecessary force differences or movement.',
    examples: ['Keep parts at one level', 'Use free support', 'Remove a height change'],
  },
  {
    number: 14,
    name: 'Spheroidality',
    prompt: 'Use curves, balls, domes, or rotation instead of flat or rigid parts.',
    examples: ['Round corners', 'Use a spherical joint', 'Add a curved guide'],
  },
  {
    number: 16,
    name: 'Partial or excessive action',
    prompt: 'Achieve slightly less or slightly more than expected.',
    examples: [
      'Use overspecification for critical zones',
      'Apply partial treatment',
      'Exceed a threshold deliberately',
    ],
  },
  {
    number: 17,
    name: 'Another dimension',
    prompt: 'Move to an additional spatial dimension or arrange parts differently.',
    examples: ['Stack in two levels', 'Use curved surfaces', 'Arrange around a core'],
  },
  {
    number: 18,
    name: 'Mechanical vibration',
    prompt: 'Use vibration to affect a process or reduce resistance.',
    examples: ['Resonant cleaning', 'Ultrasonic mixing', 'Vibratory sorting'],
  },
  {
    number: 19,
    name: 'Periodic action',
    prompt: 'Replace continuous action with pulses or cycles.',
    examples: ['Pulse a field', 'Add timed operations', 'Cycle supply'],
  },
  {
    number: 20,
    name: 'Continuity of useful action',
    prompt: 'Avoid stops and interruptions.',
    examples: ['Continuous production', 'No-load-free operation', 'Eliminate idle phases'],
  },
  {
    number: 21,
    name: 'Rushing through',
    prompt: 'Perform harmful or slow operations very quickly.',
    examples: ['Short thermal pulse', 'Rapid separation', 'Fast controlled impact'],
  },
  {
    number: 22,
    name: 'Blessing in disguise',
    prompt: 'Turn a harmful effect into a benefit.',
    examples: ['Reuse waste heat', 'Use vibration for cleaning', 'Turn scrap into shielding'],
  },
  {
    number: 23,
    name: 'Feedback',
    prompt: 'Introduce monitoring and correction.',
    examples: ['Closed-loop control', 'Automatic alerts', 'Process sampling'],
  },
  {
    number: 24,
    name: 'Intermediary',
    prompt: 'Use a temporary or mediating object, field, or process.',
    examples: ['Temporary fixture', 'Transfer medium', 'Temporary protective layer'],
  },
  {
    number: 26,
    name: 'Copying',
    prompt: 'Replace an expensive or difficult object with a simpler copy.',
    examples: ['Digital twin', 'Scale model', 'Optical or software copy'],
  },
  {
    number: 27,
    name: 'Cheap short-lived objects',
    prompt: 'Replace a durable part with many low-cost disposable parts.',
    examples: ['Consumable insert', 'Replaceable filter', 'Single-use sensor'],
  },
  {
    number: 28,
    name: 'Mechanics substitution',
    prompt: 'Replace a mechanical system with an optical, electrical, acoustic, or thermal system.',
    examples: [
      'Sensor instead of linkage',
      'Field instead of moving part',
      'Software instead of mechanism',
    ],
  },
  {
    number: 29,
    name: 'Pneumatic or hydraulic construction',
    prompt: 'Use gas or liquid systems for force and movement.',
    examples: ['Inflatable support', 'Hydraulic damping', 'Air cushion'],
  },
  {
    number: 30,
    name: 'Flexible shells and thin films',
    prompt: 'Use thin membranes or flexible barriers.',
    examples: ['Protective film', 'Flexible seal', 'Inflatable enclosure'],
  },
  {
    number: 31,
    name: 'Porous materials',
    prompt: 'Give an object pores or a porous structure.',
    examples: ['Filter', 'Cushion', 'Controlled absorption'],
  },
  {
    number: 32,
    name: 'Color changes',
    prompt: 'Change color or optical properties to improve detection or effect.',
    examples: ['Status indicator', 'Thermal paint', 'Transparent zone'],
  },
  {
    number: 33,
    name: 'Homogeneity',
    prompt: 'Use compatible or identical materials and interfaces.',
    examples: ['Matching materials', 'Uniform components', 'Shared surface chemistry'],
  },
  {
    number: 34,
    name: 'Discarding and regenerating parts',
    prompt: 'Remove unusable parts or regenerate them in place.',
    examples: ['Peel-off layer', 'Consumable insert', 'Self-healing material'],
  },
  {
    number: 36,
    name: 'Phase transitions',
    prompt: 'Use a phase change and its associated effects.',
    examples: ['Melting/solidifying', 'Gas/liquid transition', 'Thermal storage'],
  },
  {
    number: 37,
    name: 'Thermal expansion',
    prompt: 'Use expansion or contraction caused by temperature.',
    examples: ['Thermal fitting', 'Expansion joint', 'Temperature compensation'],
  },
  {
    number: 38,
    name: 'Strong oxidizers',
    prompt: 'Use oxygen-rich or highly reactive fields/materials.',
    examples: ['Active atmosphere', 'Enriched process gas', 'Reactive additive'],
  },
  {
    number: 39,
    name: 'Inert atmosphere',
    prompt: 'Replace active surroundings with a neutral environment.',
    examples: ['Nitrogen enclosure', 'Vacuum', 'Inert filler'],
  },
  {
    number: 40,
    name: 'Composite materials',
    prompt: 'Use materials whose properties vary by region or layer.',
    examples: ['Layered structure', 'Fiber composite', 'Functionally graded material'],
  },
]

export function defaultInnovationProject(): InnovationProject {
  return {
    id: `innovation-${Date.now()}`,
    title: 'New innovation project',
    problem: '',
    desiredOutcome: '',
    harmfulEffect: '',
    improvingParameter: '',
    worseningParameter: '',
    selectedPrinciples: [],
    resources: [],
    experiment: '',
    evidence: '',
    applicationId: 'improve',
    route: 'improve',
    typicalProblems: [],
    systemName: '',
    supersystem: '',
    subsystems: [],
    inputs: [],
    processDescription: '',
    outputs: [],
    successCriteria: [],
    constraints: [],
    ideaNotes: [],
    resourceCategories: [],
    failureMode: '',
    failureCause: '',
    failureDetection: '',
    failureSeverity: 1,
    failureLikelihood: 1,
    failureRisk: 1,
    decision: 'pending',
  }
}

export interface InnovationIllustrationReference {
  id: string
  title: string
  description: string
  image: string
  principles: string[]
  resources: string[]
  category: string
}

export interface RankedInnovationIllustration {
  illustration: InnovationIllustrationReference & { matchReasons: string[] }
  score: number
}

const smartMatchStopTerms = new Set([
  'about',
  'after',
  'before',
  'become',
  'better',
  'change',
  'changing',
  'current',
  'effect',
  'improve',
  'problem',
  'process',
  'result',
  'solution',
  'system',
  'without',
  'take',
  'takes',
  'make',
  'making',
  'using',
  'use',
  'time',
  'below',
  'above',
])

function termsFrom(value: string): string[] {
  return Array.from(
    new Set(
      value
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((term) => term.length >= 4),
    ),
  )
}

export function rankInnovationIllustrations(
  illustrations: InnovationIllustrationReference[],
  project: InnovationProject,
  query = '',
  mode: 'relevant' | 'all' = 'relevant',
): RankedInnovationIllustration[] {
  const normalizedQuery = query.trim().toLowerCase()
  const selectedPrinciples = project.selectedPrinciples.map((name) => name.toLowerCase())
  const selectedResources = project.resourceCategories.map((name) => name.toLowerCase())
  const projectTerms = termsFrom(
    [
      project.problem,
      project.desiredOutcome,
      project.improvingParameter,
      project.worseningParameter,
    ].join(' '),
  ).filter((term) => !smartMatchStopTerms.has(term))

  return illustrations
    .map((illustration) => {
      const text = `${illustration.title} ${illustration.description}`.toLowerCase()
      const principleMatches = illustration.principles.filter((name) =>
        selectedPrinciples.includes(name.toLowerCase()),
      )
      const resourceMatches = illustration.resources.filter((name) =>
        selectedResources.includes(name.toLowerCase()),
      )
      const semanticSynonyms: Record<string, string[]> = {
        noise: ['noise', 'acoustic', 'vibration', 'sound'],
        acoustic: ['noise', 'acoustic', 'vibration', 'sound'],
        sound: ['noise', 'acoustic', 'vibration', 'sound'],
        vibration: ['noise', 'acoustic', 'vibration', 'sound'],
        temperature: ['heat', 'thermal', 'temperature', 'cooling'],
        heat: ['heat', 'thermal', 'temperature', 'cooling'],
        cooling: ['heat', 'thermal', 'temperature', 'cooling'],
      }
      const termMatches = projectTerms.filter((term) => {
        const synonyms = semanticSynonyms[term] ?? [term]
        return synonyms.some((synonym) => text.includes(synonym))
      })
      const queryMatches = !normalizedQuery
        ? true
        : `${illustration.title} ${illustration.description} ${illustration.principles.join(' ')}`
            .toLowerCase()
            .includes(normalizedQuery)

      const matchReasons = [
        ...(normalizedQuery && queryMatches ? [`Text match: ${query.trim()}`] : []),
        ...principleMatches.map((name) => `Selected principle: ${name}`),
        ...resourceMatches.map((name) => `Available resource: ${name}`),
        ...termMatches.slice(0, 2).map((name) => `Problem language: ${name}`),
      ]
      const score =
        principleMatches.length * 18 +
        resourceMatches.length * 12 +
        termMatches.length * 4 +
        (normalizedQuery && queryMatches ? 30 : 0)

      return { illustration: { ...illustration, matchReasons }, score, queryMatches }
    })
    .filter(
      ({ score, queryMatches }) =>
        queryMatches && (mode === 'all' || Boolean(normalizedQuery) || score > 0),
    )
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.illustration.title.localeCompare(right.illustration.title, 'en'),
    )
    .map(({ illustration, score }) => ({ illustration, score }))
}

export interface InnovationConcept {
  id: string
  title: string
  description: string
  principleName: string
  impact: number
  feasibility: number
  risk: number
  experiment: string
}

export function generateInnovationConcepts(project: InnovationProject): InnovationConcept[] {
  const selected = project.selectedPrinciples
    .map((name) => trizPrinciples.find((principle) => principle.name === name))
    .filter((principle): principle is (typeof trizPrinciples)[number] => Boolean(principle))
  const principles = selected.length
    ? selected
    : trizPrinciples.filter((principle) =>
        ['Segmentation', 'Dynamics', 'Feedback'].includes(principle.name),
      )
  const improving = project.improvingParameter.trim() || 'the desired outcome'
  const worsening = project.worseningParameter.trim() || 'the current constraint'
  const problem = project.problem.trim() || 'the stated problem'

  const approaches = [
    {
      label: 'Direct separation',
      description: 'Separate the useful action from the harmful trade-off.',
      impact: 92,
      feasibility: 72,
      risk: 28,
    },
    {
      label: 'Adaptive control',
      description: 'Let the system detect conditions and adjust itself.',
      impact: 84,
      feasibility: 64,
      risk: 38,
    },
    {
      label: 'Resource conversion',
      description: 'Use an existing substance, field, time, space, or waste signal.',
      impact: 78,
      feasibility: 88,
      risk: 22,
    },
  ]

  return approaches.map((approach, index) => {
    const principle = principles[index % principles.length]
    return {
      id: `concept-${index + 1}`,
      title: `${approach.label}: ${principle.name}`,
      description: `${approach.description} Apply “${principle.name}” to improve ${improving} while limiting ${worsening} in the context of ${problem}.`,
      principleName: principle.name,
      impact: approach.impact,
      feasibility: approach.feasibility,
      risk: approach.risk,
      experiment: `Create a small test for “${principle.name}”: vary ${improving}, hold ${worsening} visible, and record 5–10 observations before and after. Success means ${project.desiredOutcome || 'the target outcome'} improves without a measurable deterioration in ${worsening}.`,
    }
  })
}

export function innovationCompletion(project: InnovationProject): number {
  const fields = [
    project.title,
    project.problem,
    project.desiredOutcome,
    project.harmfulEffect,
    project.improvingParameter,
    project.worseningParameter,
  ]
  const textScore = fields.filter((value) => value.trim()).length / fields.length
  const methodScore =
    (project.selectedPrinciples.length > 0 ? 0.25 : 0) +
    (project.resources.length > 0 || project.resourceCategories.length > 0 ? 0.25 : 0) +
    (project.experiment.trim() ? 0.25 : 0) +
    (project.decision !== 'pending' ? 0.25 : 0)
  return Math.round(Math.min(1, textScore * 0.65 + methodScore) * 100)
}
