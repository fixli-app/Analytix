export type InnovationStage = 'Discover' | 'Select' | 'Develop' | 'Validate' | 'Scale'
export type InnovationPriority = 'High' | 'Medium' | 'Low'

export interface StudioSnapshot {
  projectId: string
  problem: string
  idea: string
  experiment: string
  evidence: string
  decision: 'pending' | 'adopt' | 'adapt' | 'stop'
}

export interface InnovationIdea {
  id: string
  title: string
  description: string
  category: string
  impact: number
  feasibility: number
  strategicFit: number
  confidence: number
  owner: string
  stage: InnovationStage
  createdAt: string
  updatedAt: string
  team?: string
  campaign?: string
  budget?: number
  expectedValue?: number
  actualValue?: number
  dueDate?: string
  votes?: number
  comments?: number
  risk?: number
  pipelineRoute?: InnovationPipelineRoute
  studioSnapshot?: StudioSnapshot
}

export interface TechnologySignal {
  id: string
  title: string
  source: string
  signal: 'Emerging' | 'Growing' | 'Established' | 'Declining'
  relevance: number
  horizon: '0–1 year' | '1–3 years' | '3–5 years' | '5+ years'
  note: string
}

export interface StageGate {
  id: string
  stage: InnovationStage
  name: string
  complete: boolean
}

export interface InnovationCampaign {
  id: string
  title: string
  challenge: string
  active: boolean
  closesAt: string
  goal?: string
  audience?: 'Internal' | 'External' | 'Open'
  participantCount?: number
}

export type InnovationPipelineRoute = 'Strategic project' | 'Backlog' | 'Just do it'

export interface InnovationScenario {
  name: 'Balanced' | 'Fund top priorities' | 'Constrain spend'
  fundedCount: number
  backlogCount: number
  justDoItCount: number
  allocatedBudget: number
  averageScore: number
}

export interface RoadmapConflict {
  idea: InnovationIdea
  conflictsWith: InnovationIdea[]
  reason: string
}

export interface InnovationComment {
  id: string
  ideaId: string
  author: string
  text: string
  createdAt: string
}

export interface InnovationActivity {
  id: string
  entityType: 'idea' | 'campaign' | 'gate' | 'workflow'
  entityId: string
  action: string
  detail: string
  createdAt: string
}

export interface InnovationSubmission {
  id: string
  campaignId: string
  title: string
  description: string
  submitter: string
  source: 'Internal' | 'External' | 'Open'
  createdAt: string
  reviewed: boolean
}

export interface InnovationDependency {
  id: string
  fromIdeaId: string
  toIdeaId: string
  kind: 'blocks' | 'shares-resource' | 'depends-on'
  note: string
}

export interface InnovationWorkflowTemplate {
  id: string
  name: string
  description: string
  stages: InnovationStage[]
  gates: string[]
}

export interface FinancialCase {
  ideaId: string
  initialInvestment: number
  annualCashFlows: number[]
  discountRate: number
}

export interface StrategicGoal {
  id: string
  title: string
  description: string
  horizon: '0–1 year' | '1–3 years' | '3–5 years'
  target: number
  unit: string
  current: number
  owner: string
  ideaIds: string[]
}

export interface PortfolioMilestone {
  id: string
  title: string
  date: string
  owner: string
  ideaId?: string
  complete: boolean
}

export interface LocalResource {
  id: string
  name: string
  team: string
  capacity: number
  allocated: number
  period: string
}

export interface DecisionSession {
  id: string
  title: string
  date: string
  decision: 'Continue' | 'Adapt' | 'Stop' | 'Defer'
  rationale: string
  ideaIds: string[]
  participants: string[]
}

export interface PortfolioMetricSnapshot {
  id: string
  date: string
  ideaCount: number
  highPriorityCount: number
  weightedValue: number
  realizedValue: number
  campaignCount: number
}

export interface LocalParticipant {
  id: string
  name: string
  role: 'Owner' | 'Reviewer' | 'Contributor' | 'Sponsor'
  team: string
  active: boolean
}

export interface WhiteboardCapture {
  id: string
  title: string
  description: string
  source: string
  createdAt: string
  promoted: boolean
}

export interface IdeaLeaderboardEntry {
  ideaId: string
  title: string
  votes: number
  comments: number
  score: number
  engagement: number
}

