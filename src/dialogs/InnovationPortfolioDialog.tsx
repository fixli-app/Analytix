import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  clearStorageFailure,
  isStorageProtected,
  protectStorageKey,
  reportStorageFailure,
} from '../utils/localStorageStatus'
import {
  portfolioStorageKey as storageKey,
  queuePortfolioWrite,
  updatePortfolioStorage,
} from '../innovation/portfolioStorage'
import { AlertTriangle, BarChart3, Check, Download, Plus, Search, Trash2, X } from 'lucide-react'
import {
  decryptLocalBackup,
  encryptLocalBackup,
  type EncryptedLocalBackup,
} from '../innovation/localBackup'
import {
  calculatePortfolioSummary,
  defaultStageGates,
  findDuplicateIdeas,
  findRoadmapConflicts,
  innovationPriority,
  innovationScore,
  innovationStages,
  nextInnovationStage,
  rankInnovationIdeas,
  recommendPipelineRoute,
  calculateInnovationScenario,
  calculateNetPresentValue,
  calculateReturnOnInvestment,
  calculatePaybackPeriod,
  getInnovationActivityFeed,
  defaultInnovationWorkflowTemplates,
  calculateGoalProgress,
  calculateResourceUtilization,
  clusterSubmissions,
  createPortfolioSnapshot,
  getIdeaLeaderboard,
  calculateStageAging,
  getOvercapacityResources,
  getOverdueMilestones,
  calculateCriticalPath,
  type InnovationCampaign,
  type InnovationComment,
  type InnovationActivity,
  type InnovationSubmission,
  type InnovationDependency,
  type StrategicGoal,
  type PortfolioMilestone,
  type LocalResource,
  type DecisionSession,
  type PortfolioMetricSnapshot,
  type LocalParticipant,
  type WhiteboardCapture,
  type InnovationIdea,
  type InnovationStage,
  type StageGate,
  type TechnologySignal,
} from '../innovation/innovationPortfolio'

interface InnovationPortfolioDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const defaultIdeas: InnovationIdea[] = []

