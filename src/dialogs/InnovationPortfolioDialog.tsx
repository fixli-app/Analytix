import { useEffect, useMemo, useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { BarChart3, Check, Plus, Trash2, X } from 'lucide-react'
import {
  defaultStageGates,
  innovationPriority,
  innovationScore,
  innovationStages,
  nextInnovationStage,
  rankInnovationIdeas,
  type InnovationIdea,
  type InnovationStage,
  type StageGate,
  type TechnologySignal,
} from '../innovation/innovationPortfolio'

interface InnovationPortfolioDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const storageKey = 'meanstat-innovation-portfolio-v1'

const defaultIdeas: InnovationIdea[] = []

export function InnovationPortfolioDialog({ open, onOpenChange }: InnovationPortfolioDialogProps) {
  const [ideas, setIdeas] = useState<InnovationIdea[]>(defaultIdeas)
  const [gates, setGates] = useState<StageGate[]>([])
  const [signals, setSignals] = useState<TechnologySignal[]>([])
  const [signalTitle, setSignalTitle] = useState('')
  const [signalSource, setSignalSource] = useState('')
  const [signalStatus, setSignalStatus] = useState<TechnologySignal['signal']>('Emerging')
  const [signalRelevance, setSignalRelevance] = useState('70')
  const [signalHorizon, setSignalHorizon] = useState<TechnologySignal['horizon']>('1–3 years')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Product')
  const [owner, setOwner] = useState('')
  const [impact, setImpact] = useState('70')
  const [feasibility, setFeasibility] = useState('70')
  const [strategicFit, setStrategicFit] = useState('70')
  const [confidence, setConfidence] = useState('60')

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as {
        ideas?: InnovationIdea[]
        gates?: StageGate[]
        signals?: TechnologySignal[]
      } | null
      if (saved?.ideas) setIdeas(saved.ideas)
      if (saved?.gates) setGates(saved.gates)
      if (saved?.signals) setSignals(saved.signals)
    } catch {
      setIdeas(defaultIdeas)
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ideas, gates, signals }))
    } catch {
      // Local storage can be unavailable in restricted contexts.
    }
  }, [ideas, gates, signals])

  const rankedIdeas = useMemo(() => rankInnovationIdeas(ideas), [ideas])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) return
    const now = new Date().toISOString()
    const idea: InnovationIdea = {
      id: `idea-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      category: category.trim() || 'General',
      impact: Number(impact),
      feasibility: Number(feasibility),
      strategicFit: Number(strategicFit),
      confidence: Number(confidence),
      owner: owner.trim(),
      stage: 'Discover',
      createdAt: now,
      updatedAt: now,
    }
    setIdeas((current) => [...current, idea])
    setTitle('')
    setDescription('')
    setOwner('')
  }

  function addSignal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!signalTitle.trim()) return
    setSignals((current) => [
      {
        id: `signal-${Date.now()}`,
        title: signalTitle.trim(),
        source: signalSource.trim(),
        signal: signalStatus,
        relevance: Number(signalRelevance),
        horizon: signalHorizon,
        note: '',
      },
      ...current,
    ])
    setSignalTitle('')
    setSignalSource('')
  }

  function advanceIdea(id: string) {
    setIdeas((current) =>
      current.map((idea) =>
        idea.id === id
          ? { ...idea, stage: nextInnovationStage(idea.stage), updatedAt: new Date().toISOString() }
          : idea,
      ),
    )
  }

  function deleteIdea(id: string) {
    setIdeas((current) => current.filter((idea) => idea.id !== id))
  }

  function ensureGates(stage: InnovationStage) {
    setGates((current) => {
      const existing = current.filter((gate) => gate.stage === stage)
      return existing.length ? current : [...current, ...defaultStageGates(stage)]
    })
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content innovation-portfolio-dialog">
          <div className="innovation-portfolio-header">
            <div>
              <span>IDEA PORTFOLIO</span>
              <Dialog.Title>Capture, rank and move ideas forward</Dialog.Title>
              <Dialog.Description>
                A local portfolio with scorecards and stage-gate review. No account or external
                service is required.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button className="icon-button" type="button" aria-label="Close innovation portfolio">
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>

          <div className="innovation-portfolio-layout">
            <aside className="innovation-portfolio-submit">
              <div className="innovation-portfolio-section-heading">
                <span>NEW IDEA</span>
                <strong>Submit an initiative</strong>
              </div>
              <form onSubmit={submit}>
                <label>
                  <span>Title</span>
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="A concise idea title"
                  />
                </label>
                <label>
                  <span>Description</span>
                  <textarea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Problem, opportunity or proposed change"
                  />
                </label>
                <div className="innovation-portfolio-form-row">
                  <label>
                    <span>Category</span>
                    <select value={category} onChange={(event) => setCategory(event.target.value)}>
                      <option>Product</option>
                      <option>Process</option>
                      <option>Service</option>
                      <option>Technology</option>
                      <option>Business model</option>
                    </select>
                  </label>
                  <label>
                    <span>Owner</span>
                    <input
                      value={owner}
                      onChange={(event) => setOwner(event.target.value)}
                      placeholder="Optional"
                    />
                  </label>
                </div>
                <div className="innovation-portfolio-score-grid">
                  {(
                    [
                      { label: 'Impact', value: impact, setValue: setImpact },
                      { label: 'Feasibility', value: feasibility, setValue: setFeasibility },
                      { label: 'Strategic fit', value: strategicFit, setValue: setStrategicFit },
                      { label: 'Confidence', value: confidence, setValue: setConfidence },
                    ] as const
                  ).map((slider) => (
                    <label key={slider.label}>
                      <span>
                        {slider.label} · {slider.value}
                      </span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={Number(slider.value)}
                        onChange={(event) => slider.setValue(event.target.value)}
                      />
                    </label>
                  ))}
                </div>
                <button
                  className="innovation-portfolio-submit-button"
                  type="submit"
                  disabled={!title.trim()}
                >
                  <Plus size={15} /> Add to portfolio
                </button>
              </form>
            </aside>

            <main className="innovation-portfolio-main">
              <div className="innovation-portfolio-section-heading innovation-portfolio-section-heading-row">
                <div>
                  <span>RANKED PORTFOLIO</span>
                  <strong>{rankedIdeas.length} ideas</strong>
                </div>
                <span className="innovation-portfolio-local">
                  <Check size={13} /> Saved locally
                </span>
              </div>

              <section className="innovation-scout-board">
                <div className="innovation-portfolio-section-heading">
                  <span>TECHNOLOGY SCOUT</span>
                  <strong>{signals.length} signals</strong>
                </div>
                <form onSubmit={addSignal}>
                  <label>
                    <span>Signal or technology</span>
                    <input
                      value={signalTitle}
                      onChange={(event) => setSignalTitle(event.target.value)}
                      placeholder="For example: recyclable battery chemistry"
                    />
                  </label>
                  <label>
                    <span>Source</span>
                    <input
                      value={signalSource}
                      onChange={(event) => setSignalSource(event.target.value)}
                      placeholder="Customer, report or event"
                    />
                  </label>
                  <label>
                    <span>Status</span>
                    <select
                      value={signalStatus}
                      onChange={(event) =>
                        setSignalStatus(event.target.value as TechnologySignal['signal'])
                      }
                    >
                      <option>Emerging</option>
                      <option>Growing</option>
                      <option>Established</option>
                      <option>Declining</option>
                    </select>
                  </label>
                  <label>
                    <span>Horizon</span>
                    <select
                      value={signalHorizon}
                      onChange={(event) =>
                        setSignalHorizon(event.target.value as TechnologySignal['horizon'])
                      }
                    >
                      <option>0–1 year</option>
                      <option>1–3 years</option>
                      <option>3–5 years</option>
                      <option>5+ years</option>
                    </select>
                  </label>
                  <label>
                    <span>Relevance · {signalRelevance}</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={signalRelevance}
                      onChange={(event) => setSignalRelevance(event.target.value)}
                    />
                  </label>
                  <button type="submit" disabled={!signalTitle.trim()}>
                    <Plus size={14} /> Add signal
                  </button>
                </form>
                {signals.length > 0 && (
                  <div className="innovation-signal-list">
                    {[...signals]
                      .sort((left, right) => right.relevance - left.relevance)
                      .map((signal) => (
                        <article key={signal.id}>
                          <div>
                            <span>{signal.signal}</span>
                            <strong>{signal.title}</strong>
                          </div>
                          <small>{signal.horizon}</small>
                          <b>{signal.relevance}</b>
                          {signal.source && <em>{signal.source}</em>}
                        </article>
                      ))}
                  </div>
                )}
              </section>

              <div className="innovation-portfolio-stages" aria-label="Innovation stages">
                {innovationStages.map((stage) => (
                  <button type="button" key={stage} onClick={() => ensureGates(stage)}>
                    {stage}
                  </button>
                ))}
              </div>

              {rankedIdeas.length === 0 ? (
                <div className="innovation-portfolio-empty">
                  <BarChart3 size={24} />
                  <strong>Start your portfolio</strong>
                  <small>
                    Add an idea and score impact, feasibility, strategic fit and confidence.
                  </small>
                </div>
              ) : (
                <div className="innovation-portfolio-list">
                  {rankedIdeas.map((idea) => {
                    const score = innovationScore(idea)
                    return (
                      <article key={idea.id}>
                        <div className="innovation-portfolio-idea-head">
                          <div>
                            <span>{idea.category}</span>
                            <strong>{idea.title}</strong>
                          </div>
                          <div className="innovation-portfolio-score">
                            <strong>{score}</strong>
                            <small>{innovationPriority(idea)}</small>
                          </div>
                        </div>
                        {idea.description && <p>{idea.description}</p>}
                        <div className="innovation-portfolio-idea-meta">
                          <span>{idea.stage}</span>
                          {idea.owner && <span>Owner: {idea.owner}</span>}
                        </div>
                        <div className="innovation-portfolio-actions">
                          {idea.stage !== 'Scale' && (
                            <button
                              type="button"
                              onClick={() => {
                                advanceIdea(idea.id)
                                ensureGates(nextInnovationStage(idea.stage))
                              }}
                            >
                              Advance
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Delete ${idea.title}`}
                            onClick={() => deleteIdea(idea.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}

              {gates.length > 0 && (
                <section className="innovation-portfolio-gates">
                  <div className="innovation-portfolio-section-heading">
                    <span>STAGE GATES</span>
                    <strong>Ready for review</strong>
                  </div>
                  <div>
                    {gates.map((gate) => (
                      <label key={gate.id}>
                        <input
                          type="checkbox"
                          checked={gate.complete}
                          onChange={() =>
                            setGates((current) =>
                              current.map((item) =>
                                item.id === gate.id ? { ...item, complete: !item.complete } : item,
                              ),
                            )
                          }
                        />
                        <span>{gate.stage}</span>
                        <strong>{gate.name}</strong>
                      </label>
                    ))}
                  </div>
                </section>
              )}
            </main>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