export interface StageAgingResult {
  idea: InnovationIdea
  ageDays: number
  status: 'Healthy' | 'Watch' | 'Stalled'
}

export interface SubmissionCluster {
  theme: string
  submissions: InnovationSubmission[]
  overlap: string[]
}

export interface LocalScheduleTask {
  id: string
  title: string
  durationDays: number
  dependencyIds: string[]
  owner?: string
  startDate?: string
  endDate?: string
}

export interface CriticalPathResult {
  criticalTaskIds: string[]
  tasks: Array<{
    id: string
    title: string
    earliestStart: number
    earliestFinish: number
    latestStart: number
    latestFinish: number
    slackDays: number
  }>
  cycleDetected: boolean
}

export interface PortfolioSummary {
  ideaCount: number
  highPriorityCount: number
  weightedValue: number
  investedBudget: number
  realizedValue: number
  stageCounts: Record<InnovationStage, number>
}

export function calculatePortfolioSummary(ideas: readonly InnovationIdea[]): PortfolioSummary {
  const stageCounts: Record<InnovationStage, number> = {
    Discover: 0,
    Select: 0,
    Develop: 0,
    Validate: 0,
    Scale: 0,
  }
  let weightedValue = 0
  let investedBudget = 0
  let realizedValue = 0
  let highPriorityCount = 0

  for (const idea of ideas) {
    stageCounts[idea.stage] += 1
    if (innovationPriority(idea) === 'High') highPriorityCount += 1
    weightedValue += (idea.expectedValue ?? 0) * (innovationScore(idea) / 100)
    investedBudget += idea.budget ?? 0
    realizedValue += idea.actualValue ?? 0
  }

  return {
    ideaCount: ideas.length,
    highPriorityCount,
    weightedValue: Math.round(weightedValue),
    investedBudget: Math.round(investedBudget),
    realizedValue: Math.round(realizedValue),
    stageCounts,
  }
}

export function findDuplicateIdeas(
  ideas: readonly InnovationIdea[],
  minimumOverlap = 2,
): Array<[InnovationIdea, InnovationIdea, string[]]> {
  const pairs: Array<[InnovationIdea, InnovationIdea, string[]]> = []
  for (let left = 0; left < ideas.length; left += 1) {
    for (let right = left + 1; right < ideas.length; right += 1) {
      const leftTerms = ideaTerms(ideas[left])
      const rightTerms = ideaTerms(ideas[right])
      const overlap = [...leftTerms].filter((term) => rightTerms.has(term))
      if (overlap.length >= minimumOverlap) {
        pairs.push([ideas[left], ideas[right], overlap.slice(0, 5)])
      }
    }
  }
  return pairs
}

function ideaTerms(idea: InnovationIdea): Set<string> {
  const ignored = new Set(['from', 'with', 'that', 'this', 'into', 'and', 'the'])
  return new Set(
    `${idea.title} ${idea.description}`
      .toLowerCase()
      .split(/[^a-z0-9åäö]+/)
      .filter((term) => term.length >= 4 && !ignored.has(term)),
  )
}

export function innovationPriority(idea: InnovationIdea): InnovationPriority {
  const score = innovationScore(idea)
  if (score >= 72) return 'High'
  if (score >= 48) return 'Medium'
  return 'Low'
}

export function innovationScore(
  idea: Pick<InnovationIdea, 'impact' | 'feasibility' | 'strategicFit' | 'confidence'>,
): number {
  const impact = clampScore(idea.impact)
  const feasibility = clampScore(idea.feasibility)
  const strategicFit = clampScore(idea.strategicFit)
  const confidence = clampScore(idea.confidence)
  return Math.round(impact * 0.35 + feasibility * 0.25 + strategicFit * 0.25 + confidence * 0.15)
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(100, value))
}

export function recommendPipelineRoute(idea: InnovationIdea): InnovationPipelineRoute {
  if (idea.pipelineRoute) return idea.pipelineRoute
  const score = innovationScore(idea)
  const budget = Math.max(0, idea.budget ?? 0)
  const risk = clampScore(idea.risk ?? 35)
  if (score >= 72 && (budget >= 10000 || risk >= 55)) return 'Strategic project'
  if (score < 48 || budget === 0) return 'Backlog'
  return 'Just do it'
}

