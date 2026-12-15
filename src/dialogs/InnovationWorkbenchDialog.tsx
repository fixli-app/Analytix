import { useEffect, useMemo, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Layers3,
  Sparkles,
  Target,
  X,
} from 'lucide-react'
import { QuickGuide } from '../components/QuickGuide'
import { recommendContradictionPrinciples } from '../innovation/contradictionMatrix'
import innovationIllustrationsData from '../innovation/innovationIllustrations.json'
import {
  defaultInnovationProject,
  innovationCompletion,
  innovationPhases,
  trizPrinciples,
  innovationApplications,
  generateInnovationConcepts,
  rankInnovationIllustrations,
  type InnovationConcept,
  type InnovationPhase,
  type InnovationProject,
} from '../innovation/innovationWorkbench'

interface InnovationWorkbenchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const storageKey = 'meanstat-innovation-workbench-v1'

interface InnovationIllustration {
  id: string
  title: string
  description: string
  image: string
  principles: string[]
  resources: string[]
  category: string
  matchReasons?: string[]
}

const innovationIllustrations = innovationIllustrationsData as InnovationIllustration[]

const innovationRoutes = [
  {
    id: 'improve' as const,
    index: '01',
    title: 'Improve',
    copy: 'Make useful performance better.',
  },
  {
    id: 'harmful' as const,
    index: '02',
    title: 'Eliminate harmful',
    copy: 'Remove a harmful action or effect.',
  },
  {
    id: 'contradiction' as const,
    index: '03',
    title: 'Resolve contradiction',
    copy: 'Improve one parameter without worsening another.',
  },
  {
    id: 'idealize' as const,
    index: '04',
    title: 'Idealize',
    copy: 'Get the benefit with less system effort.',
  },
  {
    id: 'synthesize' as const,
    index: '05',
    title: 'Synthesize',
    copy: 'Combine existing parts into a new system.',
  },
  {
    id: 'next-generation' as const,
    index: '06',
    title: 'Next generation',
    copy: 'Design beyond the current solution.',
  },
]

const typicalProblemOptions = [
  'Improve productivity',
  'Improve convenience',
  'Increase reliability',
  'Improve mechanical strength',
  'Improve manufacturing accuracy',
  'Reduce cost',
  'Reduce complexity',
  'Reduce weight',
  'Reduce energy use',
  'Reduce time wasted',
  'Improve functional efficiency',
  'Reduce deformation',
  'Reduce noise',
  'Reduce wear',
  'Reduce contamination',
  'Reduce overheating',
]

const workedExamples = [
  {
    title: 'Reduce changeover time',
    problem: 'Changing a filling line takes 45 minutes.',
    outcome: 'Changeover below 10 minutes without increasing defects.',
    principle: 'Segmentation',
  },
  {
    title: 'Detect bearing failure earlier',
    problem: 'A bearing fails without a useful warning signal.',
    outcome: 'Detect unusual vibration 2 weeks before failure.',
    principle: 'Feedback',
  },
  {
    title: 'Make packaging stronger',
    problem: 'More protection increases weight and material cost.',
    outcome: 'Keep protection while reducing weight by 15%.',
    principle: 'Local quality',
  },
]