export function InnovationPortfolioDialog({ open, onOpenChange }: InnovationPortfolioDialogProps) {
  const [ideas, setIdeas] = useState<InnovationIdea[]>(defaultIdeas)
  const [portfolioReady, setPortfolioReady] = useState(false)
  const [portfolioStorageError, setPortfolioStorageError] = useState('')
  const [portfolioConflict, setPortfolioConflict] = useState(false)
  const storedPortfolio = useRef<string | null>(null)
  const initialPortfolioSave = useRef(true)
  const [gates, setGates] = useState<StageGate[]>([])
  const [signals, setSignals] = useState<TechnologySignal[]>([])
  const [campaigns, setCampaigns] = useState<InnovationCampaign[]>([])
  const [submissions, setSubmissions] = useState<InnovationSubmission[]>([])
  const [comments, setComments] = useState<InnovationComment[]>([])
  const [activities, setActivities] = useState<InnovationActivity[]>([])
  const [dependencies, setDependencies] = useState<InnovationDependency[]>([])
  const [goals, setGoals] = useState<StrategicGoal[]>([])
  const [milestones, setMilestones] = useState<PortfolioMilestone[]>([])
  const [resources, setResources] = useState<LocalResource[]>([])
  const [decisionSessions, setDecisionSessions] = useState<DecisionSession[]>([])
  const [metricSnapshots, setMetricSnapshots] = useState<PortfolioMetricSnapshot[]>([])
  const [participants, setParticipants] = useState<LocalParticipant[]>([])
  const [whiteboardCaptures, setWhiteboardCaptures] = useState<WhiteboardCapture[]>([])
  const [submissionTitle, setSubmissionTitle] = useState('')
  const [submissionDescription, setSubmissionDescription] = useState('')
  const [submissionSubmitter, setSubmissionSubmitter] = useState('')
  const [submissionCampaignId, setSubmissionCampaignId] = useState('')
  const [commentIdeaId, setCommentIdeaId] = useState('')
  const [commentAuthor, setCommentAuthor] = useState('')
  const [commentText, setCommentText] = useState('')
  const [selectedFinancialIdeaId, setSelectedFinancialIdeaId] = useState('')
  const [financialRate, setFinancialRate] = useState('10')
  const [financialFlows, setFinancialFlows] = useState('50000,50000,50000')
  const [dependencyFrom, setDependencyFrom] = useState('')
  const [dependencyTo, setDependencyTo] = useState('')
  const [dependencyKind, setDependencyKind] = useState<InnovationDependency['kind']>('depends-on')
  const [goalTitle, setGoalTitle] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [goalCurrent, setGoalCurrent] = useState('')
  const [milestoneTitle, setMilestoneTitle] = useState('')
  const [milestoneDate, setMilestoneDate] = useState('')
  const [resourceName, setResourceName] = useState('')
  const [resourceCapacity, setResourceCapacity] = useState('')
  const [resourceAllocated, setResourceAllocated] = useState('')
  const [sessionTitle, setSessionTitle] = useState('')
  const [sessionDate, setSessionDate] = useState('')
  const [sessionDecision, setSessionDecision] = useState<DecisionSession['decision']>('Continue')
  const [sessionRationale, setSessionRationale] = useState('')
  const [participantName, setParticipantName] = useState('')
  const [participantRole, setParticipantRole] = useState<LocalParticipant['role']>('Contributor')
  const [captureTitle, setCaptureTitle] = useState('')
  const [captureDescription, setCaptureDescription] = useState('')
  const [encryptedBackupPassword, setEncryptedBackupPassword] = useState('')
  const [campaignTitle, setCampaignTitle] = useState('')
  const [campaignChallenge, setCampaignChallenge] = useState('')
  const [campaignGoal, setCampaignGoal] = useState('')
  const [campaignAudience, setCampaignAudience] =
    useState<InnovationCampaign['audience']>('Internal')
  const [campaignClosesAt, setCampaignClosesAt] = useState('')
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
  const [team, setTeam] = useState('')
  const [campaign, setCampaign] = useState('')
  const [budget, setBudget] = useState('')
  const [expectedValue, setExpectedValue] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [risk, setRisk] = useState('35')
  const [portfolioQuery, setPortfolioQuery] = useState('')
  const [priorityFilter, setPriorityFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All')
  const [portfolioView, setPortfolioView] = useState<
    | 'overview'
    | 'portfolio'
    | 'campaigns'
    | 'submissions'
    | 'comments'
    | 'activity'
    | 'radar'
    | 'roadmap'
    | 'workflows'
    | 'gates'
    | 'financial'
    | 'strategy'
    | 'collaboration'
    | 'whiteboard'
    | 'engagement'
    | 'reports'
  >('portfolio')

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      storedPortfolio.current = raw
      const saved = (raw === null ? null : JSON.parse(raw)) as {
        ideas?: InnovationIdea[]
        gates?: StageGate[]
        signals?: TechnologySignal[]
        campaigns?: InnovationCampaign[]
        submissions?: InnovationSubmission[]
        comments?: InnovationComment[]
        activities?: InnovationActivity[]
        dependencies?: InnovationDependency[]
        goals?: StrategicGoal[]
        milestones?: PortfolioMilestone[]
        resources?: LocalResource[]
        decisionSessions?: DecisionSession[]
        metricSnapshots?: PortfolioMetricSnapshot[]
        participants?: LocalParticipant[]
        whiteboardCaptures?: WhiteboardCapture[]
      } | null
      if (raw !== null && (!saved || typeof saved !== 'object' || Array.isArray(saved))) {
        throw new Error('Invalid portfolio data')
      }
      if (
        saved &&
        Object.values(saved).some((item) => item !== undefined && !Array.isArray(item))
      ) {
        throw new Error('Invalid portfolio data')
      }
      if (saved?.ideas) setIdeas(saved.ideas)
      if (saved?.gates) setGates(saved.gates)
      if (saved?.signals) setSignals(saved.signals)
      if (saved?.campaigns) setCampaigns(saved.campaigns)
      if (saved?.submissions) setSubmissions(saved.submissions)
      if (saved?.comments) setComments(saved.comments)
      if (saved?.activities) setActivities(saved.activities)
      if (saved?.dependencies) setDependencies(saved.dependencies)
      if (saved?.goals) setGoals(saved.goals)
      if (saved?.milestones) setMilestones(saved.milestones)
      if (saved?.resources) setResources(saved.resources)
      if (saved?.decisionSessions) setDecisionSessions(saved.decisionSessions)
      if (saved?.metricSnapshots) setMetricSnapshots(saved.metricSnapshots)
      if (saved?.participants) setParticipants(saved.participants)
      if (saved?.whiteboardCaptures) setWhiteboardCaptures(saved.whiteboardCaptures)
      setPortfolioReady(true)
    } catch {
      setPortfolioStorageError(
        'Could not read the local portfolio. Existing data was not overwritten.',
      )
      protectStorageKey(
        storageKey,
        'Could not read the local portfolio. Existing data was not overwritten.',
      )
    }
  }, [])

  useEffect(() => {
    function protectChangedPortfolio() {
      const message =
        'The local portfolio changed or could not be saved. Export this tab’s portfolio before reloading; it has not overwritten the saved version.'
      setPortfolioConflict(true)
      setPortfolioStorageError(message)
      reportStorageFailure(storageKey, message)
      protectStorageKey(storageKey, message)
    }

    function receiveStickyIdea(event: Event) {
      if (!(event instanceof CustomEvent)) return
      const {
        previous,
        next,
        result: idea,
      } = event.detail as {
        previous: string | null
        next: string
        result: InnovationIdea
      }
      if (storedPortfolio.current !== previous || isStorageProtected(storageKey)) {
        protectChangedPortfolio()
        return
      }
      storedPortfolio.current = next
      setIdeas((current) =>
        current.some((existing) => existing.id === idea.id) ? current : [...current, idea],
      )
    }
    window.addEventListener('meanstat-portfolio-idea-added', receiveStickyIdea)
    function receiveStudioSnapshot(event: Event) {
      if (!(event instanceof CustomEvent)) return
      const { previous, next, result } = event.detail as {
        previous: string | null
        next: string
        result: {
          ideaId: string
          snapshot: NonNullable<InnovationIdea['studioSnapshot']>
        }
      }
      if (storedPortfolio.current !== previous || isStorageProtected(storageKey)) {
        protectChangedPortfolio()
        return
      }
      storedPortfolio.current = next
      setIdeas((current) =>
        current.map((idea) =>
          idea.id === result.ideaId ? { ...idea, studioSnapshot: result.snapshot } : idea,
        ),
      )
    }
    window.addEventListener('meanstat-portfolio-studio-snapshot', receiveStudioSnapshot)
    function receiveStorageChange(event: StorageEvent) {
      if (event.storageArea !== localStorage || (event.key !== storageKey && event.key !== null))
        return
      try {
        if (localStorage.getItem(storageKey) !== storedPortfolio.current) protectChangedPortfolio()
      } catch {
        protectChangedPortfolio()
      }
    }
    window.addEventListener('storage', receiveStorageChange)
    return () => {
      window.removeEventListener('meanstat-portfolio-idea-added', receiveStickyIdea)
      window.removeEventListener('meanstat-portfolio-studio-snapshot', receiveStudioSnapshot)
      window.removeEventListener('storage', receiveStorageChange)
    }
  }, [])

  useEffect(() => {
    if (!portfolioReady) return
    if (initialPortfolioSave.current) {
      initialPortfolioSave.current = false
      return
    }
    const next = JSON.stringify({
      ideas,
      gates,
      signals,
      campaigns,
      submissions,
      comments,
      activities,
      dependencies,
      goals,
      milestones,
      resources,
      decisionSessions,
      metricSnapshots,
      participants,
      whiteboardCaptures,
    })
    queuePortfolioWrite(
      async () => {
        if (isStorageProtected(storageKey)) return
        const written = await updatePortfolioStorage((previous) => {
          if (previous !== storedPortfolio.current) throw new Error('Portfolio changed.')
          return { next, result: undefined }
        })
        storedPortfolio.current = written.next
        setPortfolioStorageError('')
        clearStorageFailure(storageKey)
      },
      () => {
        const message =
          !navigator.locks || typeof navigator.locks.request !== 'function'
            ? 'This browser cannot safely coordinate portfolio writes. Export this tab’s portfolio before reloading; it has not overwritten the saved version.'
            : 'The local portfolio changed or could not be saved. Export this tab’s portfolio before reloading; it has not overwritten the saved version.'
        setPortfolioConflict(true)
        setPortfolioStorageError(message)
        reportStorageFailure(storageKey, message)
        protectStorageKey(storageKey, message)
      },
    )
  }, [
    ideas,
    gates,
    signals,
    campaigns,
    submissions,
    comments,
    activities,
    dependencies,
    goals,
    milestones,
    resources,
    decisionSessions,
    metricSnapshots,
    participants,
    whiteboardCaptures,
    portfolioReady,
  ])

  const rankedIdeas = useMemo(() => rankInnovationIdeas(ideas), [ideas])
  const portfolioSummary = useMemo(() => calculatePortfolioSummary(ideas), [ideas])
  const duplicatePairs = useMemo(() => findDuplicateIdeas(ideas), [ideas])
  const roadmapConflicts = useMemo(() => findRoadmapConflicts(ideas), [ideas])
  const submissionClusters = useMemo(() => clusterSubmissions(submissions), [submissions])
  const leaderboard = useMemo(() => getIdeaLeaderboard(ideas), [ideas])
  const stageAging = useMemo(() => calculateStageAging(ideas), [ideas])
  const overcapacityResources = useMemo(() => getOvercapacityResources(resources), [resources])
  const overdueMilestones = useMemo(() => getOverdueMilestones(milestones), [milestones])
  const scheduleCriticalPath = useMemo(() => {
    const tasks = rankedIdeas.map((idea) => ({
      id: idea.id,
      title: idea.title,
      durationDays: Math.max(1, Math.round((idea.risk ?? 35) / 10)),
      dependencyIds: dependencies
        .filter((dependency) => dependency.toIdeaId === idea.id)
        .map((dependency) => dependency.fromIdeaId),
      owner: idea.owner,
    }))
    return calculateCriticalPath(tasks)
  }, [dependencies, rankedIdeas])
  const innovationScenarios = useMemo(
    () =>
      (['Balanced', 'Fund top priorities', 'Constrain spend'] as const).map((name) =>
        calculateInnovationScenario(ideas, name),
      ),
    [ideas],
  )
  const selectedFinancialIdea =
    rankedIdeas.find((idea) => idea.id === selectedFinancialIdeaId) ?? rankedIdeas[0]
  const selectedFinancialCase = useMemo(
    () =>
      selectedFinancialIdea
        ? {
            ideaId: selectedFinancialIdea.id,
            initialInvestment: selectedFinancialIdea.budget ?? 0,
            annualCashFlows: financialFlows
              .split(',')
              .map((value) => Number(value.trim()))
              .filter((value) => Number.isFinite(value)),
            discountRate: Number(financialRate) || 0,
          }
        : null,
    [selectedFinancialIdea, financialFlows, financialRate],
  )
  const filteredIdeas = useMemo(() => {
    const query = portfolioQuery.trim().toLowerCase()
    return rankedIdeas.filter((idea) => {
      const matchesQuery =
        !query ||
        `${idea.title} ${idea.description} ${idea.owner} ${idea.team ?? ''} ${idea.campaign ?? ''}`
          .toLowerCase()
          .includes(query)
      const matchesPriority =
        priorityFilter === 'All' || innovationPriority(idea) === priorityFilter
      return matchesQuery && matchesPriority
    })
  }, [priorityFilter, portfolioQuery, rankedIdeas])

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
      team: team.trim(),
      campaign: campaign.trim(),
      budget: Number(budget) || 0,
      expectedValue: Number(expectedValue) || 0,
      dueDate: dueDate || undefined,
      risk: Number(risk) || 35,
      votes: 0,
      comments: 0,
      stage: 'Discover',
      createdAt: now,
      updatedAt: now,
    }
    idea.pipelineRoute = recommendPipelineRoute(idea)
    setIdeas((current) => [...current, idea])
    setTitle('')
    setDescription('')
    setOwner('')
    setTeam('')
    setCampaign('')
    setBudget('')
    setExpectedValue('')
    setDueDate('')
    setRisk('35')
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
    const idea = ideas.find((item) => item.id === id)
    setIdeas((current) =>
      current.map((idea) =>
        idea.id === id
          ? { ...idea, stage: nextInnovationStage(idea.stage), updatedAt: new Date().toISOString() }
          : idea,
      ),
    )
    if (idea) {
      recordActivity(
        'idea',
        id,
        'Stage advanced',
        `${idea.title}: ${idea.stage} -> ${nextInnovationStage(idea.stage)}`,
      )
    }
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

  function toggleGate(id: string) {
    setGates((current) =>
      current.map((gate) => (gate.id === id ? { ...gate, complete: !gate.complete } : gate)),
    )
  }

  function addDependency() {
    if (!dependencyFrom || !dependencyTo || dependencyFrom === dependencyTo) return
    setDependencies((current) => [
      ...current,
      {
        id: `dependency-${Date.now()}`,
        fromIdeaId: dependencyFrom,
        toIdeaId: dependencyTo,
        kind: dependencyKind,
        note: '',
      },
    ])
    recordActivity(
      'workflow',
      dependencyFrom,
      'Dependency added',
      `${rankedIdeas.find((idea) => idea.id === dependencyFrom)?.title ?? dependencyFrom} ${dependencyKind} ${rankedIdeas.find((idea) => idea.id === dependencyTo)?.title ?? dependencyTo}`,
    )
  }

  function submitCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!campaignTitle.trim() || !campaignChallenge.trim()) return
    const id = `campaign-${Date.now()}`
    setCampaigns((current) => [
      {
        id,
        title: campaignTitle.trim(),
        challenge: campaignChallenge.trim(),
        goal: campaignGoal.trim(),
        audience: campaignAudience,
        closesAt: campaignClosesAt,
        active: true,
        participantCount: 0,
      },
      ...current,
    ])
    setCampaignTitle('')
    setCampaignChallenge('')
    setCampaignGoal('')
    setCampaignClosesAt('')
    recordActivity('campaign', id, 'Campaign launched', campaignTitle.trim())
  }

  function toggleCampaign(id: string) {
    setCampaigns((current) =>
      current.map((campaign) =>
        campaign.id === id ? { ...campaign, active: !campaign.active } : campaign,
      ),
    )
  }

  function voteForIdea(id: string) {
    const idea = ideas.find((item) => item.id === id)
    setIdeas((current) =>
      current.map((idea) =>
        idea.id === id
          ? { ...idea, votes: (idea.votes ?? 0) + 1, updatedAt: new Date().toISOString() }
          : idea,
      ),
    )
    if (idea) recordActivity('idea', id, 'Vote recorded', idea.title)
  }

  function recordActivity(
    entityType: InnovationActivity['entityType'],
    entityId: string,
    action: string,
    detail: string,
  ) {
    setActivities((current) => [
      {
        id: `activity-${Date.now()}-${current.length}`,
        entityType,
        entityId,
        action,
        detail,
        createdAt: new Date().toISOString(),
      },
      ...current,
    ])
  }

  function submitCampaignSubmission(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!submissionTitle.trim() || !submissionCampaignId) return
    const submission: InnovationSubmission = {
      id: `submission-${Date.now()}`,
      campaignId: submissionCampaignId,
      title: submissionTitle.trim(),
      description: submissionDescription.trim(),
      submitter: submissionSubmitter.trim() || 'Anonymous',
      source:
        campaigns.find((campaign) => campaign.id === submissionCampaignId)?.audience ?? 'Open',
      createdAt: new Date().toISOString(),
      reviewed: false,
    }
    setSubmissions((current) => [submission, ...current])
    recordActivity('campaign', submissionCampaignId, 'Submission received', submission.title)
    setSubmissionTitle('')
    setSubmissionDescription('')
    setSubmissionSubmitter('')
  }

  function convertSubmission(submission: InnovationSubmission) {
    if (ideas.some((idea) => idea.title === submission.title)) return
    const now = new Date().toISOString()
    const campaign = campaigns.find((item) => item.id === submission.campaignId)
    setIdeas((current) => [
      ...current,
      {
        id: `idea-${Date.now()}`,
        title: submission.title,
        description: submission.description,
        category: 'Campaign',
        impact: 70,
        feasibility: 70,
        strategicFit: 70,
        confidence: 50,
        owner: submission.submitter,
        team: '',
        campaign: campaign?.title ?? '',
        budget: 0,
        expectedValue: 0,
        dueDate: undefined,
        risk: 35,
        votes: 0,
        comments: 0,
        stage: 'Discover',
        createdAt: now,
        updatedAt: now,
      },
    ])
    setSubmissions((current) =>
      current.map((item) => (item.id === submission.id ? { ...item, reviewed: true } : item)),
    )
    recordActivity('campaign', submission.campaignId, 'Submission converted', submission.title)
  }

  function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!commentIdeaId || !commentText.trim()) return
    const now = new Date().toISOString()
    setComments((current) => [
      ...current,
      {
        id: `comment-${Date.now()}`,
        ideaId: commentIdeaId,
        author: commentAuthor.trim() || 'Local contributor',
        text: commentText.trim(),
        createdAt: now,
      },
    ])
    setIdeas((current) =>
      current.map((idea) =>
        idea.id === commentIdeaId
          ? { ...idea, comments: (idea.comments ?? 0) + 1, updatedAt: now }
          : idea,
      ),
    )
    recordActivity('idea', commentIdeaId, 'Comment added', commentText.trim())
    setCommentText('')
  }

  function submitParticipant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!participantName.trim()) return
    setParticipants((current) => [
      ...current,
      {
        id: `participant-${Date.now()}`,
        name: participantName.trim(),
        role: participantRole,
        team: 'Portfolio',
        active: true,
      },
    ])
    setParticipantName('')
  }

  function submitWhiteboardCapture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!captureTitle.trim()) return
    setWhiteboardCaptures((current) => [
      ...current,
      {
        id: `capture-${Date.now()}`,
        title: captureTitle.trim(),
        description: captureDescription.trim(),
        source: 'Local whiteboard',
        createdAt: new Date().toISOString(),
        promoted: false,
      },
    ])
    setCaptureTitle('')
    setCaptureDescription('')
  }

  function promoteWhiteboardCapture(capture: WhiteboardCapture) {
    if (ideas.some((idea) => idea.title === capture.title)) return
    const now = new Date().toISOString()
    setIdeas((current) => [
      ...current,
      {
        id: `idea-${Date.now()}`,
        title: capture.title,
        description: capture.description,
        category: 'Whiteboard',
        impact: 70,
        feasibility: 70,
        strategicFit: 70,
        confidence: 50,
        owner: '',
        team: '',
        campaign: '',
        budget: 0,
        expectedValue: 0,
        risk: 35,
        votes: 0,
        comments: 0,
        stage: 'Discover',
        createdAt: now,
        updatedAt: now,
      },
    ])
    setWhiteboardCaptures((current) =>
      current.map((item) => (item.id === capture.id ? { ...item, promoted: true } : item)),
    )
    recordActivity('idea', capture.id, 'Whiteboard capture promoted', capture.title)
  }

  function submitGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!goalTitle.trim() || !goalTarget.trim()) return
    setGoals((current) => [
      ...current,
      {
        id: `goal-${Date.now()}`,
        title: goalTitle.trim(),
        description: '',
        horizon: '1–3 years',
        target: Number(goalTarget) || 0,
        unit: '%',
        current: Number(goalCurrent) || 0,
        owner: 'Portfolio team',
        ideaIds: [],
      },
    ])
    setGoalTitle('')
    setGoalTarget('')
    setGoalCurrent('')
  }

  function submitMilestone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!milestoneTitle.trim() || !milestoneDate) return
    setMilestones((current) => [
      ...current,
      {
        id: `milestone-${Date.now()}`,
        title: milestoneTitle.trim(),
        date: milestoneDate,
        owner: 'Portfolio team',
        complete: false,
      },
    ])
    setMilestoneTitle('')
    setMilestoneDate('')
  }

  function submitResource(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!resourceName.trim()) return
    setResources((current) => [
      ...current,
      {
        id: `resource-${Date.now()}`,
        name: resourceName.trim(),
        team: 'Portfolio',
        capacity: Number(resourceCapacity) || 0,
        allocated: Number(resourceAllocated) || 0,
        period: 'Current',
      },
    ])
    setResourceName('')
    setResourceCapacity('')
    setResourceAllocated('')
  }

  function captureSnapshot() {
    setMetricSnapshots((current) => [
      ...current.filter((snapshot) => snapshot.date !== new Date().toISOString().slice(0, 10)),
      createPortfolioSnapshot(ideas, campaigns),
    ])
  }

  function submitDecisionSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!sessionTitle.trim() || !sessionDate) return
    setDecisionSessions((current) => [
      ...current,
      {
        id: `session-${Date.now()}`,
        title: sessionTitle.trim(),
        date: sessionDate,
        decision: sessionDecision,
        rationale: sessionRationale.trim(),
        ideaIds: rankedIdeas.slice(0, 5).map((idea) => idea.id),
        participants: [],
      },
    ])
    setSessionTitle('')
    setSessionDate('')
    setSessionRationale('')
  }

  function importPortfolioBackup(file: File) {
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as
          | {
              ideas?: InnovationIdea[]
              gates?: StageGate[]
              signals?: TechnologySignal[]
              campaigns?: InnovationCampaign[]
              submissions?: InnovationSubmission[]
              comments?: InnovationComment[]
              activities?: InnovationActivity[]
              dependencies?: InnovationDependency[]
              goals?: StrategicGoal[]
              milestones?: PortfolioMilestone[]
              resources?: LocalResource[]
              decisionSessions?: DecisionSession[]
              metricSnapshots?: PortfolioMetricSnapshot[]
              participants?: LocalParticipant[]
              whiteboardCaptures?: WhiteboardCapture[]
            }
          | EncryptedLocalBackup
        let saved: {
          ideas?: InnovationIdea[]
          gates?: StageGate[]
          signals?: TechnologySignal[]
          campaigns?: InnovationCampaign[]
          submissions?: InnovationSubmission[]
          comments?: InnovationComment[]
          activities?: InnovationActivity[]
          dependencies?: InnovationDependency[]
          goals?: StrategicGoal[]
          milestones?: PortfolioMilestone[]
          resources?: LocalResource[]
          decisionSessions?: DecisionSession[]
          metricSnapshots?: PortfolioMetricSnapshot[]
          participants?: LocalParticipant[]
          whiteboardCaptures?: WhiteboardCapture[]
        }
        if ('cipher' in parsed) {
          if (!encryptedBackupPassword) return
          saved = (await decryptLocalBackup(parsed, encryptedBackupPassword)) as typeof saved
        } else {
          saved = parsed
        }
        if (saved.ideas) setIdeas(saved.ideas)
        if (saved.gates) setGates(saved.gates)
        if (saved.signals) setSignals(saved.signals)
        if (saved.campaigns) setCampaigns(saved.campaigns)
        if (saved.submissions) setSubmissions(saved.submissions)
        if (saved.comments) setComments(saved.comments)
        if (saved.activities) setActivities(saved.activities)
        if (saved.dependencies) setDependencies(saved.dependencies)
        if (saved.goals) setGoals(saved.goals)
        if (saved.milestones) setMilestones(saved.milestones)
        if (saved.resources) setResources(saved.resources)
        if (saved.decisionSessions) setDecisionSessions(saved.decisionSessions)
        if (saved.metricSnapshots) setMetricSnapshots(saved.metricSnapshots)
        if (saved.participants) setParticipants(saved.participants)
        if (saved.whiteboardCaptures) setWhiteboardCaptures(saved.whiteboardCaptures)
      } catch {
        // Invalid backup files are ignored; the current local portfolio remains unchanged.
      }
    }
    reader.readAsText(file)
  }

  function buildPortfolioBackup() {
    return {
      ideas,
      signals,
      gates,
      campaigns,
      submissions,
      comments,
      activities,
      dependencies,
      goals,
      milestones,
      resources,
      decisionSessions,
      metricSnapshots,
      participants,
      whiteboardCaptures,
      exportedAt: new Date().toISOString(),
    }
  }

  async function exportEncryptedPortfolio() {
    if (!encryptedBackupPassword) return
    const encrypted = await encryptLocalBackup(buildPortfolioBackup(), encryptedBackupPassword)
    const blob = new Blob([JSON.stringify(encrypted, null, 2)], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'meanstat-innovation-portfolio.encrypted.json'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  function exportPortfolio(format: 'json' | 'csv') {
    const content =
      format === 'json'
        ? JSON.stringify(buildPortfolioBackup(), null, 2)
        : [
            [
              'Title',
              'Description',
              'Category',
              'Owner',
              'Team',
              'Campaign',
              'Stage',
              'Score',
              'Priority',
              'Budget',
              'Expected value',
              'Due date',
              'Risk',
              'Votes',
              'Pipeline route',
            ],
            ...rankedIdeas.map((idea) => [
              idea.title,
              idea.description,
              idea.category,
              idea.owner,
              idea.team ?? '',
              idea.campaign ?? '',
              idea.stage,
              String(innovationScore(idea)),
              innovationPriority(idea),
              String(idea.budget ?? 0),
              String(idea.expectedValue ?? 0),
              idea.dueDate ?? '',
              String(idea.risk ?? 35),
              String(idea.votes ?? 0),
              recommendPipelineRoute(idea),
            ]),
          ]
            .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
            .join('\n')
    const blob = new Blob([content], {
      type: format === 'json' ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `meanstat-innovation-portfolio.${format}`
    anchor.click()
    URL.revokeObjectURL(url)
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

          {portfolioStorageError && <p role="alert">{portfolioStorageError}</p>}
          {portfolioConflict && (
            <button type="button" onClick={() => exportPortfolio('json')}>
              Export this tab’s portfolio (.json)
            </button>
          )}
          <nav className="innovation-portfolio-view-tabs" aria-label="Innovation portfolio views">
            {(
              [
                ['overview', 'Overview'],
                ['portfolio', 'Portfolio'],
                ['campaigns', 'Campaigns'],
                ['submissions', 'Submissions'],
                ['comments', 'Discussion'],
                ['activity', 'Activity'],
                ['radar', 'Trend radar'],
                ['roadmap', 'Roadmap'],
                ['workflows', 'Workflows'],
                ['gates', 'Stage gates'],
                ['financial', 'Financial'],
                ['strategy', 'Strategy'],
                ['collaboration', 'Team'],
                ['engagement', 'Leaderboard'],
                ['whiteboard', 'Whiteboard intake'],
                ['reports', 'Reports'],
              ] as const
            ).map(([view, label]) => (
              <button
                type="button"
                key={view}
                className={portfolioView === view ? 'active' : ''}
                aria-pressed={portfolioView === view}
                onClick={() => setPortfolioView(view)}
              >
                {label}
              </button>
            ))}
          </nav>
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
                <div className="innovation-portfolio-form-row">
                  <label>
                    <span>Team</span>
                    <input
                      value={team}
                      onChange={(event) => setTeam(event.target.value)}
                      placeholder="Engineering"
                    />
                  </label>
                  <label>
                    <span>Campaign</span>
                    <input
                      value={campaign}
                      onChange={(event) => setCampaign(event.target.value)}
                      placeholder="Q1 challenge"
                    />
                  </label>
                </div>
                <div className="innovation-portfolio-form-row">
                  <label>
                    <span>Budget</span>
                    <input
                      type="number"
                      min="0"
                      value={budget}
                      onChange={(event) => setBudget(event.target.value)}
                      placeholder="0"
                    />
                  </label>
                  <label>
                    <span>Expected value</span>
                    <input
                      type="number"
                      min="0"
                      value={expectedValue}
                      onChange={(event) => setExpectedValue(event.target.value)}
                      placeholder="0"
                    />
                  </label>
                </div>
                <label>
                  <span>Target date</span>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(event) => setDueDate(event.target.value)}
                  />
                </label>
                <label>
                  <span>Delivery risk · {risk}</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={risk}
                    onChange={(event) => setRisk(event.target.value)}
                  />
                </label>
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

            <main
              className={`innovation-portfolio-main innovation-portfolio-view-${portfolioView}`}
            >
              <div className="innovation-portfolio-section-heading innovation-portfolio-section-heading-row">
                <div>
                  <span>RANKED PORTFOLIO</span>
                  <strong>{rankedIdeas.length} ideas</strong>
                </div>
                <span className="innovation-portfolio-local">
                  <Check size={13} /> Saved locally
                </span>
              </div>

              {portfolioView === 'overview' && (
                <section className="innovation-overview">
                  <div className="innovation-kpi-grid">
                    <article>
                      <span>PORTFOLIO</span>
                      <strong>{portfolioSummary.ideaCount}</strong>
                      <small>Active initiatives</small>
                    </article>
                    <article>
                      <span>HIGH PRIORITY</span>
                      <strong>{portfolioSummary.highPriorityCount}</strong>
                      <small>Ready for leadership review</small>
                    </article>
                    <article>
                      <span>WEIGHTED VALUE</span>
                      <strong>{portfolioSummary.weightedValue.toLocaleString()}</strong>
                      <small>Score-adjusted expected outcome</small>
                    </article>
                    <article>
                      <span>REALIZED VALUE</span>
                      <strong>{portfolioSummary.realizedValue.toLocaleString()}</strong>
                      <small>{portfolioSummary.investedBudget.toLocaleString()} allocated</small>
                    </article>
                  </div>
                  <div className="innovation-overview-grid">
                    <section className="innovation-stage-health">
                      <div className="innovation-portfolio-section-heading">
                        <span>PIPELINE HEALTH</span>
                        <strong>Initiatives by stage</strong>
                      </div>
                      <div className="innovation-stage-bars">
                        {innovationStages.map((stage) => {
                          const count = portfolioSummary.stageCounts[stage]
                          const width =
                            portfolioSummary.ideaCount === 0
                              ? 0
                              : Math.round((count / portfolioSummary.ideaCount) * 100)
                          return (
                            <div key={stage}>
                              <span>{stage}</span>
                              <div>
                                <b style={{ width: `${width}%` }} />
                              </div>
                              <strong>{count}</strong>
                            </div>
                          )
                        })}
                      </div>
                    </section>
                    <section className="innovation-duplicate-review">
                      <div className="innovation-portfolio-section-heading">
                        <span>QUALITY CONTROL</span>
                        <strong>Possible duplicates</strong>
                      </div>
                      {duplicatePairs.length === 0 ? (
                        <div className="innovation-quality-ok">
                          <Check size={16} />
                          <span>No likely overlaps detected</span>
                        </div>
                      ) : (
                        duplicatePairs.slice(0, 5).map(([left, right, overlap]) => (
                          <article key={`${left.id}-${right.id}`}>
                            <AlertTriangle size={14} />
                            <div>
                              <strong>
                                {left.title} ↔ {right.title}
                              </strong>
                              <small>Shared terms: {overlap.join(', ')}</small>
                            </div>
                          </article>
                        ))
                      )}
                    </section>
                  </div>
                  {rankedIdeas.length > 0 && (
                    <section className="innovation-executive-list">
                      <div className="innovation-portfolio-section-heading">
                        <span>DECISION QUEUE</span>
                        <strong>Top initiatives</strong>
                      </div>
                      {rankedIdeas.slice(0, 5).map((idea) => (
                        <article key={idea.id}>
                          <div>
                            <span>{idea.stage}</span>
                            <strong>{idea.title}</strong>
                          </div>
                          <small>{idea.owner || 'Unassigned'}</small>
                          <b>{innovationScore(idea)}</b>
                        </article>
                      ))}
                    </section>
                  )}
                </section>
              )}

              {portfolioView === 'campaigns' && (
                <section className="innovation-campaign-center">
                  <div className="innovation-campaign-layout">
                    <form className="innovation-campaign-form" onSubmit={submitCampaign}>
                      <div className="innovation-portfolio-section-heading">
                        <span>IDEA CAMPAIGN</span>
                        <strong>Launch a focused challenge</strong>
                      </div>
                      <label>
                        <span>Campaign title</span>
                        <input
                          value={campaignTitle}
                          onChange={(event) => setCampaignTitle(event.target.value)}
                          placeholder="Reduce packaging waste"
                        />
                      </label>
                      <label>
                        <span>Concrete challenge</span>
                        <textarea
                          value={campaignChallenge}
                          onChange={(event) => setCampaignChallenge(event.target.value)}
                          placeholder="Cut disposable material without increasing damage"
                        />
                      </label>
                      <label>
                        <span>Success goal</span>
                        <input
                          value={campaignGoal}
                          onChange={(event) => setCampaignGoal(event.target.value)}
                          placeholder="e.g. 20% reduction"
                        />
                      </label>
                      <div className="innovation-campaign-form-row">
                        <label>
                          <span>Audience</span>
                          <select
                            value={campaignAudience}
                            onChange={(event) =>
                              setCampaignAudience(
                                event.target.value as InnovationCampaign['audience'],
                              )
                            }
                          >
                            <option>Internal</option>
                            <option>External</option>
                            <option>Open</option>
                          </select>
                        </label>
                        <label>
                          <span>Closes</span>
                          <input
                            type="date"
                            value={campaignClosesAt}
                            onChange={(event) => setCampaignClosesAt(event.target.value)}
                          />
                        </label>
                      </div>
                      <button
                        type="submit"
                        disabled={!campaignTitle.trim() || !campaignChallenge.trim()}
                      >
                        <Plus size={15} /> Launch campaign
                      </button>
                    </form>
                    <div className="innovation-campaign-list">
                      <div className="innovation-portfolio-section-heading">
                        <span>ACTIVE CHALLENGES</span>
                        <strong>{campaigns.length} campaigns</strong>
                      </div>
                      {campaigns.length === 0 ? (
                        <div className="innovation-portfolio-empty">
                          <BarChart3 size={24} />
                          <strong>Start a challenge</strong>
                          <small>Connect submissions to a concrete business outcome.</small>
                        </div>
                      ) : (
                        campaigns.map((campaign) => {
                          const submissions = ideas.filter(
                            (idea) => idea.campaign === campaign.title,
                          ).length
                          return (
                            <article key={campaign.id}>
                              <div>
                                <span>{campaign.audience}</span>
                                <strong>{campaign.title}</strong>
                              </div>
                              <p>{campaign.challenge}</p>
                              {campaign.goal && <small>Goal: {campaign.goal}</small>}
                              <div className="innovation-campaign-meta">
                                <b>{submissions} submissions</b>
                                <span>{campaign.active ? 'Active' : 'Closed'}</span>
                                {campaign.closesAt && <span>Closes {campaign.closesAt}</span>}
                              </div>
                              <button type="button" onClick={() => toggleCampaign(campaign.id)}>
                                {campaign.active ? 'Close campaign' : 'Reopen campaign'}
                              </button>
                            </article>
                          )
                        })
                      )}
                    </div>
                  </div>
                </section>
              )}

              {portfolioView === 'submissions' && (
                <section className="innovation-submission-center">
                  <div className="innovation-submission-layout">
                    <form
                      className="innovation-submission-form"
                      onSubmit={submitCampaignSubmission}
                    >
                      <div className="innovation-portfolio-section-heading">
                        <span>LOCAL IDEA INTAKE</span>
                        <strong>Capture an internal or external submission</strong>
                      </div>
                      <label>
                        <span>Campaign</span>
                        <select
                          value={submissionCampaignId}
                          onChange={(event) => setSubmissionCampaignId(event.target.value)}
                        >
                          <option value="">Select campaign</option>
                          {campaigns.map((campaign) => (
                            <option key={campaign.id} value={campaign.id}>
                              {campaign.title}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span>Submission title</span>
                        <input
                          value={submissionTitle}
                          onChange={(event) => setSubmissionTitle(event.target.value)}
                          placeholder="A concrete proposal"
                        />
                      </label>
                      <label>
                        <span>Proposal</span>
                        <textarea
                          value={submissionDescription}
                          onChange={(event) => setSubmissionDescription(event.target.value)}
                          placeholder="Describe the problem, idea and expected outcome"
                        />
                      </label>
                      <label>
                        <span>Submitter</span>
                        <input
                          value={submissionSubmitter}
                          onChange={(event) => setSubmissionSubmitter(event.target.value)}
                          placeholder="Name or organization"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={!submissionCampaignId || !submissionTitle.trim()}
                      >
                        <Plus size={15} /> Add submission
                      </button>
                    </form>
                    <div className="innovation-submission-list">
                      {submissions.length === 0 ? (
                        <div className="innovation-portfolio-empty">
                          <BarChart3 size={24} />
                          <strong>No submissions yet</strong>
                          <small>Create a campaign, then collect proposals locally.</small>
                        </div>
                      ) : (
                        submissions.map((submission) => (
                          <article key={submission.id}>
                            <div>
                              <span>{submission.source}</span>
                              <strong>{submission.title}</strong>
                            </div>
                            <p>{submission.description}</p>
                            <small>
                              {submission.submitter} · {submission.createdAt.slice(0, 10)}
                            </small>
                            <button
                              type="button"
                              disabled={submission.reviewed}
                              onClick={() => convertSubmission(submission)}
                            >
                              {submission.reviewed
                                ? 'Converted to idea'
                                : 'Convert to portfolio idea'}
                            </button>
                          </article>
                        ))
                      )}
                      {submissionClusters.length > 0 && (
                        <section className="innovation-submission-clusters">
                          <div className="innovation-portfolio-section-heading">
                            <span>SMART CLUSTERS</span>
                            <strong>{submissionClusters.length} local themes</strong>
                          </div>
                          {submissionClusters.map((cluster) => (
                            <article key={cluster.theme}>
                              <strong>{cluster.theme}</strong>
                              <small>
                                {cluster.submissions.length} submissions ·{' '}
                                {cluster.overlap.slice(0, 4).join(', ')}
                              </small>
                            </article>
                          ))}
                        </section>
                      )}
                    </div>
                  </div>
                </section>
              )}

              {portfolioView === 'comments' && (
                <section className="innovation-discussion-center">
                  <form className="innovation-comment-form" onSubmit={submitComment}>
                    <div className="innovation-portfolio-section-heading">
                      <span>LOCAL DISCUSSION</span>
                      <strong>Review and discuss initiatives</strong>
                    </div>
                    <label>
                      <span>Initiative</span>
                      <select
                        value={commentIdeaId}
                        onChange={(event) => setCommentIdeaId(event.target.value)}
                      >
                        <option value="">Select idea</option>
                        {rankedIdeas.map((idea) => (
                          <option key={idea.id} value={idea.id}>
                            {idea.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span>Author</span>
                      <input
                        value={commentAuthor}
                        onChange={(event) => setCommentAuthor(event.target.value)}
                        placeholder="Name"
                      />
                    </label>
                    <label>
                      <span>Comment</span>
                      <textarea
                        value={commentText}
                        onChange={(event) => setCommentText(event.target.value)}
                        placeholder="Add evidence, concern or decision context"
                      />
                    </label>
                    <button type="submit" disabled={!commentIdeaId || !commentText.trim()}>
                      <Plus size={15} /> Add comment
                    </button>
                  </form>
                  <div className="innovation-comment-list">
                    {rankedIdeas.map((idea) => {
                      const ideaComments = comments.filter((comment) => comment.ideaId === idea.id)
                      if (ideaComments.length === 0) return null
                      return (
                        <section key={idea.id}>
                          <div className="innovation-portfolio-section-heading">
                            <span>INITIATIVE</span>
                            <strong>{idea.title}</strong>
                          </div>
                          {ideaComments.map((comment) => (
                            <article key={comment.id}>
                              <span>{comment.author}</span>
                              <p>{comment.text}</p>
                              <small>{comment.createdAt.slice(0, 10)}</small>
                            </article>
                          ))}
                        </section>
                      )
                    })}
                    {comments.length === 0 && (
                      <div className="innovation-portfolio-empty">
                        <BarChart3 size={24} />
                        <strong>No discussion yet</strong>
                        <small>Comments stay on this device with the local portfolio.</small>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {portfolioView === 'activity' && (
                <section className="innovation-activity-center">
                  <div className="innovation-portfolio-section-heading">
                    <span>AUDIT TRAIL</span>
                    <strong>Local portfolio activity</strong>
                  </div>
                  <div className="innovation-activity-list">
                    {getInnovationActivityFeed(activities).map((activity) => (
                      <article key={activity.id}>
                        <span>{activity.entityType}</span>
                        <strong>{activity.action}</strong>
                        <p>{activity.detail}</p>
                        <small>{activity.createdAt.replace('T', ' ').slice(0, 19)}</small>
                      </article>
                    ))}
                    {activities.length === 0 && (
                      <div className="innovation-portfolio-empty">
                        <Check size={24} />
                        <strong>No recorded activity</strong>
                        <small>Campaign and discussion actions appear here.</small>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {portfolioView === 'radar' && (
                <section className="innovation-trend-radar">
                  <div className="innovation-portfolio-section-heading">
                    <span>TECHNOLOGY RADAR</span>
                    <strong>Signals mapped by horizon and relevance</strong>
                  </div>
                  <div className="innovation-radar-grid">
                    {(['0–1 year', '1–3 years', '3–5 years', '5+ years'] as const).map(
                      (horizon) => (
                        <div key={horizon}>
                          <span>{horizon}</span>
                          {[...signals]
                            .filter((signal) => signal.horizon === horizon)
                            .sort((left, right) => right.relevance - left.relevance)
                            .map((signal) => (
                              <button type="button" key={signal.id}>
                                <b style={{ width: `${Math.max(18, signal.relevance)}%` }} />
                                <span>{signal.title}</span>
                                <small>
                                  {signal.signal} · {signal.relevance}
                                </small>
                              </button>
                            ))}
                        </div>
                      ),
                    )}
                  </div>
                </section>
              )}

              {portfolioView === 'roadmap' && (
                <section className="innovation-roadmap">
                  <div className="innovation-portfolio-section-heading">
                    <span>PORTFOLIO ROADMAP</span>
                    <strong>Move initiatives through delivery stages</strong>
                  </div>
                  <div className="innovation-roadmap-grid">
                    {innovationStages.map((stage) => (
                      <div key={stage}>
                        <span>{stage}</span>
                        {rankedIdeas
                          .filter((idea) => idea.stage === stage)
                          .map((idea) => (
                            <article key={idea.id}>
                              <strong>{idea.title}</strong>
                              <small>
                                {innovationPriority(idea)} · {innovationScore(idea)}
                              </small>
                            </article>
                          ))}
                        {rankedIdeas.filter((idea) => idea.stage === stage).length === 0 && (
                          <small className="innovation-roadmap-empty">No initiatives</small>
                        )}
                      </div>
                    ))}
                  </div>
                  <section className="innovation-critical-path">
                    <div className="innovation-portfolio-section-heading">
                      <span>LOCAL SCHEDULE</span>
                      <strong>
                        {scheduleCriticalPath.cycleDetected
                          ? 'Cycle detected'
                          : `${scheduleCriticalPath.criticalTaskIds.length} critical tasks`}
                      </strong>
                    </div>
                    {scheduleCriticalPath.tasks.map((task) => (
                      <article key={task.id}>
                        <strong>{task.title}</strong>
                        <span>
                          Days {task.earliestStart}–{task.earliestFinish}
                        </span>
                        <b>{task.slackDays === 0 ? 'Critical' : `${task.slackDays} slack`}</b>
                      </article>
                    ))}
                    {scheduleCriticalPath.tasks.length === 0 && (
                      <small>Add initiatives to calculate the local critical path.</small>
                    )}
                  </section>
                  <div className="innovation-dependency-editor">
                    <div className="innovation-portfolio-section-heading">
                      <span>DEPENDENCIES</span>
                      <strong>Connect initiatives</strong>
                    </div>
                    <div className="innovation-dependency-controls">
                      <select
                        value={dependencyFrom}
                        onChange={(event) => setDependencyFrom(event.target.value)}
                        aria-label="Dependency source"
                      >
                        <option value="">Source initiative</option>
                        {rankedIdeas.map((idea) => (
                          <option key={idea.id} value={idea.id}>
                            {idea.title}
                          </option>
                        ))}
                      </select>
                      <select
                        value={dependencyKind}
                        onChange={(event) =>
                          setDependencyKind(event.target.value as InnovationDependency['kind'])
                        }
                      >
                        <option value="depends-on">depends on</option>
                        <option value="blocks">blocks</option>
                        <option value="shares-resource">shares resource with</option>
                      </select>
                      <select
                        value={dependencyTo}
                        onChange={(event) => setDependencyTo(event.target.value)}
                        aria-label="Dependency target"
                      >
                        <option value="">Target initiative</option>
                        {rankedIdeas.map((idea) => (
                          <option key={idea.id} value={idea.id}>
                            {idea.title}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={
                          !dependencyFrom || !dependencyTo || dependencyFrom === dependencyTo
                        }
                        onClick={addDependency}
                      >
                        <Plus size={14} /> Add dependency
                      </button>
                    </div>
                    {dependencies.map((dependency) => (
                      <div className="innovation-dependency-row" key={dependency.id}>
                        <span>
                          {rankedIdeas.find((idea) => idea.id === dependency.fromIdeaId)?.title ??
                            'Unknown'}
                        </span>
                        <b>{dependency.kind}</b>
                        <span>
                          {rankedIdeas.find((idea) => idea.id === dependency.toIdeaId)?.title ??
                            'Unknown'}
                        </span>
                        <button
                          type="button"
                          aria-label="Delete dependency"
                          onClick={() =>
                            setDependencies((current) =>
                              current.filter((item) => item.id !== dependency.id),
                            )
                          }
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {portfolioView === 'workflows' && (
                <section className="innovation-workflow-center">
                  <div className="innovation-portfolio-section-heading">
                    <span>SMART PIPELINE ROUTING</span>
                    <strong>Move ideas to the right execution stream</strong>
                  </div>
                  <div className="innovation-workflow-routes">
                    {(['Strategic project', 'Just do it', 'Backlog'] as const).map((route) => {
                      const routeIdeas = rankedIdeas.filter(
                        (idea) => recommendPipelineRoute(idea) === route,
                      )
                      return (
                        <article key={route}>
                          <div>
                            <span>{route}</span>
                            <strong>{routeIdeas.length}</strong>
                          </div>
                          {routeIdeas.map((idea) => (
                            <button
                              type="button"
                              key={idea.id}
                              onClick={() => {
                                setIdeas((current) =>
                                  current.map((item) =>
                                    item.id === idea.id
                                      ? {
                                          ...item,
                                          pipelineRoute: route,
                                          updatedAt: new Date().toISOString(),
                                        }
                                      : item,
                                  ),
                                )
                              }}
                            >
                              <b>{idea.title}</b>
                              <small>{innovationScore(idea)} points</small>
                            </button>
                          ))}
                          {routeIdeas.length === 0 && (
                            <small className="innovation-roadmap-empty">No matching ideas</small>
                          )}
                        </article>
                      )
                    })}
                  </div>
                  <div className="innovation-scenario-grid">
                    {innovationScenarios.map((scenario) => (
                      <article key={scenario.name}>
                        <span>{scenario.name}</span>
                        <strong>{scenario.averageScore} avg. score</strong>
                        <small>
                          {scenario.fundedCount} funded · {scenario.justDoItCount} quick wins ·{' '}
                          {scenario.backlogCount} backlog
                        </small>
                        <b>{scenario.allocatedBudget.toLocaleString()} budget</b>
                      </article>
                    ))}
                  </div>
                  <section className="innovation-template-grid">
                    <div className="innovation-portfolio-section-heading">
                      <span>WORKFLOW TEMPLATES</span>
                      <strong>Reusable local process patterns</strong>
                    </div>
                    {defaultInnovationWorkflowTemplates().map((template) => (
                      <article key={template.id}>
                        <strong>{template.name}</strong>
                        <p>{template.description}</p>
                        <small>{template.stages.join(' → ')}</small>
                        <button
                          type="button"
                          onClick={() =>
                            setGates((current) => [
                              ...current.filter((gate) => !template.gates.includes(gate.name)),
                              ...template.gates.map((name, index) => ({
                                id: `${template.id}-${index}`,
                                stage: template.stages[Math.min(index, template.stages.length - 1)],
                                name,
                                complete: false,
                              })),
                            ])
                          }
                        >
                          Apply template
                        </button>
                      </article>
                    ))}
                  </section>
                  {roadmapConflicts.length > 0 && (
                    <section className="innovation-conflict-review">
                      <div className="innovation-portfolio-section-heading">
                        <span>DEPENDENCY CHECK</span>
                        <strong>Possible overlapping initiatives</strong>
                      </div>
                      {roadmapConflicts.slice(0, 6).map((conflict) => (
                        <article key={conflict.idea.id}>
                          <AlertTriangle size={15} />
                          <div>
                            <strong>{conflict.idea.title}</strong>
                            <small>
                              {conflict.reason}; related to{' '}
                              {conflict.conflictsWith.map((idea) => idea.title).join(', ')}
                            </small>
                          </div>
                        </article>
                      ))}
                    </section>
                  )}
                </section>
              )}

              {portfolioView === 'gates' && (
                <section className="innovation-gate-review">
                  <div className="innovation-portfolio-section-heading">
                    <span>STAGE-GATE REVIEW</span>
                    <strong>Evidence required before progression</strong>
                  </div>
                  {gates.length === 0 ? (
                    <div className="innovation-portfolio-empty">
                      <Check size={24} />
                      <strong>No gate checklist opened</strong>
                      <small>Advance an initiative or open a stage from the Portfolio view.</small>
                    </div>
                  ) : (
                    <div className="innovation-gate-review-list">
                      {gates.map((gate) => (
                        <label key={gate.id}>
                          <input
                            type="checkbox"
                            checked={gate.complete}
                            onChange={() => toggleGate(gate.id)}
                          />
                          <span>{gate.stage}</span>
                          <strong>{gate.name}</strong>
                        </label>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {portfolioView === 'collaboration' && (
                <section className="innovation-collaboration-center">
                  <form onSubmit={submitParticipant}>
                    <div className="innovation-portfolio-section-heading">
                      <span>LOCAL TEAM</span>
                      <strong>Participants and responsibilities</strong>
                    </div>
                    <label>
                      <span>Name</span>
                      <input
                        value={participantName}
                        onChange={(event) => setParticipantName(event.target.value)}
                        placeholder="Participant name"
                      />
                    </label>
                    <label>
                      <span>Role</span>
                      <select
                        value={participantRole}
                        onChange={(event) =>
                          setParticipantRole(event.target.value as LocalParticipant['role'])
                        }
                      >
                        <option>Owner</option>
                        <option>Reviewer</option>
                        <option>Contributor</option>
                        <option>Sponsor</option>
                      </select>
                    </label>
                    <button type="submit" disabled={!participantName.trim()}>
                      <Plus size={14} /> Add participant
                    </button>
                  </form>
                  <div className="innovation-participant-list">
                    {participants.map((participant) => (
                      <article key={participant.id}>
                        <strong>{participant.name}</strong>
                        <span>{participant.role}</span>
                        <small>{participant.team}</small>
                        <button
                          type="button"
                          aria-label={`Remove ${participant.name}`}
                          onClick={() =>
                            setParticipants((current) =>
                              current.filter((item) => item.id !== participant.id),
                            )
                          }
                        >
                          <Trash2 size={13} />
                        </button>
                      </article>
                    ))}
                    {participants.length === 0 && (
                      <div className="innovation-portfolio-empty">
                        <Check size={24} />
                        <strong>No local participants</strong>
                        <small>Add owners, reviewers, contributors and sponsors.</small>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {portfolioView === 'whiteboard' && (
                <section className="innovation-whiteboard-center">
                  <form onSubmit={submitWhiteboardCapture}>
                    <div className="innovation-portfolio-section-heading">
                      <span>WHITEBOARD INTAKE</span>
                      <strong>Capture sticky ideas locally</strong>
                    </div>
                    <label>
                      <span>Idea title</span>
                      <input
                        value={captureTitle}
                        onChange={(event) => setCaptureTitle(event.target.value)}
                        placeholder="One clear sticky title"
                      />
                    </label>
                    <label>
                      <span>Details</span>
                      <textarea
                        value={captureDescription}
                        onChange={(event) => setCaptureDescription(event.target.value)}
                        placeholder="Problem, benefit or sketch note"
                      />
                    </label>
                    <button type="submit" disabled={!captureTitle.trim()}>
                      <Plus size={14} /> Capture idea
                    </button>
                  </form>
                  <div className="innovation-capture-list">
                    {whiteboardCaptures.map((capture) => (
                      <article key={capture.id}>
                        <strong>{capture.title}</strong>
                        <p>{capture.description}</p>
                        <small>
                          {capture.source} · {capture.createdAt.slice(0, 10)}
                        </small>
                        <button
                          type="button"
                          disabled={capture.promoted}
                          onClick={() => promoteWhiteboardCapture(capture)}
                        >
                          {capture.promoted ? 'Promoted' : 'Promote to portfolio'}
                        </button>
                      </article>
                    ))}
                    {whiteboardCaptures.length === 0 && (
                      <div className="innovation-portfolio-empty">
                        <BarChart3 size={24} />
                        <strong>No captures yet</strong>
                        <small>Add sticky ideas, then promote the strongest ones.</small>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {portfolioView === 'engagement' && (
                <section className="innovation-engagement-center">
                  <div className="innovation-portfolio-section-heading">
                    <span>ENGAGEMENT</span>
                    <strong>Leaderboard and stage health</strong>
                  </div>
                  <div className="innovation-leaderboard-list">
                    {leaderboard.map((entry, index) => (
                      <article key={entry.ideaId}>
                        <b>{index + 1}</b>
                        <strong>{entry.title}</strong>
                        <span>{entry.score} score</span>
                        <small>
                          {entry.votes} votes · {entry.comments} comments
                        </small>
                        <em>{entry.engagement} engagement</em>
                      </article>
                    ))}
                    {leaderboard.length === 0 && (
                      <div className="innovation-portfolio-empty">
                        <Check size={24} />
                        <strong>No ranked ideas</strong>
                      </div>
                    )}
                  </div>
                  <div className="innovation-aging-list">
                    {stageAging.map((item) => (
                      <article key={item.idea.id}>
                        <strong>{item.idea.title}</strong>
                        <span>{item.ageDays} days</span>
                        <b className={`aging-${item.status.toLowerCase()}`}>{item.status}</b>
                      </article>
                    ))}
                  </div>
                  {overcapacityResources.length > 0 && (
                    <section className="innovation-overcapacity">
                      <strong>Overcapacity warning</strong>
                      {overcapacityResources.map((resource) => (
                        <small key={resource.id}>
                          {resource.name}: {calculateResourceUtilization(resource)}% allocated
                        </small>
                      ))}
                    </section>
                  )}
                  {overdueMilestones.length > 0 && (
                    <section className="innovation-overdue">
                      <strong>Overdue milestones</strong>
                      {overdueMilestones.map((milestone) => (
                        <small key={milestone.id}>
                          {milestone.title}: {milestone.date}
                        </small>
                      ))}
                    </section>
                  )}
                </section>
              )}

              {portfolioView === 'strategy' && (
                <section className="innovation-strategy-center">
                  <div className="innovation-strategy-grid">
                    <section>
                      <div className="innovation-portfolio-section-heading">
                        <span>STRATEGIC GOALS</span>
                        <strong>Align initiatives to outcomes</strong>
                      </div>
                      <form onSubmit={submitGoal}>
                        <input
                          value={goalTitle}
                          onChange={(event) => setGoalTitle(event.target.value)}
                          placeholder="Goal title"
                          aria-label="Goal title"
                        />
                        <input
                          type="number"
                          value={goalTarget}
                          onChange={(event) => setGoalTarget(event.target.value)}
                          placeholder="Target"
                          aria-label="Goal target"
                        />
                        <input
                          type="number"
                          value={goalCurrent}
                          onChange={(event) => setGoalCurrent(event.target.value)}
                          placeholder="Current"
                          aria-label="Goal current"
                        />
                        <button type="submit" disabled={!goalTitle.trim() || !goalTarget.trim()}>
                          <Plus size={14} /> Add goal
                        </button>
                      </form>
                      {goals.map((goal) => (
                        <article key={goal.id}>
                          <div>
                            <strong>{goal.title}</strong>
                            <b>{calculateGoalProgress(goal)}%</b>
                          </div>
                          <div className="innovation-progress-track">
                            <b style={{ width: `${calculateGoalProgress(goal)}%` }} />
                          </div>
                          <small>
                            {goal.current} / {goal.target} {goal.unit}
                          </small>
                        </article>
                      ))}
                    </section>
                    <section>
                      <div className="innovation-portfolio-section-heading">
                        <span>MILESTONES</span>
                        <strong>Portfolio commitments</strong>
                      </div>
                      <form onSubmit={submitMilestone}>
                        <input
                          value={milestoneTitle}
                          onChange={(event) => setMilestoneTitle(event.target.value)}
                          placeholder="Milestone"
                          aria-label="Milestone title"
                        />
                        <input
                          type="date"
                          value={milestoneDate}
                          onChange={(event) => setMilestoneDate(event.target.value)}
                          aria-label="Milestone date"
                        />
                        <button type="submit" disabled={!milestoneTitle.trim() || !milestoneDate}>
                          <Plus size={14} /> Add milestone
                        </button>
                      </form>
                      {milestones.map((milestone) => (
                        <article key={milestone.id}>
                          <input
                            type="checkbox"
                            checked={milestone.complete}
                            onChange={() =>
                              setMilestones((current) =>
                                current.map((item) =>
                                  item.id === milestone.id
                                    ? { ...item, complete: !item.complete }
                                    : item,
                                ),
                              )
                            }
                          />
                          <div>
                            <strong>{milestone.title}</strong>
                            <small>{milestone.date}</small>
                          </div>
                          <button
                            type="button"
                            aria-label="Delete milestone"
                            onClick={() =>
                              setMilestones((current) =>
                                current.filter((item) => item.id !== milestone.id),
                              )
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </article>
                      ))}
                    </section>
                    <section>
                      <div className="innovation-portfolio-section-heading">
                        <span>RESOURCE CAPACITY</span>
                        <strong>Local allocation guardrails</strong>
                      </div>
                      <form onSubmit={submitResource}>
                        <input
                          value={resourceName}
                          onChange={(event) => setResourceName(event.target.value)}
                          placeholder="Resource or team"
                          aria-label="Resource name"
                        />
                        <input
                          type="number"
                          value={resourceCapacity}
                          onChange={(event) => setResourceCapacity(event.target.value)}
                          placeholder="Capacity"
                          aria-label="Resource capacity"
                        />
                        <input
                          type="number"
                          value={resourceAllocated}
                          onChange={(event) => setResourceAllocated(event.target.value)}
                          placeholder="Allocated"
                          aria-label="Resource allocated"
                        />
                        <button type="submit" disabled={!resourceName.trim()}>
                          <Plus size={14} /> Add capacity
                        </button>
                      </form>
                      {resources.map((resource) => (
                        <article key={resource.id}>
                          <div>
                            <strong>{resource.name}</strong>
                            <b>{calculateResourceUtilization(resource)}%</b>
                          </div>
                          <div className="innovation-progress-track">
                            <b
                              style={{
                                width: `${Math.min(100, calculateResourceUtilization(resource))}%`,
                              }}
                            />
                          </div>
                          <small>
                            {resource.allocated} / {resource.capacity} allocated
                          </small>
                        </article>
                      ))}
                    </section>
                  </div>
                  <section className="innovation-kpi-history">
                    <div className="innovation-portfolio-section-heading">
                      <span>PORTFOLIO HISTORY</span>
                      <strong>Point-in-time local snapshots</strong>
                    </div>
                    <button type="button" onClick={captureSnapshot}>
                      Capture snapshot
                    </button>
                    <div>
                      {metricSnapshots.map((snapshot) => (
                        <article key={snapshot.id}>
                          <strong>{snapshot.date}</strong>
                          <small>
                            {snapshot.ideaCount} ideas · {snapshot.highPriorityCount} high ·{' '}
                            {snapshot.campaignCount} campaigns · {snapshot.weightedValue} weighted
                          </small>
                        </article>
                      ))}
                      {metricSnapshots.length === 0 && <small>No snapshots captured yet</small>}
                    </div>
                  </section>
                  <section className="innovation-decision-session">
                    <div className="innovation-portfolio-section-heading">
                      <span>DECISION REVIEW</span>
                      <strong>Local portfolio committee</strong>
                    </div>
                    <form onSubmit={submitDecisionSession}>
                      <input
                        value={sessionTitle}
                        onChange={(event) => setSessionTitle(event.target.value)}
                        placeholder="Review title"
                        aria-label="Decision session title"
                      />
                      <input
                        type="date"
                        value={sessionDate}
                        onChange={(event) => setSessionDate(event.target.value)}
                        aria-label="Decision session date"
                      />
                      <select
                        value={sessionDecision}
                        onChange={(event) =>
                          setSessionDecision(event.target.value as DecisionSession['decision'])
                        }
                      >
                        <option>Continue</option>
                        <option>Adapt</option>
                        <option>Stop</option>
                        <option>Defer</option>
                      </select>
                      <input
                        value={sessionRationale}
                        onChange={(event) => setSessionRationale(event.target.value)}
                        placeholder="Decision rationale"
                        aria-label="Decision rationale"
                      />
                      <button type="submit" disabled={!sessionTitle.trim() || !sessionDate}>
                        Record decision
                      </button>
                    </form>
                    {decisionSessions.map((session) => (
                      <article key={session.id}>
                        <strong>{session.title}</strong>
                        <b>{session.decision}</b>
                        <small>
                          {session.date} · {session.ideaIds.length} initiatives reviewed
                        </small>
                        {session.rationale && <em>{session.rationale}</em>}
                      </article>
                    ))}
                  </section>
                </section>
              )}

              {portfolioView === 'financial' && (
                <section className="innovation-financial-center">
                  <div className="innovation-portfolio-section-heading">
                    <span>VALUE CASE</span>
                    <strong>NPV, ROI and payback</strong>
                  </div>
                  {rankedIdeas.length === 0 ? (
                    <div className="innovation-portfolio-empty">
                      <BarChart3 size={24} />
                      <strong>Add an initiative first</strong>
                      <small>
                        Budget and cash-flow fields build a transparent local value case.
                      </small>
                    </div>
                  ) : (
                    <>
                      <div className="innovation-financial-controls">
                        <label>
                          <span>Initiative</span>
                          <select
                            value={selectedFinancialIdea?.id ?? ''}
                            onChange={(event) => setSelectedFinancialIdeaId(event.target.value)}
                          >
                            {rankedIdeas.map((idea) => (
                              <option key={idea.id} value={idea.id}>
                                {idea.title}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          <span>Discount rate · %</span>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={financialRate}
                            onChange={(event) => setFinancialRate(event.target.value)}
                          />
                        </label>
                        <label>
                          <span>Annual cash flows</span>
                          <input
                            value={financialFlows}
                            onChange={(event) => setFinancialFlows(event.target.value)}
                            placeholder="50000,50000,50000"
                          />
                        </label>
                      </div>
                      {selectedFinancialCase && (
                        <div className="innovation-financial-kpis">
                          <article>
                            <span>INITIAL INVESTMENT</span>
                            <strong>
                              {selectedFinancialCase.initialInvestment.toLocaleString()}
                            </strong>
                          </article>
                          <article>
                            <span>NET PRESENT VALUE</span>
                            <strong>
                              {calculateNetPresentValue(selectedFinancialCase).toLocaleString()}
                            </strong>
                          </article>
                          <article>
                            <span>RETURN ON INVESTMENT</span>
                            <strong>
                              {calculateReturnOnInvestment(selectedFinancialCase).toFixed(1)}%
                            </strong>
                          </article>
                          <article>
                            <span>PAYBACK PERIOD</span>
                            <strong>
                              {calculatePaybackPeriod(selectedFinancialCase) === null
                                ? 'Not reached'
                                : `${calculatePaybackPeriod(selectedFinancialCase)?.toFixed(1)} years`}
                            </strong>
                          </article>
                        </div>
                      )}
                    </>
                  )}
                </section>
              )}

              {portfolioView === 'reports' && (
                <section className="innovation-report-center">
                  <div className="innovation-portfolio-section-heading">
                    <span>BOARD REPORTING</span>
                    <strong>Decision-ready portfolio summary</strong>
                  </div>
                  <div className="innovation-report-grid">
                    <article>
                      <span>Portfolio balance</span>
                      <strong>{portfolioSummary.ideaCount} initiatives</strong>
                      <p>
                        {portfolioSummary.highPriorityCount} are currently high-priority, with{' '}
                        {portfolioSummary.investedBudget.toLocaleString()} in allocated budget.
                      </p>
                    </article>
                    <article>
                      <span>Pipeline outcome</span>
                      <strong>
                        {portfolioSummary.weightedValue.toLocaleString()} weighted value
                      </strong>
                      <p>
                        {portfolioSummary.realizedValue.toLocaleString()} has been recorded as
                        realized value.
                      </p>
                    </article>
                    <article>
                      <span>Decision risk</span>
                      <strong>{duplicatePairs.length} possible duplicates</strong>
                      <p>Review overlapping initiatives before funding or stage-gate approval.</p>
                    </article>
                  </div>
                  <div className="innovation-report-actions">
                    <button type="button" onClick={() => exportPortfolio('csv')}>
                      <Download size={15} /> Export CSV
                    </button>
                    <button type="button" onClick={() => exportPortfolio('json')}>
                      <Download size={15} /> Export JSON
                    </button>
                    <button type="button" onClick={() => window.print()}>
                      <BarChart3 size={15} /> Print view
                    </button>
                    <div className="innovation-encrypted-backup">
                      <input
                        type="password"
                        value={encryptedBackupPassword}
                        onChange={(event) => setEncryptedBackupPassword(event.target.value)}
                        placeholder="Encryption password"
                        aria-label="Encrypted backup password"
                      />
                      <button
                        type="button"
                        disabled={!encryptedBackupPassword}
                        onClick={() => void exportEncryptedPortfolio()}
                      >
                        <Download size={15} /> Export encrypted
                      </button>
                    </div>
                    <label className="innovation-import-backup">
                      Import backup
                      <input
                        type="file"
                        accept="application/json,.json"
                        onChange={(event) => {
                          const file = event.target.files?.[0]
                          if (file) importPortfolioBackup(file)
                        }}
                      />
                    </label>
                  </div>
                </section>
              )}

              <div
                className="innovation-portfolio-primary-view"
                hidden={portfolioView !== 'portfolio'}
              >
                <div className="innovation-portfolio-toolbar">
                  <label>
                    <Search size={14} />
                    <input
                      value={portfolioQuery}
                      onChange={(event) => setPortfolioQuery(event.target.value)}
                      placeholder="Search initiatives, owner, team or campaign"
                    />
                  </label>
                  <select
                    value={priorityFilter}
                    onChange={(event) =>
                      setPriorityFilter(event.target.value as 'All' | 'High' | 'Medium' | 'Low')
                    }
                    aria-label="Filter by priority"
                  >
                    <option>All</option>
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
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

                {filteredIdeas.length === 0 ? (
                  <div className="innovation-portfolio-empty">
                    <BarChart3 size={24} />
                    <strong>
                      {rankedIdeas.length === 0
                        ? 'Start your portfolio'
                        : 'No matching initiatives'}
                    </strong>
                    <small>
                      {rankedIdeas.length === 0
                        ? 'Add an idea and score impact, feasibility, strategic fit and confidence.'
                        : 'Change the search or priority filter.'}
                    </small>
                  </div>
                ) : (
                  <div className="innovation-portfolio-list">
                    {filteredIdeas.map((idea) => {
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
                          {idea.studioSnapshot && (
                            <details>
                              <summary>Innovation Studio snapshot</summary>
                              <p>This snapshot does not update automatically.</p>
                              <dl>
                                <dt>Problem</dt>
                                <dd>{idea.studioSnapshot.problem || 'Not recorded'}</dd>
                                <dt>Idea</dt>
                                <dd>{idea.studioSnapshot.idea || 'Not recorded'}</dd>
                                <dt>Test plan</dt>
                                <dd>{idea.studioSnapshot.experiment || 'Not recorded'}</dd>
                                <dt>Evidence</dt>
                                <dd>{idea.studioSnapshot.evidence || 'Not recorded'}</dd>
                                <dt>Decision</dt>
                                <dd>{idea.studioSnapshot.decision}</dd>
                              </dl>
                            </details>
                          )}
                          <div className="innovation-portfolio-idea-meta">
                            <span>{idea.stage}</span>
                            {idea.owner && <span>Owner: {idea.owner}</span>}
                            {idea.team && <span>Team: {idea.team}</span>}
                            {idea.campaign && <span>Campaign: {idea.campaign}</span>}
                            {idea.dueDate && <span>Due: {idea.dueDate}</span>}
                            {idea.pipelineRoute && <span>Route: {idea.pipelineRoute}</span>}
                            <span>{idea.votes ?? 0} votes</span>
                            <span>{idea.comments ?? 0} comments</span>
                            {idea.expectedValue !== undefined && idea.expectedValue > 0 && (
                              <span>Expected: {idea.expectedValue.toLocaleString()}</span>
                            )}
                          </div>
                          <div className="innovation-portfolio-actions">
                            <button type="button" onClick={() => voteForIdea(idea.id)}>
                              Vote · {idea.votes ?? 0}
                            </button>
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
                            onChange={() => toggleGate(gate.id)}
                          />
                          <span>{gate.stage}</span>
                          <strong>{gate.name}</strong>
                        </label>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </main>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