export function calculateInnovationScenario(
  ideas: readonly InnovationIdea[],
  name: InnovationScenario['name'],
): InnovationScenario {
  const ranked = rankInnovationIdeas(ideas)
  const limit =
    name === 'Fund top priorities'
      ? Math.ceil(ranked.length * 0.35)
      : name === 'Constrain spend'
        ? Math.ceil(ranked.length * 0.5)
        : Math.ceil(ranked.length * 0.65)
  const funded = ranked.slice(0, limit)
  const remaining = ranked.slice(limit)
  const justDoIt = remaining.filter((idea) => recommendPipelineRoute(idea) === 'Just do it')
  const fundedIds = new Set(funded.map((idea) => idea.id))
  const justDoItIds = new Set(justDoIt.map((idea) => idea.id))
  const backlog = remaining.filter((idea) => !fundedIds.has(idea.id) && !justDoItIds.has(idea.id))
  const allScoreInput = funded.length ? funded : ranked
  const averageScore =
    allScoreInput.length === 0
      ? 0
      : Math.round(
          allScoreInput.reduce((total, idea) => total + innovationScore(idea), 0) /
            allScoreInput.length,
        )

  return {
    name,
    fundedCount: funded.length,
    backlogCount: backlog.length,
    justDoItCount: justDoIt.length,
    allocatedBudget: funded.reduce((total, idea) => total + (idea.budget ?? 0), 0),
    averageScore,
  }
}

export function findRoadmapConflicts(ideas: readonly InnovationIdea[]): RoadmapConflict[] {
  const conflicts: RoadmapConflict[] = []
  for (let left = 0; left < ideas.length; left += 1) {
    const terms = ideaTerms(ideas[left])
    const conflictsWith: InnovationIdea[] = []
    for (let right = left + 1; right < ideas.length; right += 1) {
      const overlap = [...terms].filter((term) => ideaTerms(ideas[right]).has(term))
      if (overlap.length >= 3) conflictsWith.push(ideas[right])
    }
    if (conflictsWith.length > 0) {
      conflicts.push({
        idea: ideas[left],
        conflictsWith,
        reason: 'Shared problem terms indicate a possible resource or scope conflict',
      })
    }
  }
  return conflicts
}

export function calculateNetPresentValue(financialCase: FinancialCase): number {
  const rate = clampScore(financialCase.discountRate) / 100
  const presentValue = financialCase.annualCashFlows.reduce(
    (total, cashFlow, index) => total + cashFlow / Math.pow(1 + rate, index + 1),
    0,
  )
  return presentValue - Math.max(0, financialCase.initialInvestment)
}

export function calculateReturnOnInvestment(financialCase: FinancialCase): number {
  const investment = Math.max(0, financialCase.initialInvestment)
  if (investment === 0) return 0
  const benefit = financialCase.annualCashFlows.reduce((total, cashFlow) => total + cashFlow, 0)
  return ((benefit - investment) / investment) * 100
}

export function calculatePaybackPeriod(financialCase: FinancialCase): number | null {
  const investment = Math.max(0, financialCase.initialInvestment)
  if (investment === 0) return 0
  let cumulative = 0
  for (let index = 0; index < financialCase.annualCashFlows.length; index += 1) {
    const cashFlow = financialCase.annualCashFlows[index]
    if (cashFlow <= 0) continue
    const previous = cumulative
    cumulative += cashFlow
    if (cumulative >= investment) {
      return index + (investment - previous) / cashFlow
    }
  }
  return null
}

export function getInnovationActivityFeed(
  activities: readonly InnovationActivity[],
  limit = 30,
): InnovationActivity[] {
  return [...activities]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, Math.max(0, limit))
}

export function calculateGoalProgress(goal: StrategicGoal): number {
  if (!Number.isFinite(goal.target) || goal.target <= 0) return 0
  return Math.round(Math.max(0, Math.min(100, (goal.current / goal.target) * 100)))
}

export function calculateResourceUtilization(resource: LocalResource): number {
  if (!Number.isFinite(resource.capacity) || resource.capacity <= 0) return 0
  return Math.round((resource.allocated / resource.capacity) * 100)
}