export function InnovationWorkbenchDialog({ open, onOpenChange }: InnovationWorkbenchDialogProps) {
  const [project, setProject] = useState<InnovationProject>(defaultInnovationProject)
  const [phase, setPhase] = useState<InnovationPhase>('define')

  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(storageKey) ?? 'null',
      ) as InnovationProject | null
      if (saved) setProject(saved)
    } catch {
      setProject(defaultInnovationProject())
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(project))
    } catch {
      // Browser storage can be unavailable in restricted contexts.
    }
  }, [project])

  const [principleSearch, setPrincipleSearch] = useState('')
  const [illustrationSearch, setIllustrationSearch] = useState('')
  const [illustrationFilter, setIllustrationFilter] = useState<'relevant' | 'all'>('relevant')
  const [selectedIllustration, setSelectedIllustration] = useState<InnovationIllustration | null>(
    null,
  )
  const [expressSelectedId, setExpressSelectedId] = useState<string>('')
  const [illustrationPageSize, setIllustrationPageSize] = useState(24)
  const [concepts, setConcepts] = useState<InnovationConcept[]>([])
  const [entryMode, setEntryMode] = useState<'express' | 'manual'>('express')
  const [expressStep, setExpressStep] = useState<'route' | 'problem' | 'match'>('route')
  const filteredPrinciples = useMemo(() => {
    const query = principleSearch.trim().toLowerCase()
    if (!query) return trizPrinciples
    return trizPrinciples.filter((principle) =>
      `${principle.number} ${principle.name} ${principle.prompt} ${principle.examples.join(' ')}`
        .toLowerCase()
        .includes(query),
    )
  }, [principleSearch])
  const completion = innovationCompletion(project)

  const rankedIllustrations = useMemo(() => {
    const expressProject =
      entryMode === 'express'
        ? {
            ...project,
            problem:
              project.typicalProblems.length > 0
                ? `${project.typicalProblems.join(' ')} ${project.problem}`
                : project.problem,
            desiredOutcome:
              project.typicalProblems.length > 0
                ? `${project.typicalProblems.join(' ')} ${project.desiredOutcome}`
                : project.desiredOutcome,
          }
        : project

    return rankInnovationIllustrations(
      innovationIllustrations,
      expressProject,
      entryMode === 'express' ? '' : illustrationSearch,
      entryMode === 'express' ? 'relevant' : illustrationFilter,
    ).map(({ illustration }) => illustration)
  }, [entryMode, illustrationFilter, illustrationSearch, project])

  const expressAlternatives = useMemo(() => {
    const diversified: InnovationIllustration[] = []
    const usedPrinciples = new Set<string>()
    const usedCategories = new Set<string>()

    for (const illustration of rankedIllustrations) {
      const primaryPrinciple = illustration.principles[0]
      if (
        (primaryPrinciple && !usedPrinciples.has(primaryPrinciple)) ||
        !usedCategories.has(illustration.category)
      ) {
        diversified.push(illustration)
        if (primaryPrinciple) usedPrinciples.add(primaryPrinciple)
        usedCategories.add(illustration.category)
      }
      if (diversified.length === 4) break
    }

    if (diversified.length < 4) {
      for (const illustration of rankedIllustrations) {
        if (!diversified.includes(illustration)) diversified.push(illustration)
        if (diversified.length === 4) break
      }
    }

    return diversified.slice(0, 4)
  }, [rankedIllustrations])

  const expressSelected =
    expressAlternatives.find((illustration) => illustration.id === expressSelectedId) ??
    expressAlternatives[0]

  useEffect(() => {
    if (!expressAlternatives.length) {
      setExpressSelectedId('')
      return
    }
    if (!expressAlternatives.some((illustration) => illustration.id === expressSelectedId)) {
      setExpressSelectedId(expressAlternatives[0].id)
    }
  }, [expressAlternatives, expressSelectedId])

  useEffect(() => {
    setIllustrationPageSize(24)
  }, [
    illustrationSearch,
    illustrationFilter,
    project.selectedPrinciples,
    project.resourceCategories,
  ])

  function update(
    field: keyof InnovationProject,
    value: InnovationProject[keyof InnovationProject],
  ) {
    setProject((current) => ({ ...current, [field]: value }))
  }

  function applyIllustration(illustration: InnovationIllustration) {
    const principle = illustration.principles[0]
    setProject((current) => ({
      ...current,
      selectedPrinciples:
        principle && !current.selectedPrinciples.includes(principle)
          ? [...current.selectedPrinciples, principle].slice(-6)
          : current.selectedPrinciples,
      resourceCategories:
        illustration.resources.length > 0
          ? Array.from(new Set([...current.resourceCategories, ...illustration.resources])).slice(
              -6,
            )
          : current.resourceCategories,
      experiment: `Adapt the proven approach “${illustration.title}” as a small test. ${illustration.description} Record 5–10 observations, compare the baseline with the adapted design, and document any negative trade-off.`,
    }))
  }

  function togglePrinciple(name: string) {
    setProject((current) => ({
      ...current,
      selectedPrinciples: current.selectedPrinciples.includes(name)
        ? current.selectedPrinciples.filter((item) => item !== name)
        : [...current.selectedPrinciples, name].slice(-6),
    }))
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content innovation-workbench-dialog">
          <div className="innovation-workbench-header">
            <div>
              <span>INNOVATION STUDIO</span>
              <Dialog.Title>Turn a problem into a testable idea</Dialog.Title>
              <Dialog.Description>
                Guided steps from contradiction to evidence and decision.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button className="icon-button" type="button" aria-label="Close Innovation Studio">
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>
          <QuickGuide
            title="How to use Innovation Studio"
            summary="Move from a clear problem to a testable idea without losing evidence."
            steps={[
              'Define the problem and harmful effect.',
              'State the contradiction and improve one parameter.',
              'Choose principles, resources, an experiment, and a decision.',
            ]}
            tips={[
              'Keep the problem measurable.',
              'Prefer one small experiment before a large implementation.',
            ]}
          />
          <div className="innovation-workbench-progress">
            <span>{completion}% complete</span>
            <div>
              <span style={{ width: `${completion}%` }} />
            </div>
          </div>
          <div className="innovation-workbench-layout">
            <aside className="innovation-phase-list">
              {innovationPhases.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  className={phase === item.id ? 'active' : ''}
                  onClick={() => setPhase(item.id)}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <strong>{item.label}</strong>
                  <small>{item.description}</small>
                  {phase === item.id && <ChevronRight size={14} />}
                </button>
              ))}
            </aside>
            <main className="innovation-workbench-main">
              {phase === 'define' && (
                <section>
                  <div className="innovation-section-heading">
                    <div>
                      <span>PROBLEM FRAME</span>
                      <h2>Define the problem</h2>
                    </div>
                    <span className="innovation-phase-count">1 / 6</span>
                  </div>
                  <div className="innovation-entry-mode" aria-label="Choose setup style">
                    <button
                      type="button"
                      className={entryMode === 'express' ? 'active' : ''}
                      aria-pressed={entryMode === 'express'}
                      onClick={() => setEntryMode('express')}
                    >
                      <span>Express</span>
                      <strong>Click through</strong>
                      <small>Find a proven route and matching illustration quickly.</small>
                    </button>
                    <button
                      type="button"
                      className={entryMode === 'manual' ? 'active' : ''}
                      aria-pressed={entryMode === 'manual'}
                      onClick={() => setEntryMode('manual')}
                    >
                      <span>Detailed</span>
                      <strong>Write and refine</strong>
                      <small>Describe the situation and customize every field.</small>
                    </button>
                  </div>
                  {entryMode === 'express' ? (
                    <div className="innovation-express-flow">
                      <div className="innovation-express-progress" aria-label="Express steps">
                        {(['route', 'problem', 'match'] as const).map((step, index) => (
                          <button
                            type="button"
                            key={step}
                            className={expressStep === step ? 'active' : ''}
                            onClick={() => setExpressStep(step)}
                          >
                            <span>{index + 1}</span>
                            <strong>
                              {step === 'route'
                                ? 'Goal'
                                : step === 'problem'
                                  ? 'Typical problem'
                                  : 'Matches'}
                            </strong>
                          </button>
                        ))}
                      </div>
                      {expressStep === 'route' && (
                        <div className="innovation-route-grid" aria-label="Choose a solution route">
                          {innovationRoutes.map((route) => (
                            <button
                              type="button"
                              key={route.id}
                              className={project.route === route.id ? 'active' : ''}
                              aria-pressed={project.route === route.id}
                              onClick={() => update('route', route.id)}
                            >
                              <span>{route.index}</span>
                              <strong>{route.title}</strong>
                              <small>{route.copy}</small>
                              {project.route === route.id && <Check size={14} />}
                            </button>
                          ))}
                        </div>
                      )}
                      {expressStep === 'problem' && (
                        <fieldset className="innovation-express-problems">
                          <legend>What do you want to change?</legend>
                          {typicalProblemOptions.map((item) => (
                            <button
                              type="button"
                              key={item}
                              className={project.typicalProblems.includes(item) ? 'active' : ''}
                              aria-pressed={project.typicalProblems.includes(item)}
                              onClick={() =>
                                setProject((current) => ({
                                  ...current,
                                  typicalProblems: current.typicalProblems.includes(item)
                                    ? current.typicalProblems.filter((value) => value !== item)
                                    : [...current.typicalProblems, item].slice(-6),
                                  problem: current.problem || item,
                                  desiredOutcome:
                                    current.desiredOutcome ||
                                    `Successfully improve or reduce ${item.toLowerCase()}.`,
                                }))
                              }
                            >
                              <span>
                                {String(typicalProblemOptions.indexOf(item) + 1).padStart(2, '0')}
                              </span>
                              <strong>{item}</strong>
                              {project.typicalProblems.includes(item) && <Check size={14} />}
                            </button>
                          ))}
                        </fieldset>
                      )}
                      {expressStep === 'match' && (
                        <div className="innovation-express-matches">
                          <div className="innovation-express-summary">
                            <span>Recommended route</span>
                            <strong>
                              {innovationRoutes.find((route) => route.id === project.route)
                                ?.title ?? 'Improve'}
                            </strong>
                            <small>
                              {project.typicalProblems.join(' · ') || 'Choose a typical problem'}
                            </small>
                          </div>
                          {expressAlternatives.length > 0 && (
                            <div className="innovation-express-alternatives">
                              <div className="innovation-express-alternatives-heading">
                                <strong>Choose the closest approach</strong>
                                <span>{expressAlternatives.length} smart alternatives</span>
                              </div>
                              <div className="innovation-express-alternatives-grid">
                                {expressAlternatives.map((illustration, index) => (
                                  <button
                                    type="button"
                                    key={illustration.id}
                                    className={
                                      expressSelected?.id === illustration.id ? 'active' : ''
                                    }
                                    aria-pressed={expressSelected?.id === illustration.id}
                                    onClick={() => setExpressSelectedId(illustration.id)}
                                  >
                                    <span>{String(index + 1).padStart(2, '0')}</span>
                                    <img src={illustration.image} alt="" />
                                    <strong>{illustration.title}</strong>
                                    {expressSelected?.id === illustration.id && <Check size={14} />}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                          {expressSelected && (
                            <article className="innovation-express-result-hero">
                              <div className="innovation-express-result-image">
                                <img src={expressSelected.image} alt="" />
                                <span>
                                  {expressSelected.id === expressAlternatives[0].id
                                    ? 'Best match'
                                    : 'Selected alternative'}
                                </span>
                              </div>
                              <div className="innovation-express-result-copy">
                                <small>{expressSelected.category.replace('_', '–')}</small>
                                <h3>{expressSelected.title}</h3>
                                <p>{expressSelected.description}</p>
                                <div className="innovation-express-reasons">
                                  {(expressSelected.matchReasons ?? [])
                                    .slice(0, 3)
                                    .map((reason) => (
                                      <span key={reason}>{reason}</span>
                                    ))}
                                </div>
                                <span className="innovation-express-auto-note">
                                  <Check size={14} /> Selected from {expressAlternatives.length}{' '}
                                  smart alternatives
                                </span>
                              </div>
                            </article>
                          )}
                          {!expressSelected && (
                            <div className="innovation-smart-empty">
                              <strong>No illustration match found</strong>
                              <span>
                                Choose another typical problem or switch to Detailed mode.
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                      <div className="innovation-express-actions">
                        {expressStep !== 'route' && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpressStep(expressStep === 'match' ? 'problem' : 'route')
                            }
                          >
                            <ChevronLeft size={15} /> Previous
                          </button>
                        )}
                        {expressStep !== 'match' && (
                          <button
                            type="button"
                            className="primary"
                            onClick={() =>
                              setExpressStep(expressStep === 'route' ? 'problem' : 'match')
                            }
                          >
                            Next <ChevronRight size={15} />
                          </button>
                        )}
                        {expressStep === 'match' && (
                          <button
                            type="button"
                            className="primary"
                            disabled={!expressSelected}
                            onClick={() => {
                              if (expressSelected) {
                                applyIllustration(expressSelected)
                                setSelectedIllustration(expressSelected)
                              }
                              setPhase('experiment')
                            }}
                          >
                            Continue to test plan <ChevronRight size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="innovation-language-note">
                        <Lightbulb size={16} />
                        <span>
                          <strong>Describe it in everyday language</strong>
                          <small>
                            Use simple words a person outside the field could understand.
                          </small>
                        </span>
                      </div>
                      <div className="innovation-example-strip">
                        {workedExamples.map((example) => (
                          <button
                            type="button"
                            key={example.title}
                            onClick={() => {
                              setProject((current) => ({
                                ...current,
                                title: example.title,
                                problem: example.problem,
                                desiredOutcome: example.outcome,
                                harmfulEffect: `The current situation creates delay, risk, or waste: ${example.problem}`,
                              }))
                            }}
                          >
                            <span>WORKED EXAMPLE</span>
                            <strong>{example.title}</strong>
                            <small>
                              {example.principle} · {example.outcome}
                            </small>
                          </button>
                        ))}
                      </div>
                      <label>
                        <span>Innovation application</span>
                        <select
                          value={project.applicationId}
                          onChange={(event) => update('applicationId', event.target.value)}
                        >
                          {innovationApplications.map((application) => (
                            <option key={application.id} value={application.id}>
                              {application.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span>Project title</span>
                        <input
                          value={project.title}
                          onChange={(event) => update('title', event.target.value)}
                        />
                      </label>
                      <label>
                        <span>Situation in everyday language</span>
                        <textarea
                          value={project.problem}
                          onChange={(event) => update('problem', event.target.value)}
                          placeholder="Describe the unwanted situation clearly."
                        />
                      </label>
                      <label>
                        <span>Desired outcome</span>
                        <textarea
                          value={project.desiredOutcome}
                          onChange={(event) => update('desiredOutcome', event.target.value)}
                          placeholder="What should become better?"
                        />
                      </label>
                      <fieldset className="innovation-typical-problems">
                        <legend>Typical problem directions</legend>
                        <div>
                          {typicalProblemOptions.map((item) => (
                            <button
                              type="button"
                              key={item}
                              className={project.typicalProblems.includes(item) ? 'active' : ''}
                              aria-pressed={project.typicalProblems.includes(item)}
                              onClick={() =>
                                setProject((current) => ({
                                  ...current,
                                  typicalProblems: current.typicalProblems.includes(item)
                                    ? current.typicalProblems.filter((value) => value !== item)
                                    : [...current.typicalProblems, item].slice(-6),
                                }))
                              }
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                      </fieldset>
                      <label>
                        <span>Harmful effect</span>
                        <textarea
                          value={project.harmfulEffect}
                          onChange={(event) => update('harmfulEffect', event.target.value)}
                          placeholder="What is causing cost, risk, waste, or failure?"
                        />
                      </label>
                    </>
                  )}
                </section>
              )}
              {phase === 'contradiction' && (
                <section>
                  <div className="innovation-section-heading">
                    <div>
                      <span>SYSTEM MAP</span>
                      <h2>Understand the system</h2>
                    </div>
                    <span className="innovation-phase-count">2 / 6</span>
                  </div>
                  <div className="innovation-system-map" aria-label="System map">
                    <div className="innovation-system-level">
                      <span>Supersystem</span>
                      <input
                        value={project.supersystem}
                        onChange={(event) => update('supersystem', event.target.value)}
                        placeholder="Environment, customer, factory..."
                      />
                    </div>
                    <div className="innovation-system-flow">
                      <div>
                        <span>Inputs</span>
                        <textarea
                          value={project.inputs.join('\n')}
                          onChange={(event) =>
                            update('inputs', event.target.value.split('\n').filter(Boolean))
                          }
                          placeholder="Material\nInformation\nEnergy"
                        />
                      </div>
                      <div className="innovation-system-core">
                        <span>System</span>
                        <input
                          value={project.systemName}
                          onChange={(event) => update('systemName', event.target.value)}
                          placeholder="Name the system"
                        />
                        <textarea
                          value={project.processDescription}
                          onChange={(event) => update('processDescription', event.target.value)}
                          placeholder="What happens inside?"
                        />
                      </div>
                      <div>
                        <span>Outputs</span>
                        <textarea
                          value={project.outputs.join('\n')}
                          onChange={(event) =>
                            update('outputs', event.target.value.split('\n').filter(Boolean))
                          }
                          placeholder="Useful result\nWaste\nEffect"
                        />
                      </div>
                    </div>
                    <div className="innovation-system-level">
                      <span>Subsystems</span>
                      <textarea
                        value={project.subsystems.join('\n')}
                        onChange={(event) =>
                          update('subsystems', event.target.value.split('\n').filter(Boolean))
                        }
                        placeholder="List the parts or stages"
                      />
                    </div>
                  </div>
                  <div
                    className="innovation-contradiction-visual"
                    aria-label="Contradiction diagram"
                  >
                    <div>
                      <span>Improve</span>
                      <strong>{project.improvingParameter || 'Desired parameter'}</strong>
                    </div>
                    <div className="innovation-contradiction-arrow">
                      <span />
                      <strong>but</strong>
                      <span />
                    </div>
                    <div>
                      <span>Avoid worsening</span>
                      <strong>{project.worseningParameter || 'Dependent parameter'}</strong>
                    </div>
                  </div>
                  <p>
                    Separate the parameter you want to improve from the parameter that gets worse.
                  </p>
                  <label>
                    <span>Improving parameter</span>
                    <input
                      value={project.improvingParameter}
                      onChange={(event) => update('improvingParameter', event.target.value)}
                      placeholder="For example: speed or strength"
                    />
                  </label>
                  <label>
                    <span>Worsening parameter</span>
                    <input
                      value={project.worseningParameter}
                      onChange={(event) => update('worseningParameter', event.target.value)}
                      placeholder="For example: cost or energy use"
                    />
                  </label>
                  <div className="innovation-matrix-recommendation">
                    <strong>Recommended starting principles</strong>
                    {recommendContradictionPrinciples(
                      project.improvingParameter,
                      project.worseningParameter,
                    ).principleNumbers.map((number) => {
                      const principle = trizPrinciples.find((item) => item.number === number)
                      if (!principle) return null
                      return (
                        <button
                          type="button"
                          key={principle.number}
                          onClick={() => togglePrinciple(principle.name)}
                        >
                          <span>{String(principle.number).padStart(2, '0')}</span>
                          <strong>{principle.name}</strong>
                          <small>{principle.prompt}</small>
                        </button>
                      )
                    })}
                  </div>
                </section>
              )}
              {phase === 'principles' && (
                <section>
                  <div className="innovation-section-heading">
                    <div>
                      <span>IDEA GENERATOR</span>
                      <h2>Explore principles</h2>
                    </div>
                    <span className="innovation-phase-count">3 / 6</span>
                  </div>
                  <div className="innovation-concept-studio">
                    <div>
                      <span>LOCAL CONCEPT ENGINE</span>
                      <strong>Turn principles into testable solutions</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConcepts(generateInnovationConcepts(project))}
                    >
                      <Sparkles size={15} />
                      Generate concepts
                    </button>
                  </div>
                  <section
                    className="innovation-illustration-library"
                    aria-label="Illustration library"
                  >
                    <div className="innovation-library-heading">
                      <div>
                        <span>INNOVATION REFERENCE LIBRARY</span>
                        <strong>
                          {innovationIllustrations.length} real-world solution illustrations
                        </strong>
                      </div>
                      <div
                        className="innovation-library-filter"
                        role="group"
                        aria-label="Illustration filter"
                      >
                        <button
                          type="button"
                          className={illustrationFilter === 'relevant' ? 'active' : ''}
                          aria-pressed={illustrationFilter === 'relevant'}
                          onClick={() => setIllustrationFilter('relevant')}
                        >
                          Smart matches
                        </button>
                        <button
                          type="button"
                          className={illustrationFilter === 'all' ? 'active' : ''}
                          aria-pressed={illustrationFilter === 'all'}
                          onClick={() => setIllustrationFilter('all')}
                        >
                          All {innovationIllustrations.length}
                        </button>
                      </div>
                    </div>
                    <label className="innovation-library-search">
                      <span>Search the complete illustration library</span>
                      <input
                        value={illustrationSearch}
                        onChange={(event) => setIllustrationSearch(event.target.value)}
                        placeholder="Try vibration, heat pipe, packaging, control, waste..."
                      />
                    </label>
                    {selectedIllustration ? (
                      <div className="innovation-illustration-preview">
                        <button
                          type="button"
                          className="innovation-preview-back"
                          onClick={() => setSelectedIllustration(null)}
                        >
                          <ChevronLeft size={14} /> Back to library
                        </button>
                        <img src={selectedIllustration.image} alt="" />
                        <div>
                          <span>{selectedIllustration.category.replace('_', '–')}</span>
                          <h3>{selectedIllustration.title}</h3>
                          <p>{selectedIllustration.description}</p>
                          {selectedIllustration.matchReasons &&
                            selectedIllustration.matchReasons.length > 0 && (
                              <div
                                className="innovation-match-reasons"
                                aria-label="Why this matches"
                              >
                                {selectedIllustration.matchReasons.slice(0, 4).map((reason) => (
                                  <span key={reason}>{reason}</span>
                                ))}
                              </div>
                            )}
                          <div className="innovation-library-tags">
                            {selectedIllustration.principles.map((principle) => (
                              <span key={principle}>{principle}</span>
                            ))}
                            {selectedIllustration.resources.map((resource) => (
                              <span key={resource}>{resource}</span>
                            ))}
                          </div>
                          <button
                            type="button"
                            className="innovation-library-use"
                            onClick={() => {
                              applyIllustration(selectedIllustration)
                              setPhase('experiment')
                              setSelectedIllustration(null)
                            }}
                          >
                            <Target size={14} /> Use this approach in experiment
                          </button>
                        </div>
                      </div>
                    ) : rankedIllustrations.length === 0 ? (
                      <div className="innovation-smart-empty">
                        <strong>No strong smart match found</strong>
                        <span>
                          Choose a principle or resource, refine the problem, or switch to All 937
                          to browse every reference.
                        </span>
                      </div>
                    ) : (
                      <div className="innovation-illustration-grid">
                        {rankedIllustrations.slice(0, illustrationPageSize).map((illustration) => (
                          <button
                            type="button"
                            key={illustration.id}
                            onClick={() => setSelectedIllustration(illustration)}
                          >
                            <span className="innovation-illustration-image">
                              <img src={illustration.image} alt="" loading="lazy" />
                            </span>
                            <span className="innovation-illustration-copy">
                              <small>{illustration.category.replace('_', '–')}</small>
                              <strong>{illustration.title}</strong>
                              <em>
                                {illustration.matchReasons?.[0] ??
                                  illustration.principles[0] ??
                                  illustration.resources[0] ??
                                  'Innovation example'}
                              </em>
                            </span>
                            <ChevronRight size={14} />
                          </button>
                        ))}
                      </div>
                    )}
                    {!selectedIllustration && rankedIllustrations.length > illustrationPageSize && (
                      <div className="innovation-illustration-load-more">
                        <span>
                          Showing {Math.min(illustrationPageSize, rankedIllustrations.length)} of{' '}
                          {rankedIllustrations.length}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setIllustrationPageSize((size) =>
                              Math.min(size + 24, rankedIllustrations.length),
                            )
                          }
                        >
                          Load 24 more
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    )}
                  </section>
                  {concepts.length > 0 && (
                    <div className="innovation-concept-grid">
                      {concepts.map((concept, index) => (
                        <article key={concept.id}>
                          <div className="innovation-concept-head">
                            <span>OPTION {index + 1}</span>
                            <strong>{concept.title}</strong>
                          </div>
                          <p>{concept.description}</p>
                          <div className="innovation-concept-scores">
                            <span>
                              <i style={{ height: `${concept.impact}%` }} />
                              <small>Impact {concept.impact}</small>
                            </span>
                            <span>
                              <i style={{ height: `${concept.feasibility}%` }} />
                              <small>Feasible {concept.feasibility}</small>
                            </span>
                            <span>
                              <i style={{ height: `${concept.risk}%` }} />
                              <small>Risk {concept.risk}</small>
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setProject((current) => ({
                                ...current,
                                selectedPrinciples: current.selectedPrinciples.includes(
                                  concept.principleName,
                                )
                                  ? current.selectedPrinciples
                                  : [...current.selectedPrinciples, concept.principleName].slice(
                                      -6,
                                    ),
                                experiment: concept.experiment,
                              }))
                            }}
                          >
                            <Target size={14} />
                            Promote to experiment
                          </button>
                        </article>
                      ))}
                    </div>
                  )}
                  <label className="innovation-principle-search">
                    <span>Search the 40 principles</span>
                    <input
                      value={principleSearch}
                      onChange={(event) => setPrincipleSearch(event.target.value)}
                      placeholder="Search name, prompt, or example"
                    />
                  </label>
                  <div className="innovation-principle-grid">
                    {filteredPrinciples.map((principle) => (
                      <button
                        type="button"
                        key={principle.number}
                        className={
                          project.selectedPrinciples.includes(principle.name) ? 'active' : ''
                        }
                        onClick={() => togglePrinciple(principle.name)}
                      >
                        <span>{String(principle.number).padStart(2, '0')}</span>
                        <strong>{principle.name}</strong>
                        <small>{principle.prompt}</small>
                        <span className="innovation-principle-visual" aria-hidden="true">
                          <i />
                          <i />
                          <i />
                        </span>
                        <em>{principle.examples[0]}</em>
                        {project.selectedPrinciples.includes(principle.name) && <Check size={14} />}
                      </button>
                    ))}
                  </div>
                </section>
              )}
              {phase === 'resources' && (
                <section>
                  <div className="innovation-section-heading">
                    <div>
                      <span>RESOURCE MAP</span>
                      <h2>Identify resources</h2>
                    </div>
                    <span className="innovation-phase-count">4 / 6</span>
                  </div>
                  {rankedIllustrations.length > 0 && (
                    <button
                      type="button"
                      className="innovation-resource-example"
                      onClick={() => {
                        setSelectedIllustration(rankedIllustrations[0])
                        setPhase('principles')
                      }}
                    >
                      <img src={rankedIllustrations[0].image} alt="" />
                      <span>
                        <small>BEST RESOURCE MATCH</small>
                        <strong>{rankedIllustrations[0].title}</strong>
                        <em>Open reference illustration</em>
                      </span>
                    </button>
                  )}
                  <div
                    className="innovation-resource-map"
                    aria-label="Resource types around a system"
                  >
                    <span className="innovation-resource-center">SYSTEM</span>
                    {['Substance', 'Space', 'Time', 'Information', 'Field', 'Waste'].map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                  <label>
                    <span>Available resources</span>
                    <textarea
                      value={project.resources.join('\n')}
                      onChange={(event) =>
                        update('resources', event.target.value.split('\n').filter(Boolean))
                      }
                      placeholder="Existing material, fields, information, time, space, waste, or data"
                    />
                  </label>
                  <div className="innovation-resource-notes">
                    {['Substance', 'Space', 'Time', 'Information', 'Field or energy', 'Waste'].map(
                      (category) => (
                        <button
                          type="button"
                          key={category}
                          className={project.resourceCategories.includes(category) ? 'active' : ''}
                          onClick={() =>
                            update(
                              'resourceCategories',
                              project.resourceCategories.includes(category)
                                ? project.resourceCategories.filter((item) => item !== category)
                                : [...project.resourceCategories, category],
                            )
                          }
                        >
                          {category === 'Substance' && <Layers3 size={14} />}
                          {category}
                        </button>
                      ),
                    )}
                  </div>
                </section>
              )}
              {phase === 'experiment' && (
                <section>
                  <div className="innovation-section-heading">
                    <div>
                      <span>TEST PLAN</span>
                      <h2>Plan an experiment</h2>
                    </div>
                    <span className="innovation-phase-count">5 / 6</span>
                  </div>
                  <div className="innovation-experiment-flow">
                    {[
                      ['1', 'Hypothesis', 'What should change?'],
                      ['2', 'Method', 'What small test proves it?'],
                      ['3', 'Measure', 'Which signal will tell the truth?'],
                      ['4', 'Compare', 'What result supports a decision?'],
                    ].map(([number, title, copy]) => (
                      <div key={number}>
                        <span>{number}</span>
                        <strong>{title}</strong>
                        <small>{copy}</small>
                      </div>
                    ))}
                  </div>
                  <label>
                    <span>Test plan</span>
                    <textarea
                      value={project.experiment}
                      onChange={(event) => update('experiment', event.target.value)}
                      placeholder="State the smallest test that can prove or reject the idea."
                    />
                  </label>
                  <div className="innovation-failure-grid">
                    <label>
                      <span>Failure mode</span>
                      <input
                        value={project.failureMode}
                        onChange={(event) => update('failureMode', event.target.value)}
                        placeholder="What could fail?"
                      />
                    </label>
                    <label>
                      <span>Likely cause</span>
                      <input
                        value={project.failureCause}
                        onChange={(event) => update('failureCause', event.target.value)}
                        placeholder="Why could it fail?"
                      />
                    </label>
                    <label>
                      <span>Detection method</span>
                      <input
                        value={project.failureDetection}
                        onChange={(event) => update('failureDetection', event.target.value)}
                        placeholder="How will we detect it?"
                      />
                    </label>
                    <label>
                      <span>Severity 1–10</span>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={project.failureSeverity}
                        onChange={(event) => {
                          const severity = Math.max(
                            1,
                            Math.min(10, Number(event.target.value) || 1),
                          )
                          const risk = severity * project.failureLikelihood
                          setProject((current) => ({
                            ...current,
                            failureSeverity: severity,
                            failureRisk: risk,
                          }))
                        }}
                      />
                    </label>
                    <label>
                      <span>Likelihood 1–10</span>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={project.failureLikelihood}
                        onChange={(event) => {
                          const likelihood = Math.max(
                            1,
                            Math.min(10, Number(event.target.value) || 1),
                          )
                          const risk = project.failureSeverity * likelihood
                          setProject((current) => ({
                            ...current,
                            failureLikelihood: likelihood,
                            failureRisk: risk,
                          }))
                        }}
                      />
                    </label>
                    <div className="innovation-risk-score">
                      <span>Risk score</span>
                      <strong>{project.failureRisk}</strong>
                    </div>
                  </div>
                  <label>
                    <span>Evidence or result</span>
                    <textarea
                      value={project.evidence}
                      onChange={(event) => update('evidence', event.target.value)}
                      placeholder="Record measurements, observations, and lessons."
                    />
                  </label>
                </section>
              )}
              {phase === 'decision' && (
                <section>
                  <div className="innovation-section-heading">
                    <div>
                      <span>EVIDENCE DECISION</span>
                      <h2>Make a decision</h2>
                    </div>
                    <span className="innovation-phase-count">6 / 6</span>
                  </div>
                  <div className="innovation-evidence-summary">
                    <div>
                      <span>Idea</span>
                      <strong>
                        {project.selectedPrinciples.join(', ') || 'No principle selected'}
                      </strong>
                    </div>
                    <div>
                      <span>Test</span>
                      <strong>{project.experiment || 'No test plan recorded'}</strong>
                    </div>
                    <div>
                      <span>Evidence</span>
                      <strong>{project.evidence || 'No evidence recorded'}</strong>
                    </div>
                  </div>
                  <div className="innovation-decision-grid">
                    {(['adopt', 'adapt', 'stop'] as const).map((decision) => (
                      <button
                        type="button"
                        key={decision}
                        className={project.decision === decision ? 'active' : ''}
                        onClick={() => update('decision', decision)}
                      >
                        <strong>
                          {decision === 'adopt' ? 'Adopt' : decision === 'adapt' ? 'Adapt' : 'Stop'}
                        </strong>
                        <small>
                          {decision === 'adopt'
                            ? 'Ready to implement'
                            : decision === 'adapt'
                              ? 'Needs another iteration'
                              : 'Evidence does not support it'}
                        </small>
                      </button>
                    ))}
                  </div>
                </section>
              )}
              <div className="innovation-phase-coach">
                <Lightbulb size={15} />
                <span>
                  {phase === 'define'
                    ? 'Use one measurable problem statement.'
                    : phase === 'contradiction'
                      ? 'Avoid solving by sacrificing the same parameter.'
                      : phase === 'principles'
                        ? 'Choose principles that create a concrete, testable idea.'
                        : phase === 'resources'
                          ? 'Use what already exists before adding new things.'
                          : phase === 'experiment'
                            ? 'Define success before the test starts.'
                            : 'Make the decision reversible or explicit.'}
                </span>
              </div>
              <div className="innovation-phase-actions">
                {innovationPhases.map((item) => item.id).indexOf(phase) > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const index = innovationPhases.findIndex((item) => item.id === phase)
                      setPhase(innovationPhases[index - 1].id)
                    }}
                  >
                    <ChevronLeft size={15} />
                    Previous
                  </button>
                )}
                {innovationPhases.map((item) => item.id).indexOf(phase) <
                  innovationPhases.length - 1 && (
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      const index = innovationPhases.findIndex((item) => item.id === phase)
                      setPhase(innovationPhases[index + 1].id)
                    }}
                  >
                    Next phase
                    <ChevronRight size={15} />
                  </button>
                )}
              </div>
            </main>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