export function clusterSubmissions(
  submissions: readonly InnovationSubmission[],
): SubmissionCluster[] {
  const clusters: SubmissionCluster[] = []
  for (const submission of submissions) {
    const terms = ideaTerms({
      id: submission.id,
      title: submission.title,
      description: submission.description,
      category: '',
      impact: 0,
      feasibility: 0,
      strategicFit: 0,
      confidence: 0,
      owner: submission.submitter,
      stage: 'Discover',
      createdAt: submission.createdAt,
      updatedAt: submission.createdAt,
    })
    let cluster = clusters.find((candidate) =>
      [...terms].some((term) => candidate.overlap.includes(term)),
    )
    if (!cluster) {
      cluster = { theme: submission.title, submissions: [], overlap: [...terms].slice(0, 8) }
      clusters.push(cluster)
    }
    cluster.submissions.push(submission)
  }
  return clusters
}

export function createPortfolioSnapshot(
  ideas: readonly InnovationIdea[],
  campaigns: readonly InnovationCampaign[],
): PortfolioMetricSnapshot {
  const summary = calculatePortfolioSummary(ideas)
  return {
    id: `snapshot-${Date.now()}`,
    date: new Date().toISOString().slice(0, 10),
    ideaCount: summary.ideaCount,
    highPriorityCount: summary.highPriorityCount,
    weightedValue: summary.weightedValue,
    realizedValue: summary.realizedValue,
    campaignCount: campaigns.length,
  }
}

export function getIdeaLeaderboard(ideas: readonly InnovationIdea[]): IdeaLeaderboardEntry[] {
  return ideas
    .map((idea) => {
      const votes = Math.max(0, idea.votes ?? 0)
      const comments = Math.max(0, idea.comments ?? 0)
      const score = innovationScore(idea)
      return {
        ideaId: idea.id,
        title: idea.title,
        votes,
        comments,
        score,
        engagement: votes * 3 + comments * 2 + score,
      }
    })
    .sort(
      (left, right) =>
        right.engagement - left.engagement ||
        right.score - left.score ||
        left.title.localeCompare(right.title, 'sv'),
    )
}

export function calculateStageAging(
  ideas: readonly InnovationIdea[],
  now = new Date(),
): StageAgingResult[] {
  return ideas.map((idea) => {
    const updated = new Date(idea.updatedAt)
    const ageDays = Number.isFinite(updated.getTime())
      ? Math.max(0, Math.floor((now.getTime() - updated.getTime()) / 86400000))
      : 0
    const status: StageAgingResult['status'] =
      ageDays >= 90 ? 'Stalled' : ageDays >= 45 ? 'Watch' : 'Healthy'
    return { idea, ageDays, status }
  })
}

export function getOvercapacityResources(resources: readonly LocalResource[]): LocalResource[] {
  return resources.filter((resource) => calculateResourceUtilization(resource) > 100)
}

export function getOverdueMilestones(
  milestones: readonly PortfolioMilestone[],
  today = new Date(),
): PortfolioMilestone[] {
  const todayKey = today.toISOString().slice(0, 10)
  return milestones.filter((milestone) => !milestone.complete && milestone.date < todayKey)
}

export function calculateCriticalPath(tasks: readonly LocalScheduleTask[]): CriticalPathResult {
  const byId = new Map(tasks.map((task) => [task.id, task]))
  const earliestStart = new Map<string, number>()
  const earliestFinish = new Map<string, number>()
  const visiting = new Set<string>()
  const visited = new Set<string>()
  let cycleDetected = false

  function forward(task: LocalScheduleTask): number {
    if (earliestFinish.has(task.id)) return earliestFinish.get(task.id) ?? 0
    if (visiting.has(task.id)) {
      cycleDetected = true
      return 0
    }
    visiting.add(task.id)
    let start = 0
    for (const dependencyId of task.dependencyIds) {
      const dependency = byId.get(dependencyId)
      if (dependency) start = Math.max(start, forward(dependency))
    }
    visiting.delete(task.id)
    visited.add(task.id)
    const duration = Math.max(0, task.durationDays)
    earliestStart.set(task.id, start)
    earliestFinish.set(task.id, start + duration)
    return start + duration
  }

  for (const task of tasks) forward(task)
  const projectFinish = Math.max(0, ...earliestFinish.values())
  const latestFinish = new Map<string, number>()
  const latestStart = new Map<string, number>()
  const successors = new Map<string, string[]>()
  for (const task of tasks) {
    for (const dependencyId of task.dependencyIds) {
      if (byId.has(dependencyId)) {
        successors.set(dependencyId, [...(successors.get(dependencyId) ?? []), task.id])
      }
    }
  }

  function backward(task: LocalScheduleTask) {
    if (latestFinish.has(task.id)) return
    const following = successors.get(task.id) ?? []
    const finish =
      following.length === 0
        ? projectFinish
        : Math.min(...following.map((successorId) => latestStart.get(successorId) ?? projectFinish))
    const duration = Math.max(0, task.durationDays)
    latestFinish.set(task.id, finish)
    latestStart.set(task.id, finish - duration)
  }

  const remaining = new Set(tasks.map((task) => task.id))
  let guard = tasks.length + 1
  while (remaining.size > 0 && guard > 0) {
    guard -= 1
    for (const task of tasks) {
      if (!remaining.has(task.id)) continue
      const following = successors.get(task.id) ?? []
      if (following.every((successorId) => latestStart.has(successorId))) {
        backward(task)
        remaining.delete(task.id)
      }
    }
  }

  const resultTasks = tasks.map((task) => {
    const es = earliestStart.get(task.id) ?? 0
    const ef = earliestFinish.get(task.id) ?? es
    const lf = latestFinish.get(task.id) ?? projectFinish
    const ls = latestStart.get(task.id) ?? lf - Math.max(0, task.durationDays)
    return {
      id: task.id,
      title: task.title,
      earliestStart: es,
      earliestFinish: ef,
      latestStart: ls,
      latestFinish: lf,
      slackDays: Math.max(0, ls - es),
    }
  })

  return {
    criticalTaskIds: resultTasks.filter((task) => task.slackDays === 0).map((task) => task.id),
    tasks: resultTasks,
    cycleDetected,
  }
}

export function defaultInnovationWorkflowTemplates(): InnovationWorkflowTemplate[] {
  return [
    {
      id: 'quick-win',
      name: 'Quick win',
      description: 'Low-risk execution for ideas that can deliver in a short cycle.',
      stages: ['Discover', 'Select', 'Validate', 'Scale'],
      gates: ['Problem evidence', 'Owner assigned', 'Evidence result', 'Scale owner'],
    },
    {
      id: 'strategic-program',
      name: 'Strategic program',
      description: 'Full evidence, funding and stage-gate discipline for complex initiatives.',
      stages: ['Discover', 'Select', 'Develop', 'Validate', 'Scale'],
      gates: ['Stakeholder need', 'Risk review', 'Prototype', 'Customer feedback', 'ROI case'],
    },
    {
      id: 'research-experiment',
      name: 'Research experiment',
      description: 'A learning-first workflow that stops early unless evidence grows.',
      stages: ['Discover', 'Develop', 'Validate'],
      gates: ['Initial idea', 'Success metric', 'Decision review'],
    },
  ]
}

export function rankInnovationIdeas(ideas: readonly InnovationIdea[]): InnovationIdea[] {
  return [...ideas].sort((left, right) => {
    const scoreDifference = innovationScore(right) - innovationScore(left)
    if (scoreDifference !== 0) return scoreDifference
    return right.updatedAt.localeCompare(left.updatedAt)
  })
}

export const innovationStages: readonly InnovationStage[] = [
  'Discover',
  'Select',
  'Develop',
  'Validate',
  'Scale',
]

export function nextInnovationStage(stage: InnovationStage): InnovationStage {
  const index = innovationStages.indexOf(stage)
  return innovationStages[Math.min(index + 1, innovationStages.length - 1)]
}

export function defaultStageGates(stage: InnovationStage): StageGate[] {
  const gates: Record<InnovationStage, string[]> = {
    Discover: ['Problem evidence', 'Stakeholder need', 'Initial idea'],
    Select: ['Value hypothesis', 'Risk review', 'Resource fit'],
    Develop: ['Prototype', 'Success metric', 'Owner assigned'],
    Validate: ['Evidence result', 'Customer feedback', 'Decision review'],
    Scale: ['Implementation plan', 'ROI case', 'Scale owner'],
  }
  return gates[stage].map((name, index) => ({
    id: `${stage}-${index}`,
    stage,
    name,
    complete: false,
  }))
}
