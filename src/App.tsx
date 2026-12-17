import {
  Fragment,
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import * as Dialog from '@radix-ui/react-dialog'
import Papa from 'papaparse'
import * as XLSX from '@e965/xlsx'
import {
  Activity,
  ArrowDownAZ,
  BarChart3,
  Check,
  CircleHelp,
  Clipboard,
  Clock3,
  Columns3,
  Download,
  FileText,
  Grid2X2,
  LayoutDashboard,
  Moon,
  MoreHorizontal,
  Pencil,
  Plus,
  Redo2,
  Rows3,
  Search,
  Save,
  Sigma,
  Sun,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react'
import './i18n'
import './App.css'
import i18n from './i18n'
import {
  inferColumnType,
  useWorkbookStore,
  type SheetColumn,
  type SheetRow,
  type WorksheetSnapshot,
} from './store/workbook'
import { isWorkbookDocument, isWorkbookSnapshot } from './utils/workbookValidation'
import { statsWorker } from './workers/client'
import { AutosaveConflictError, deleteAutosave, loadAutosave, saveAutosave } from './utils/projects'
import { workbookDocument } from './store/workbook'
import { LocalBackupPanel } from './components/LocalBackupPanel'
import { OfflineStatus } from './components/OfflineStatus'
import { VerificationEvidence } from './components/VerificationEvidence'
import { hasPendingLocalWrites } from './utils/coordinatedLocalStorage'
import { failedLocalDraft, useCoordinatedLocalAutosave } from './utils/useCoordinatedLocalAutosave'
import {
  protectStorageKey,
  storageFailures,
  useStorageFailures,
  writeLocalStorage,
} from './utils/localStorageStatus'
import { filterRowIndexes } from './utils/filterRows'
import { parseClipboardTsv, selectionBounds, selectionToTsv } from './utils/worksheetSelection'
import type { DescriptiveSummary } from './stats/descriptive'
import type { ReportSection } from './dialogs/ReportBuilderDialog'
import {
  defaultReportSettings,
  isReportSettings,
  reportSettingsStorageKey,
  type ReportSettings,
} from './utils/reportSettings'
import { MacroDialog } from './dialogs/MacroDialog'
import { DecisionGuideDialog } from './dialogs/DecisionGuideDialog'
import {
  addMacro,
  deleteMacro,
  isMacroRecording,
  loadMacros,
  macroStorageKey,
  type MacroAction,
  type MacroRecording,
} from './utils/macros'
import { verificationDescription, verificationRecords } from './stats/verification'
import {
  fingerprintSource,
  incompatibleComparisonReason,
  type AnalysisSourceSnapshot,
  type AnalysisRecord,
} from './stats/analysisComparison'
import type { OneSampleTResult } from './stats/oneSampleT'
import type { TwoSampleTResult } from './stats/twoSampleT'
import type { PairedTResult } from './stats/pairedT'
import type { EquivalenceResult } from './stats/equivalence'
import type { RyanJoinerResult } from './stats/ryanJoiner'
import type { LogisticRegressionResult } from './stats/logisticRegression'
import type { PoissonRegressionResult } from './stats/poissonRegression'
import type { PcaResult, KMeansResult } from './stats/multivariate'
import type {
  FactorAnalysisResult,
  HierarchicalCluster,
  LinearDiscriminantResult,
} from './stats/multivariateExtended'
import type { CoxRegressionResult } from './stats/coxRegression'
import type { OrdinalRegressionResult } from './stats/ordinalRegression'
import type { AncovaResult } from './stats/ancova'
import type { ManovaResult } from './stats/manova'
import type { NestedAnovaResult } from './stats/nestedAnova'
import { NestedAnovaDialog } from './dialogs/NestedAnovaDialog'
import { ManovaDialog } from './dialogs/ManovaDialog'
import { AncovaDialog } from './dialogs/AncovaDialog'
import { OrdinalRegressionDialog } from './dialogs/OrdinalRegressionDialog'
import { CoxRegressionDialog } from './dialogs/CoxRegressionDialog'
import { RyanJoinerDialog } from './dialogs/RyanJoinerDialog'
import { GeneralizedRegressionDialog } from './dialogs/GeneralizedRegressionDialog'
import { MultivariateDialog } from './dialogs/MultivariateDialog'
import { EquivalenceDialog } from './dialogs/EquivalenceDialog'
import type { OneProportionResult } from './stats/oneProportion'
import type { TwoProportionsResult } from './stats/twoProportions'
import type { CorrelationResult } from './stats/correlation'
import type { OneSamplePoissonRateResult } from './stats/oneSamplePoissonRate'
import type { OneSampleZResult } from './stats/oneSampleZ'
import type { NormalKsResult } from './stats/normalKs'
import type { AndersonDarlingNormalResult } from './stats/normalAndersonDarling'
import type { PoissonGoodnessOfFitResult } from './stats/poissonGoodnessOfFit'
import type { ChiSquareIndependenceResult } from './stats/chiSquare'
import type { ChiSquareGoodnessOfFitResult } from './stats/chiSquareGoodnessOfFit'
import type { CategoryProbability } from './stats/chiSquareGoodnessOfFit'
import type { FisherExactResult } from './stats/fisherExact'
import type {
  ProcessCapabilityResult,
  NonNormalProcessCapabilityResult,
} from './stats/processCapability'
import type { BinomialCapabilityResult, PoissonCapabilityResult } from './stats/attributeCapability'
import type { ControlChartSignal, ImrControlChartResult, ImrRuleSet } from './stats/imrControlChart'
import { englishLegacyGraph, type GraphModel, type GraphTrace } from './charts/graphData'
import { powerCurveGraph, survivalGraph, timeSeriesGraph } from './charts/analysisGraphs'
import type { GageRrResult } from './quality/gageRr'
import type { ExpandedGageRrResult } from './quality/expandedGageRr'
import type {
  GageLinearityResult,
  GageRunChartResult,
  NestedGageRrResult,
  Type1GageResult,
} from './quality/gageStudy'
import type { SubgroupChartKind, SubgroupControlChartResult } from './quality/subgroupControlChart'
import type {
  AdvancedControlChartResult,
  AttributeControlChartKind,
  ZMrControlChartResult,
} from './quality/advancedControlCharts'
import type { AttributeAgreementResult } from './quality/attributeAgreement'
import type { TwoSampleZResult } from './stats/twoSampleZ'
import type { TwoSamplePoissonRateResult } from './stats/twoSamplePoissonRate'
import type { VarianceComparisonResult } from './stats/compareVariances'
import type { OneWayAnovaResult } from './stats/oneWayAnova'
import type { TwoWayAnovaResult } from './stats/twoWayAnova'
import type { GeneralLinearModelResult } from './stats/generalLinearModel'
import type { TwoLevelFactorialAnalysis } from './doe/twoLevelFactorial'
import { createTwoLevelFactorial } from './doe/twoLevelFactorial'
import type { FractionalFactorialAnalysis } from './doe/fractionalFactorialAnalysis'
import type { ResponseSurfaceResult } from './doe/responseSurface'
import { ResponseSurfaceDialog } from './dialogs/ResponseSurfaceDialog'
import type { LinearRegressionResult } from './stats/linearRegression'
import type { RegressionModelCandidate } from './stats/regressionModel'
import type { RegressionDiagnosticsResult } from './stats/regressionDiagnostics'
import type { ContingencyTableResult } from './stats/contingencyTables'
import type { KaplanMeierResult } from './stats/survival'
import type { ParametricSurvivalResult } from './stats/parametricSurvival'
import type {
  AcceleratedLifeResult,
  CensoringSummary,
  MultiGroupLogRankResult,
} from './stats/survivalExtended'
import type { TimeSeriesOptions, TimeSeriesResult } from './stats/timeSeries'
import type { PowerRequest, PowerResult, PowerTest } from './stats/power'
import { LinearRegressionDialog } from './dialogs/LinearRegressionDialog'
import { SurvivalDialog } from './dialogs/SurvivalDialog'
import { TimeSeriesDialog } from './dialogs/TimeSeriesDialog'
import { PowerDialog } from './dialogs/PowerDialog'
import { FlowchartEditor } from './diagrams/FlowchartEditor'
import type { CreativeTemplateKind } from './diagrams/creativeTemplates'
import type { NonparametricResult, NonparametricRequest } from './dialogs/NonparametricDialog'
import type { ResamplingRequest, ResamplingResult } from './dialogs/ResamplingDialog'
import { OneSampleTDialog } from './dialogs/OneSampleTDialog'
import { DataOperationsDialog, type DataOperationResult } from './dialogs/DataOperationsDialog'
import { MissingDataDialog } from './dialogs/MissingDataDialog'
import { ColumnFormulaDialog } from './dialogs/ColumnFormulaDialog'
import { type CalculatedColumn } from './utils/columnFormula'
import { getCellAddress, resolveCellFormula } from './utils/cellFormula'
import { TwoSampleTDialog } from './dialogs/TwoSampleTDialog'
import { PairedTDialog } from './dialogs/PairedTDialog'
import { OneProportionDialog } from './dialogs/OneProportionDialog'
import { TwoProportionsDialog } from './dialogs/TwoProportionsDialog'
import { CorrelationDialog } from './dialogs/CorrelationDialog'
import { OneSamplePoissonRateDialog } from './dialogs/OneSamplePoissonRateDialog'
import { OneSampleZDialog } from './dialogs/OneSampleZDialog'
import { NormalKSDialog } from './dialogs/NormalKSDialog'
import { AndersonDarlingDialog } from './dialogs/AndersonDarlingDialog'
import { PoissonGoodnessOfFitDialog } from './dialogs/PoissonGoodnessOfFitDialog'
import { ChiSquareDialog } from './dialogs/ChiSquareDialog'
import { ChiSquareGoodnessOfFitDialog } from './dialogs/ChiSquareGoodnessOfFitDialog'
import { FisherExactDialog } from './dialogs/FisherExactDialog'
import { ProcessCapabilityDialog } from './dialogs/ProcessCapabilityDialog'
import { ImrControlChartDialog } from './dialogs/ImrControlChartDialog'
import { ImrControlCharts } from './charts/ImrControlCharts'
import { GraphPlot } from './charts/GraphPlot'
import { GraphDialog, type GraphSelection } from './dialogs/GraphDialog'
import {
  DashboardDialog,
  type DashboardBlock,
  type DashboardGraphSource,
} from './dialogs/DashboardDialog'
import { AcceptanceSamplingDialog } from './dialogs/AcceptanceSamplingDialog'
import { GageRrDialog, type GageRrRequest } from './dialogs/GageRrDialog'
import { GageStudyDialog, type GageStudyRequest } from './dialogs/GageStudyDialog'
import { SubgroupControlChartDialog } from './dialogs/SubgroupControlChartDialog'
import {
  AdvancedControlChartDialog,
  type AdvancedControlChartRequest,
} from './dialogs/AdvancedControlChartDialog'
import {
  AttributeAgreementDialog,
  type AttributeAgreementRequest,
} from './dialogs/AttributeAgreementDialog'
import { SubgroupControlCharts } from './charts/SubgroupControlCharts'
import { TwoSampleZDialog } from './dialogs/TwoSampleZDialog'
import { TwoSamplePoissonRateDialog } from './dialogs/TwoSamplePoissonRateDialog'
import { CompareVariancesDialog } from './dialogs/CompareVariancesDialog'
import { OneWayAnovaDialog } from './dialogs/OneWayAnovaDialog'
import { TwoWayAnovaDialog } from './dialogs/TwoWayAnovaDialog'
import { GeneralLinearModelDialog } from './dialogs/GeneralLinearModelDialog'
import { NonparametricDialog } from './dialogs/NonparametricDialog'
import { ResamplingDialog } from './dialogs/ResamplingDialog'
import { SampleDataDialog } from './dialogs/SampleDataDialog'
import { sampleDatasets } from './utils/sampleDatasets'
import { HomePage } from './components/HomePage'
import {
  TwoLevelFactorialDialog,
  type TwoLevelFactorialRequest,
} from './dialogs/TwoLevelFactorialDialog'

const LazyReportBuilderDialog = lazy(() =>
  import('./dialogs/ReportBuilderDialog').then(({ ReportBuilderDialog }) => ({
    default: ReportBuilderDialog,
  })),
)
const LazyQualityStudioDialog = lazy(() =>
  import('./dialogs/QualityStudioDialog').then(({ QualityStudioDialog }) => ({
    default: QualityStudioDialog,
  })),
)
const LazyInnovationPortfolioDialog = lazy(() =>
  import('./dialogs/InnovationPortfolioDialog').then(({ InnovationPortfolioDialog }) => ({
    default: InnovationPortfolioDialog,
  })),
)
const LazyInnovationWorkbenchDialog = lazy(() =>
  import('./dialogs/InnovationWorkbenchDialog').then(({ InnovationWorkbenchDialog }) => ({
    default: InnovationWorkbenchDialog,
  })),
)
const LazyStickyBoardDialog = lazy(() =>
  import('./dialogs/StickyBoardDialog').then(({ StickyBoardDialog }) => ({
    default: StickyBoardDialog,
  })),
)

const menuKeys = [
  'file',
  'edit',
  'data',
  'calculate',
  'statistics',
  'graphs',
  'quality',
  'creativeTools',
  'editor',
  'tools',
  'window',
  'help',
] as const
const menuContent: Record<string, string[]> = {
  file: [
    'newProject',
    'sampleDatasets',
    'openProject',
    'saveProject',
    'importData',
    'exportCsv',
    'deleteProject',
  ],
  edit: ['undo', 'redo', 'copySession'],
  data: [
    'sortAscending',
    'sortDescending',
    'deleteActiveRow',
    'deleteActiveColumn',
    'replaceMissing',
    'missingData',
    'addRow',
    'addColumn',
    'dataOperations',
  ],
  calculate: ['descriptiveStatistics', 'standardizeColumn', 'columnCalculator'],
  statistics: [
    'oneSampleT',
    'oneSampleZ',
    'twoSampleZ',
    'twoSampleT',
    'pairedT',
    'equivalenceTest',
    'oneProportion',
    'twoProportions',
    'correlation',
    'oneSamplePoissonRate',
    'twoSamplePoissonRate',
    'compareVariances',
    'oneWayAnova',
    'twoWayAnova',
    'generalLinearModel',
    'ancova',
    'manova',
    'nestedAnova',
    'twoLevelFactorial',
    'responseSurface',
    'linearRegression',
    'generalizedRegression',
    'ordinalRegression',
    'multivariateAnalysis',
    'survivalAnalysis',
    'coxRegression',
    'timeSeriesAnalysis',
    'powerSampleSize',
    'nonparametricTests',
    'resamplingTests',
    'normalAD',
    'ryanJoiner',
    'poissonGOF',
    'normalKS',
    'chiSquare',
    'chiSquareUniform',
    'fisherExact',
    'processCapability',
  ],
  graphs: ['imrControlChart', 'chartBuilder', 'dashboard'],
  quality: [
    'qualityStudio',
    'acceptanceSampling',
    'gageRr',
    'gageStudy',
    'attributeAgreement',
    'subgroupControlChart',
    'advancedControlCharts',
  ],
  creativeTools: [
    'innovationPortfolio',
    'innovationWorkbench',
    'stickyBoard',
    'fishboneTool',
    'manMachinesTool',
    'ctoTool',
    'mindMapTool',
    'ideaMapTool',
    '4sTool',
    '8pTool',
  ],
  editor: ['flowchartEditor'],
  tools: ['settings', 'macros', 'decisionGuide'],
  window: ['worksheetWindow', 'sessionWindow'],
  help: ['aboutMeanStat', 'analysisStatus'],
}
const actionLabelKeys: Record<string, string> = {
  newProject: 'newProject',
  deleteProject: 'deleteProject',
  openProject: 'openProject',
  saveProject: 'saveProject',
  importData: 'importData',
  exportCsv: 'export',
  copySession: 'copySession',
  undo: 'undo',
  redo: 'redo',
  descriptiveStatistics: 'descriptiveStatistics',
  columnCalculator: 'columnCalculator',
  settings: 'settings',
  macros: 'macros',
  decisionGuide: 'decisionGuide',
  worksheetWindow: 'worksheetWindow',
  sessionWindow: 'sessionWindow',
  aboutMeanStat: 'aboutMeanStat',
  analysisStatus: 'analysisStatus',
  sortAscending: 'sortAscending',
  sortDescending: 'sortDescending',
  deleteActiveRow: 'deleteActiveRow',
  deleteActiveColumn: 'deleteActiveColumn',
  replaceMissing: 'replaceMissing',
  missingData: 'missingData',
  addRow: 'addRow',
  addColumn: 'addColumn',
  dataOperations: 'dataOperations',
  standardizeColumn: 'standardizeColumn',
  oneSampleT: 'oneSampleT',
  oneSampleZ: 'oneSampleZ',
  twoSampleZ: 'twoSampleZ',
  twoSampleT: 'twoSampleT',
  pairedT: 'pairedT',
  equivalenceTest: 'equivalenceTest',
  oneProportion: 'oneProportion',
  twoProportions: 'twoProportions',
  correlation: 'correlation',
  oneSamplePoissonRate: 'oneSamplePoissonRate',
  twoSamplePoissonRate: 'twoSamplePoissonRate',
  compareVariances: 'compareVariances',
  oneWayAnova: 'oneWayAnova',
  twoWayAnova: 'twoWayAnova',
  generalLinearModel: 'generalLinearModel',
  manova: 'manova',
  nestedAnova: 'nestedAnova',
  twoLevelFactorial: 'twoLevelFactorial',
  responseSurface: 'responseSurface',
  linearRegression: 'linearRegression',
  generalizedRegression: 'generalizedRegression',
  ordinalRegression: 'ordinalRegression',
  ancova: 'ancova',
  multivariateAnalysis: 'multivariateAnalysis',
  survivalAnalysis: 'survivalAnalysis',
  coxRegression: 'coxRegression',
  timeSeriesAnalysis: 'timeSeriesAnalysis',
  powerSampleSize: 'powerSampleSize',
  flowchartEditor: 'flowchartEditor',
  innovationPortfolio: 'innovationPortfolio',
  innovationWorkbench: 'innovationWorkbench',
  stickyBoard: 'stickyBoard',
  fishboneTool: 'fishboneTool',
  manMachinesTool: 'manMachinesTool',
  ctoTool: 'ctoTool',
  mindMapTool: 'mindMapTool',
  ideaMapTool: 'ideaMapTool',
  '4sTool': '4sTool',
  '8pTool': '8pTool',
  nonparametricTests: 'nonparametricTests',
  resamplingTests: 'resamplingTests',
  normalKS: 'normalKS',
  normalAD: 'normalAD',
  ryanJoiner: 'ryanJoiner',
  poissonGOF: 'poissonGOF',
  chiSquare: 'chiSquare',
  chiSquareUniform: 'chiSquareUniform',
  fisherExact: 'fisherExact',
  processCapability: 'processCapability',
  imrControlChart: 'imrControlChart',
  chartBuilder: 'chartBuilder',
  dashboard: 'dashboard',
  qualityStudio: 'qualityStudio',
  acceptanceSampling: 'acceptanceSampling',
  gageRr: 'gageRr',
  gageStudy: 'gageStudy',
  attributeAgreement: 'attributeAgreement',
  subgroupControlChart: 'subgroupControlChart',
  advancedControlCharts: 'advancedControlCharts',
}

interface SessionResult {
  title: string
  columnName: string
  summary?: DescriptiveSummary
  oneSampleT?: OneSampleTResult
  oneSampleZ?: OneSampleZResult
  normalKS?: NormalKsResult
  normalAD?: AndersonDarlingNormalResult
  ryanJoiner?: RyanJoinerResult
  logisticRegression?: LogisticRegressionResult
  poissonRegression?: PoissonRegressionResult
  ordinalRegression?: OrdinalRegressionResult
  ancova?: AncovaResult
  manova?: ManovaResult
  nestedAnova?: NestedAnovaResult
  pca?: PcaResult
  kMeans?: KMeansResult
  factorAnalysis?: FactorAnalysisResult
  hierarchicalClusters?: HierarchicalCluster[]
  linearDiscriminant?: LinearDiscriminantResult
  cronbachAlpha?: number
  coxRegression?: CoxRegressionResult
  poissonGoodnessOfFit?: PoissonGoodnessOfFitResult
  chiSquare?: ChiSquareIndependenceResult
  chiSquareGoodnessOfFit?: ChiSquareGoodnessOfFitResult
  contingencyTable?: ContingencyTableResult
  fisherExact?: FisherExactResult
  processCapability?:
    | ProcessCapabilityResult
    | NonNormalProcessCapabilityResult
    | BinomialCapabilityResult
    | PoissonCapabilityResult
  imrControlChart?: ImrControlChartResult
  graph?: GraphModel
  additionalGraphs?: GraphModel[]
  gageRr?: GageRrResult
  gageRrDesign?: 'crossed' | 'destructive'
  expandedGageRr?: ExpandedGageRrResult
  type1Gage?: Type1GageResult
  gageLinearity?: GageLinearityResult
  gageRunChart?: GageRunChartResult
  nestedGageRr?: NestedGageRrResult
  subgroupControlChart?: SubgroupControlChartResult
  advancedControlChart?: AdvancedControlChartResult
  attributeAgreement?: AttributeAgreementResult
  twoSampleZ?: TwoSampleZResult
  twoSampleT?: TwoSampleTResult
  pairedT?: PairedTResult
  equivalence?: EquivalenceResult
  oneProportion?: OneProportionResult
  twoProportions?: TwoProportionsResult
  correlation?: CorrelationResult
  oneSamplePoissonRate?: OneSamplePoissonRateResult
  twoSamplePoissonRate?: TwoSamplePoissonRateResult
  varianceComparison?: VarianceComparisonResult
  oneWayAnova?: OneWayAnovaResult
  twoWayAnova?: TwoWayAnovaResult
  generalLinearModel?: GeneralLinearModelResult
  nonparametric?: NonparametricResult
  resampling?: ResamplingResult
  twoLevelFactorial?: TwoLevelFactorialAnalysis
  fractionalDoeAnalysis?: FractionalFactorialAnalysis
  responseSurface?: ResponseSurfaceResult
  advancedDoe?: { name: string; runCount: number; factorCount: number }
  fractionalDoe?: {
    factorCount: number
    fractionLevel: number
    standardRuns: number
    resolution: number
    generators: string[]
    definingRelation: string[]
    aliases: string[]
  }
  linearRegression?: LinearRegressionResult
  regressionCandidates?: RegressionModelCandidate[]
  regressionDiagnostics?: RegressionDiagnosticsResult
  survival?: KaplanMeierResult
  parametricSurvival?: ParametricSurvivalResult
  censoringSummary?: CensoringSummary
  multiGroupLogRank?: MultiGroupLogRankResult
  acceleratedLife?: AcceleratedLifeResult
  timeSeries?: TimeSeriesResult
  power?: PowerResult
  powerGraph?: GraphModel
  survivalGraph?: GraphModel
  timeSeriesGraph?: GraphModel
  createdAt: Date
}

const legacyAnalysisTitles: Record<string, readonly [keyof SessionResult, string]> = {
  'Beskrivande statistik': ['summary', 'Descriptive statistics'],
  'Icke-parametriskt test': ['nonparametric', 'Nonparametric test'],
  Resamplingstest: ['resampling', 'Resampling analysis'],
  '1-urvals t-test': ['oneSampleT', 'One-sample t-test'],
  '1-urvals Z-test': ['oneSampleZ', 'One-sample Z-test'],
  '2-urvals Z-test': ['twoSampleZ', 'Two-sample Z-test'],
  'Kolmogorov-Smirnov mot normal': ['normalKS', 'Kolmogorov-Smirnov normality test'],
  'I-MR-styrdiagram': ['imrControlChart', 'I-MR control chart'],
  'Xbar-R-styrdiagram': ['subgroupControlChart', 'Xbar-R control chart'],
  'Xbar-S-styrdiagram': ['subgroupControlChart', 'Xbar-S control chart'],
  'P-diagram': ['advancedControlChart', 'P chart'],
  'P′-diagram (Laney)': ['advancedControlChart', 'P′ chart (Laney)'],
  'NP-diagram': ['advancedControlChart', 'NP chart'],
  'C-diagram': ['advancedControlChart', 'C chart'],
  'U-diagram': ['advancedControlChart', 'U chart'],
  'U′-diagram (Laney)': ['advancedControlChart', 'U′ chart (Laney)'],
  'Fishers exakta test': ['fisherExact', "Fisher's exact test"],
  '2-urvals t-test (Welch)': ['twoSampleT', 'Two-sample t-test (Welch)'],
  'Parat t-test': ['pairedT', 'Paired t-test'],
  'Korrelation och kovarians': ['correlation', 'Correlation and covariance'],
  '1-urvals Poisson-hastighet': ['oneSamplePoissonRate', 'One-sample Poisson rate'],
  '2-urvals Poisson-hastighet': ['twoSamplePoissonRate', 'Two-sample Poisson rate'],
  Attributöverensstämmelse: ['attributeAgreement', 'Attribute Agreement Analysis'],
  'Envägs-ANOVA': ['oneWayAnova', 'One-way ANOVA'],
  'Tvåvägs-ANOVA': ['twoWayAnova', 'Two-way ANOVA'],
  'Multipel linjär regression': ['linearRegression', 'Multiple linear regression'],
  Överlevnadsanalys: ['survival', 'Survival analysis'],
  Tidsserieanalys: ['timeSeries', 'Time-series analysis'],
  'Power och stickprovsstorlek': ['power', 'Power and sample size'],
  '2-nivåers faktorförsök': ['twoLevelFactorial', 'Two-level factorial DOE'],
}

function sessionTitle(result: SessionResult): string {
  const legacy = Object.prototype.hasOwnProperty.call(legacyAnalysisTitles, result.title)
    ? legacyAnalysisTitles[result.title]
    : undefined
  if (legacy && result[legacy[0]]) return legacy[1]
  if (result.graph?.title === result.title) return englishLegacyGraph(result.graph).title
  return result.title
}

interface AppCommand {
  action: string
  group: string
  label: string
  keywords: string
  disabled: boolean
}

const commandSearchTerms: Record<string, string> = {
  oneSampleT: 't test t-test medelvärde one sample mean inferens',
  oneSampleZ: 'z test z-test medelvärde one sample mean inferens',
  twoSampleT: 'welch t-test två grupper compare means',
  twoSampleZ: 'z-test två grupper compare means',
  pairedT: 'paired parat t-test före efter repeated measures',
  equivalenceTest: 'tost equivalence ekvivalens bioequivalence',
  oneProportion: 'proportion andel binomial rate',
  twoProportions: 'proportion andel binomial compare groups',
  correlation: 'correlation korrelation pearson spearman relationship association',
  oneSamplePoissonRate: 'poisson rate takt händelsefrekvens count',
  twoSamplePoissonRate: 'poisson rate compare groups count',
  compareVariances: 'variance varians f-test bartlett levene variation',
  oneWayAnova: 'anova analysis of variance jämför fler grupper means',
  twoWayAnova: 'anova two-way tvåvägs faktorer interaktion',
  generalLinearModel: 'glm general linear model obalanserad anova factors covariate',
  ancova: 'ancova covariate group adjusted means',
  manova: 'manova multiple response multivariate',
  nestedAnova: 'nested anova nästlad variance components',
  twoLevelFactorial:
    'doe design of experiments faktorförsök factorial fractional box-behnken central composite taguchi mixture',
  responseSurface: 'doe response surface ccd box-behnken optimization desirability',
  linearRegression: 'regression regression model residual box-cox best subset stepwise 4-in-1',
  generalizedRegression: 'logistic poisson regression roc generalized glm',
  ordinalRegression: 'ordinal logistic regression ordered categories',
  multivariateAnalysis:
    'multivariate pca kmeans factor analysis hierarchical clustering lda cronbach correspondence',
  survivalAnalysis: 'survival reliability kaplan-meier logrank censoring accelerated life',
  coxRegression: 'survival cox hazards proportional hazards reliability',
  timeSeriesAnalysis:
    'time series tidsserie arima forecast forecasting seasonal decomposition cross correlation',
  powerSampleSize: 'power sample size urvalsstorlek effect size anova t-test',
  nonparametricTests: 'nonparametric mann-whitney kruskal wilcoxon sign runs friedman',
  resamplingTests: 'bootstrap permutation resampling confidence interval',
  normalAD: 'normality normalitet anderson darling probability plot',
  ryanJoiner: 'normality normalitet ryan joiner probability plot',
  poissonGOF: 'poisson goodness of fit gof count',
  normalKS: 'normality ks kolmogorov smirnov lilliefors',
  chiSquare: 'contingency table korstabell chi-square independence association',
  chiSquareUniform: 'chi-square goodness of fit proportions categories',
  fisherExact: 'fisher exact 2x2 contingency table categorical',
  processCapability:
    'capability kapabilitet cp cpk ppk ppm sixpack binomial poisson defects process capability',
  gageRr: 'msa measurement system analysis gage r&r repeatability reproducibility crossed',
  gageStudy: 'msa measurement system analysis type 1 bias linearity gage run destructive',
  attributeAgreement: 'msa measurement system analysis attribute agreement kappa appraiser',
  subgroupControlChart: 'control chart styrdiagram xbar r s subgroup',
  advancedControlCharts: 'control chart styrdiagram cusum ewma zone laney p np c u',
  qualityStudio: 'six sigma dmaic quality fmea pareto control plan oee',
  fishboneTool: 'fishbone fish bone cause effect 6m root cause fiskben orsak verkan rotorsak',
  manMachinesTool:
    'man machines 6m man method machine material environment measurement människa maskin metod material miljö mätning',
  ctoTool: 'cto critical to objectives tree critical characteristics mål egenskaper mått',
  mindMapTool: 'mind map mindmap tankekarta tankar gren ämne',
  ideaMapTool: 'idea map idékarta idé problem insikt nästa steg',
  '4sTool': '4s 4 s se strukturera standardisera säkerställ',
  creativeTools:
    'creative solutions kreativ lösning kreativa verktyg workshop innovation workshop tools',
  stickyBoard: 'stickyboard sticky board klisterlappar workshop brainstorming votes',
  '8pTool': '8p 8 p produkt pris plats kampanj process personal paket prestanda',
  acceptanceSampling: 'acceptance sampling oc curve lot inspection',
  chartBuilder: 'graph graphing chart plot violin bubble 3d contour heatmap line histogram',
  dashboard: 'dashboard report charts graphs',
  dataOperations: 'data transform subset merge stack unstack rank random sample',
  missingData:
    'missing data imput imputation complete cases pattern mean median mode forward backward',
  descriptiveStatistics: 'descriptive summary mean median standard deviation describe',
  standardizeColumn: 'standardize z score normalize transform',
  columnCalculator: 'calculate formula spreadsheet cell expression',
  macros: 'macro automate record replay batch',
  decisionGuide: 'analysis decision guide choose test method recommendation',
}

const commandTopics = [
  { query: 'MSA', labels: ['MSA', 'MSA'] },
  { query: 'DOE', labels: ['DOE', 'DOE'] },
  { query: 'regression', labels: ['Regression', 'Regression'] },
  { query: 'survival', labels: ['Överlevnad', 'Survival'] },
  { query: 'capability', labels: ['Kapabilitet', 'Capability'] },
  { query: 'creative solutions', labels: ['Kreativa lösningar', 'Creative solutions'] },
  { query: 'graphs', labels: ['Grafik', 'Graphs'] },
  { query: 'control chart', labels: ['Styrdiagram', 'Control charts'] },
  { query: 'quality', labels: ['Kvalitet', 'Quality'] },
  { query: 'data', labels: ['Data', 'Data'] },
  { query: 'normality', labels: ['Normalitet', 'Normality'] },
  { query: 'power', labels: ['Power & urval', 'Power & sample size'] },
] as const

function normalizeCommandSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .trim()
}

function graphsForSession(result: SessionResult, language: string): GraphModel[] {
  const isSwedish = language === 'sv'
  const graphs = [
    result.graph,
    ...(result.additionalGraphs ?? []),
    result.powerGraph,
    result.survivalGraph,
    result.timeSeriesGraph,
  ].filter((graph): graph is GraphModel => graph !== undefined)
  const trace = (
    name: string,
    x: (number | string)[],
    y: number[],
    lineDash?: GraphTrace['lineDash'],
  ): GraphTrace => ({ type: 'scatter', mode: 'lines', name, x, y, lineDash })

  if (result.imrControlChart) {
    const imr = result.imrControlChart
    const individualX = imr.individuals.points.map((point) => point.observation)
    const movingRangeX = imr.movingRange.points.map((point) => point.observation)
    graphs.push(
      {
        kind: 'timeSeries',
        title: isSwedish ? 'Individdiagram' : 'Individuals chart',
        xTitle: isSwedish ? 'Observation' : 'Observation',
        yTitle: result.columnName,
        sampleCount: imr.individuals.points.length,
        cumulativeAxis: false,
        data: [
          {
            type: 'scatter',
            mode: 'lines+markers',
            name: isSwedish ? 'Individer' : 'Individuals',
            x: individualX,
            y: imr.individuals.points.map((point) => point.value),
          },
          trace(
            'CL',
            individualX,
            individualX.map(() => imr.individuals.centerLine),
          ),
          trace(
            'UCL',
            individualX,
            individualX.map(() => imr.individuals.upperControlLimit),
            'dash',
          ),
          trace(
            'LCL',
            individualX,
            individualX.map(() => imr.individuals.lowerControlLimit),
            'dash',
          ),
        ],
      },
      {
        kind: 'timeSeries',
        title: 'MR chart',
        xTitle: isSwedish ? 'Observation' : 'Observation',
        yTitle: isSwedish ? 'Rörlig variationsbredd' : 'Moving range',
        sampleCount: imr.movingRange.points.length,
        cumulativeAxis: false,
        data: [
          {
            type: 'scatter',
            mode: 'lines+markers',
            name: 'MR',
            x: movingRangeX,
            y: imr.movingRange.points.map((point) => point.value),
          },
          trace(
            'CL',
            movingRangeX,
            movingRangeX.map(() => imr.movingRange.centerLine),
          ),
          trace(
            'UCL',
            movingRangeX,
            movingRangeX.map(() => imr.movingRange.upperControlLimit),
            'dash',
          ),
          trace(
            'LCL',
            movingRangeX,
            movingRangeX.map(() => imr.movingRange.lowerControlLimit),
            'dash',
          ),
        ],
      },
    )
  }

  if (result.subgroupControlChart) {
    const chart = result.subgroupControlChart
    const xbarX = chart.xbar.points.map((point) => point.index)
    const variabilityX = chart.variability.points.map((point) => point.index)
    const makeChart = (
      title: string,
      yTitle: string,
      values: number[],
      x: number[],
      lower: number,
      center: number,
      upper: number,
    ): GraphModel => ({
      kind: 'timeSeries',
      title,
      xTitle: isSwedish ? 'Subgrupp' : 'Subgroup',
      yTitle,
      sampleCount: x.length,
      cumulativeAxis: false,
      data: [
        { type: 'scatter', mode: 'lines+markers', name: title, x, y: values },
        trace(
          'CL',
          x,
          x.map(() => center),
        ),
        trace(
          'UCL',
          x,
          x.map(() => upper),
          'dash',
        ),
        trace(
          'LCL',
          x,
          x.map(() => lower),
          'dash',
        ),
      ],
    })
    graphs.push(
      makeChart(
        'Xbar chart',
        isSwedish ? 'Gruppmedelvärde' : 'Subgroup mean',
        chart.xbar.points.map((point) => point.value),
        xbarX,
        chart.xbar.lowerControlLimit,
        chart.xbar.centerLine,
        chart.xbar.upperControlLimit,
      ),
      makeChart(
        `${chart.variabilityChart.toUpperCase()} chart`,
        chart.variabilityChart.toUpperCase(),
        chart.variability.points.map((point) => point.value),
        variabilityX,
        chart.variability.lowerControlLimit,
        chart.variability.centerLine,
        chart.variability.upperControlLimit,
      ),
    )
  }

  if (result.gageLinearity) {
    const linearity = result.gageLinearity
    graphs.push({
      kind: 'timeSeries',
      title: 'Bias / Linearity',
      xTitle: isSwedish ? 'Referensvärde' : 'Reference value',
      yTitle: isSwedish ? 'Bias' : 'Bias',
      sampleCount: linearity.count,
      cumulativeAxis: false,
      data: [
        {
          type: 'scatter',
          mode: 'markers',
          name: isSwedish ? 'Observerad bias' : 'Observed bias',
          x: linearity.points.map((point) => point.reference),
          y: linearity.points.map((point) => point.bias),
        },
        trace(
          isSwedish ? 'Anpassad bias' : 'Fitted bias',
          [linearity.minimumReference, linearity.maximumReference],
          [linearity.fittedBiasAtMinimum, linearity.fittedBiasAtMaximum],
        ),
        trace('Zero', [linearity.minimumReference, linearity.maximumReference], [0, 0], 'dash'),
      ],
    })
  }

  return graphs.filter(
    (graph, index) => graphs.findIndex((candidate) => candidate === graph) === index,
  )
}

interface SessionHistoryEntry {
  id: string
  result: SessionResult
  source: AnalysisSourceSnapshot
}

const dashboardStorageKey = 'meanstat-dashboard-blocks'
const analysisHistoryStorageKey = 'meanstat-analysis-history'
const analysisComparisonStorageKey = 'meanstat-analysis-comparison'
const activeAnalysisStorageKey = 'meanstat-active-analysis'

function englishSheetName(name: string): string {
  return name === 'Arbetsblad 1' ? 'Worksheet 1' : name
}

function loadAnalysisHistory(value: string | null): SessionHistoryEntry[] {
  try {
    const saved = JSON.parse(value ?? '[]')
    if (!Array.isArray(saved)) throw new Error('Invalid analysis history.')
    const valid = saved.filter(
      (entry): entry is SessionHistoryEntry =>
        Boolean(entry) &&
        typeof entry === 'object' &&
        typeof entry.id === 'string' &&
        typeof entry.result === 'object' &&
        entry.source &&
        typeof entry.source.sheetId === 'string' &&
        typeof entry.source.sheetName === 'string',
    )
    if (valid.length !== saved.length) throw new Error('Invalid analysis history.')
    return valid
      .map((entry) => ({
        ...entry,
        source: {
          ...entry.source,
          sheetName: englishSheetName(entry.source.sheetName),
        },
        result: {
          ...entry.result,
          createdAt:
            entry.result.createdAt instanceof Date
              ? entry.result.createdAt
              : new Date(entry.result.createdAt ?? Date.now()),
        },
      }))
      .slice(0, 40)
  } catch {
    protectStorageKey(
      analysisHistoryStorageKey,
      'Could not read analysis history. Existing data was not overwritten.',
    )
    return []
  }
}

function loadDashboardBlocks(value: string | null): DashboardBlock[] {
  try {
    const savedValue =
      value ??
      localStorage.getItem('statlab-dashboard-blocks') ??
      localStorage.getItem('moreanalys-dashboard-blocks')
    const saved: unknown = JSON.parse(savedValue ?? '[]')
    if (!Array.isArray(saved)) throw new Error('Invalid dashboard data.')
    const valid = saved.filter(
      (block): block is DashboardBlock =>
        Boolean(block) &&
        typeof block === 'object' &&
        'id' in block &&
        'kind' in block &&
        (block.kind === 'text' ||
          block.kind === 'chart' ||
          block.kind === 'comparison' ||
          block.kind === 'slicer' ||
          block.kind === 'whatIf' ||
          block.kind === 'fieldParameter'),
    )
    if (valid.length !== saved.length) throw new Error('Invalid dashboard data.')
    return valid
  } catch {
    protectStorageKey(
      dashboardStorageKey,
      'Could not read dashboard data. Existing data was not overwritten.',
    )
    return []
  }
}

function initialLocalValue(key: string): { value: string | null; revision: string | null } {
  try {
    const revision = localStorage.getItem(key)
    const draft = failedLocalDraft(key)
    return draft ?? { value: revision, revision }
  } catch {
    protectStorageKey(key, `Could not read ${key}. Existing data was not overwritten.`)
    return { value: null, revision: null }
  }
}

function formatValue(value: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(value)
}

function formatPValue(value: number, language: string): string {
  if (value < 0.001) return language === 'sv' ? '< 0,001' : '< 0.001'
  return new Intl.NumberFormat(language === 'sv' ? 'sv-SE' : 'en-US', {
    maximumFractionDigits: 3,
  }).format(value)
}

function comparisonMetrics(result: SessionResult): {
  estimate: string
  statistic: string
  pValue: string
  interval: string
  decision: string
} {
  if (result.fractionalDoeAnalysis) {
    const analysis = result.fractionalDoeAnalysis
    return {
      estimate: `${analysis.mainEffects.length} aliased main-effect contrasts`,
      statistic: `Resolution ${analysis.resolution}; ${analysis.standardRuns} standard runs; ${analysis.replicates} replicate(s)`,
      pValue: 'Not computed (descriptive screening)',
      interval: 'Not computed',
      decision: 'Aliased contrasts only; no inferential decision',
    }
  }
  if (result.equivalence) {
    const equivalence = result.equivalence
    return {
      estimate: formatValue(equivalence.difference),
      statistic: formatValue(
        Math.max(equivalence.lowerTestStatistic, Math.abs(equivalence.upperTestStatistic)),
      ),
      pValue: formatPValue(equivalence.pValue, 'en'),
      interval: `[${formatValue(equivalence.confidenceInterval[0])}, ${formatValue(equivalence.confidenceInterval[1])}]`,
      decision: equivalence.equivalent ? 'Equivalent' : 'Not demonstrated equivalent',
    }
  }
  if (result.oneSampleT) {
    const value = result.oneSampleT
    return {
      estimate: formatValue(value.mean),
      statistic: formatValue(value.statistic),
      pValue: formatPValue(value.pValue, 'en'),
      interval: `[${formatValue(value.confidenceInterval[0])}, ${formatValue(value.confidenceInterval[1])}]`,
      decision: value.pValue < value.alpha ? 'Reject H0' : 'Do not reject H0',
    }
  }
  if (result.twoSampleT) {
    const value = result.twoSampleT
    return {
      estimate: formatValue(value.difference),
      statistic: formatValue(value.statistic),
      pValue: formatPValue(value.pValue, 'en'),
      interval: `[${formatValue(value.confidenceInterval[0])}, ${formatValue(value.confidenceInterval[1])}]`,
      decision: value.pValue < value.alpha ? 'Reject H0' : 'Do not reject H0',
    }
  }
  if (result.pairedT) {
    const value = result.pairedT
    return {
      estimate: formatValue(value.meanDifference),
      statistic: formatValue(value.statistic),
      pValue: formatPValue(value.pValue, 'en'),
      interval: `[${formatValue(value.confidenceInterval[0])}, ${formatValue(value.confidenceInterval[1])}]`,
      decision: value.pValue < value.alpha ? 'Reject H0' : 'Do not reject H0',
    }
  }
  if (result.processCapability) {
    const value = result.processCapability
    if ('model' in value) {
      if (value.model === 'binomial') {
        return {
          estimate: formatValue(value.defectRate),
          statistic: `Binomial PPM ${formatValue(value.ppm)}; Z-bench ${formatValue(value.zBench)}`,
          pValue: 'Not applicable',
          interval: `[0, ${formatValue(value.upperSpecLimit)}]`,
          decision: value.defectRate <= 0.003 ? 'Generally capable' : 'Improve process',
        }
      }
      return {
        estimate: formatValue(value.dpu),
        statistic: `Poisson PPM ${formatValue(value.ppm)}; Z-bench ${formatValue(value.zBench)}`,
        pValue: 'Not applicable',
        interval: `[0, ${formatValue(value.opportunities)}]`,
        decision: value.dpu <= 0.003 ? 'Generally capable' : 'Improve process',
      }
    }
    if ('distribution' in value) {
      return {
        estimate: formatValue(value.mean),
        statistic: `${value.distribution} Ppk ${formatValue(value.ppk)}`,
        pValue: 'Not applicable',
        interval: `[${formatValue(value.lowerSpecLimit)}, ${formatValue(value.upperSpecLimit)}]`,
        decision: value.ppk >= 1.33 ? 'Generally capable' : 'Improve process',
      }
    }
    return {
      estimate: formatValue(value.mean),
      statistic: `Cp/Cpk ${formatValue(value.cp)} / ${formatValue(value.cpk)}`,
      pValue: 'Not applicable',
      interval: `[${formatValue(value.lowerSpecLimit)}, ${formatValue(value.upperSpecLimit)}]`,
      decision: value.cpk >= 1.33 ? 'Generally capable' : 'Improve process',
    }
  }
  return {
    estimate: result.summary ? formatValue(result.summary.mean) : 'Not applicable',
    statistic: 'See result details',
    pValue: 'See result details',
    interval: 'Not applicable',
    decision: 'See result details',
  }
}

function imrSignalDescription(rule: ControlChartSignal['rule'], language: string): string {
  const isSwedish = language === 'sv'
  const descriptions: Record<ControlChartSignal['rule'], [string, string]> = {
    'beyond-limit': ['utanför styrgräns', 'beyond control limit'],
    'eight-on-one-side': ['åtta i rad på samma sida', 'eight consecutive on one side'],
    'nelson-rule-2': ['9 i rad på samma sida', '9 consecutive on one side'],
    'nelson-rule-3': ['6 i rad stigande eller fallande', '6 consecutive increasing or decreasing'],
    'nelson-rule-4': ['14 i rad alternerar', '14 consecutive alternating'],
    'nelson-rule-5': ['2 av 3 över 2σ på samma sida', '2 of 3 beyond 2σ on the same side'],
    'nelson-rule-6': ['4 av 5 över 1σ på samma sida', '4 of 5 beyond 1σ on the same side'],
    'nelson-rule-7': ['15 i rad inom 1σ', '15 consecutive within 1σ'],
    'nelson-rule-8': ['8 i rad utanför 1σ på båda sidor', '8 consecutive beyond 1σ on either side'],
  }
  return descriptions[rule][isSwedish ? 0 : 1]
}

function advancedControlChartGraph(
  analysis: AdvancedControlChartResult,
  language: string,
): GraphModel {
  const isSwedish = language === 'sv'
  const points = analysis.result.points
  const observations = points.map((point) => point.observation)
  const trace = (
    name: string,
    x: number[],
    y: number[],
    color?: string,
    lineDash?: GraphTrace['lineDash'],
  ): GraphTrace => ({ type: 'scatter', mode: 'lines', name, x, y, color, lineDash })

  if (analysis.kind === 'attribute') {
    const labels: Record<AttributeControlChartKind, [string, string]> = {
      p: ['P-diagram', 'P chart'],
      pPrime: ['P′-diagram (Laney)', 'P′ chart (Laney)'],
      np: ['NP-diagram', 'NP chart'],
      c: ['C-diagram', 'C chart'],
      u: ['U-diagram', 'U chart'],
      uPrime: ['U′-diagram (Laney)', 'U′ chart (Laney)'],
    }
    const label = labels[analysis.result.kind][isSwedish ? 0 : 1]
    return {
      stableKey: analysis.result,
      kind: 'timeSeries',
      title: label,
      xTitle: isSwedish ? 'Subgrupp' : 'Subgroup',
      yTitle: label,
      sampleCount: analysis.result.count,
      cumulativeAxis: false,
      data: [
        {
          type: 'scatter',
          mode: 'lines+markers',
          name: label,
          x: observations,
          y: points.map((point) => point.value),
          color: '#2f7861',
        },
        trace(
          isSwedish ? 'Centrumlinje' : 'Center line',
          observations,
          points.map((point) => point.centerLine),
          '#e16d4c',
        ),
        trace(
          'UCL',
          observations,
          points.map((point) => point.upperControlLimit),
          '#8b6555',
          'dash',
        ),
        trace(
          'LCL',
          observations,
          points.map((point) => point.lowerControlLimit),
          '#8b6555',
          'dash',
        ),
      ],
    }
  }

  if (analysis.kind === 'cusum') {
    return {
      stableKey: analysis.result,
      kind: 'timeSeries',
      title: 'CUSUM',
      xTitle: isSwedish ? 'Observation' : 'Observation',
      yTitle: 'CUSUM',
      sampleCount: analysis.result.count,
      cumulativeAxis: false,
      data: [
        {
          type: 'scatter',
          mode: 'lines+markers',
          name: isSwedish ? 'Övre CUSUM' : 'Upper CUSUM',
          x: observations,
          y: points.map((point) => point.positiveCusum),
          color: '#e16d4c',
        },
        {
          type: 'scatter',
          mode: 'lines+markers',
          name: isSwedish ? 'Nedre CUSUM' : 'Lower CUSUM',
          x: observations,
          y: points.map((point) => point.negativeCusum),
          color: '#2f7861',
        },
        trace(
          'UCL',
          observations,
          points.map((point) => point.upperControlLimit),
          '#8b6555',
          'dash',
        ),
        trace(
          'LCL',
          observations,
          points.map((point) => point.lowerControlLimit),
          '#8b6555',
          'dash',
        ),
      ],
    }
  }

  if (analysis.kind === 'zone') {
    return {
      stableKey: analysis.result,
      kind: 'timeSeries',
      title: 'Zone chart',
      xTitle: 'Observation',
      yTitle: 'Value',
      sampleCount: analysis.result.count,
      cumulativeAxis: false,
      data: [
        {
          type: 'scatter',
          mode: 'lines+markers',
          name: 'Value',
          x: observations,
          y: points.map((point) => point.value),
          color: '#2f7861',
        },
        trace(
          'CL',
          observations,
          points.map(() => analysis.result.centerLine),
          '#e16d4c',
        ),
        trace(
          '+1σ',
          observations,
          points.map(() => analysis.result.centerLine + analysis.result.sigma),
          '#d2a23b',
          'dash',
        ),
        trace(
          '-1σ',
          observations,
          points.map(() => analysis.result.centerLine - analysis.result.sigma),
          '#d2a23b',
          'dash',
        ),
        trace(
          '+2σ',
          observations,
          points.map(() => analysis.result.centerLine + 2 * analysis.result.sigma),
          '#8b6555',
          'dash',
        ),
        trace(
          '-2σ',
          observations,
          points.map(() => analysis.result.centerLine - 2 * analysis.result.sigma),
          '#8b6555',
          'dash',
        ),
      ],
    }
  }

  if (analysis.kind === 'zmr') {
    return {
      stableKey: analysis.result,
      kind: 'timeSeries',
      title: 'Z chart',
      xTitle: isSwedish ? 'Observation' : 'Observation',
      yTitle: 'Z',
      sampleCount: analysis.result.count,
      cumulativeAxis: false,
      data: [
        {
          type: 'scatter',
          mode: 'lines+markers',
          name: 'Z',
          x: observations,
          y: points.map((point) => point.value),
          color: '#2f7861',
        },
        trace(
          'CL',
          observations,
          points.map((point) => point.centerLine),
          '#e16d4c',
        ),
        trace(
          'UCL',
          observations,
          points.map((point) => point.upperControlLimit),
          '#8b6555',
          'dash',
        ),
        trace(
          'LCL',
          observations,
          points.map((point) => point.lowerControlLimit),
          '#8b6555',
          'dash',
        ),
      ],
    }
  }

  return {
    stableKey: analysis.result,
    kind: 'timeSeries',
    title: 'EWMA',
    xTitle: isSwedish ? 'Observation' : 'Observation',
    yTitle: isSwedish ? 'EWMA' : 'EWMA',
    sampleCount: analysis.result.count,
    cumulativeAxis: false,
    data: [
      {
        type: 'scatter',
        mode: 'lines+markers',
        name: 'EWMA',
        x: observations,
        y: points.map((point) => point.value),
        color: '#2f7861',
      },
      trace(
        'CL',
        observations,
        points.map((point) => point.centerLine),
        '#e16d4c',
      ),
      trace(
        'UCL',
        observations,
        points.map((point) => point.upperControlLimit),
        '#8b6555',
        'dash',
      ),
      trace(
        'LCL',
        observations,
        points.map((point) => point.lowerControlLimit),
        '#8b6555',
        'dash',
      ),
    ],
  }
}

function zMrMovingRangeGraph(result: ZMrControlChartResult, language: string): GraphModel {
  const isSwedish = language === 'sv'
  const observations = result.movingRanges.map((point) => point.observation)
  const line = (
    name: string,
    values: number[],
    color: string,
    lineDash?: GraphTrace['lineDash'],
  ): GraphTrace => ({
    type: 'scatter',
    mode: 'lines',
    name,
    x: observations,
    y: values,
    color,
    lineDash,
  })
  return {
    stableKey: result,
    kind: 'timeSeries',
    title: 'MR-Z chart',
    xTitle: isSwedish ? 'Observation' : 'Observation',
    yTitle: isSwedish ? 'MR för Z' : 'MR of Z',
    sampleCount: result.movingRanges.length,
    cumulativeAxis: false,
    data: [
      {
        type: 'scatter',
        mode: 'lines+markers',
        name: isSwedish ? 'MR för Z' : 'MR of Z',
        x: observations,
        y: result.movingRanges.map((point) => point.value),
        color: '#2f7861',
      },
      line(
        'CL',
        result.movingRanges.map((point) => point.centerLine),
        '#e16d4c',
      ),
      line(
        'UCL',
        result.movingRanges.map((point) => point.upperControlLimit),
        '#8b6555',
        'dash',
      ),
      line(
        'LCL',
        result.movingRanges.map((point) => point.lowerControlLimit),
        '#8b6555',
        'dash',
      ),
    ],
  }
}

function powerTestLabel(test: PowerTest, language: string): string {
  const labels: Record<PowerTest, [string, string]> = {
    oneSampleZ: ['1-urvals Z-medelvärde', 'One-sample Z mean'],
    twoSampleZ: ['2-urvals Z-medelvärde', 'Two-sample Z means'],
    oneProportion: ['1-proportion Z', 'One-proportion Z'],
    twoProportions: ['2-proportion Z', 'Two-proportion Z'],
    oneSamplePoisson: ['1-urvals Poisson-hastighet', 'One-sample Poisson rate'],
    twoSamplePoisson: ['2-urvals Poisson-hastighet', 'Two-sample Poisson rates'],
    oneSampleT: ['1-urvals t-test', 'One-sample t test'],
    twoSampleT: ['2-urvals t-test', 'Two-sample t test'],
    oneWayAnova: ['1-vägs ANOVA', 'One-way ANOVA'],
  }
  return labels[test][language === 'sv' ? 0 : 1]
}

function powerUsesTwoGroups(test: PowerTest): boolean {
  return (
    test === 'twoSampleZ' ||
    test === 'twoSampleT' ||
    test === 'twoProportions' ||
    test === 'twoSamplePoisson' ||
    test === 'oneWayAnova'
  )
}

function gageAnovaLabel(
  source: GageRrResult['anova'][number]['source'],
  isSwedish: boolean,
  design?: 'crossed' | 'destructive',
): string {
  if (design === 'destructive') {
    if (source === 'part') return isSwedish ? 'Batch' : 'Batch'
    if (source === 'partOperator') return isSwedish ? 'Batch × operatör' : 'Batch × operator'
    if (source === 'repeatability') return isSwedish ? 'Inom-cell-residual' : 'Within-cell residual'
  }
  const labels = {
    part: ['Del', 'Part'],
    operator: ['Operatör', 'Operator'],
    partOperator: ['Del × operatör', 'Part × operator'],
    repeatability: ['Upprepbarhet / fel', 'Repeatability / error'],
  } as const
  return labels[source][isSwedish ? 0 : 1]
}

function gageComponentLabel(
  component: keyof GageRrResult['varianceComponents'],
  isSwedish: boolean,
  design?: 'crossed' | 'destructive',
): string {
  if (design === 'destructive') {
    if (component === 'repeatability')
      return isSwedish ? 'Inom-cell-residual' : 'Within-cell residual'
    if (component === 'partOperator') return isSwedish ? 'Batch × operatör' : 'Batch × operator'
    if (component === 'partToPart') return isSwedish ? 'Mellan batcher' : 'Between batches'
  }
  const labels: Record<keyof GageRrResult['varianceComponents'], [string, string]> = {
    repeatability: ['Upprepbarhet', 'Repeatability'],
    operator: ['Operatör', 'Operator'],
    partOperator: ['Del × operatör', 'Part × operator'],
    reproducibility: ['Reproducerbarhet', 'Reproducibility'],
    gageRr: ['Gage R&R', 'Gage R&R'],
    partToPart: ['Del-till-del', 'Part-to-part'],
    total: ['Total variation', 'Total variation'],
  }
  return labels[component][isSwedish ? 0 : 1]
}

function GridCell({
  rowIndex,
  column,
  value,
  displayValue,
  isActive,
  isSelected,
  isDragging,
  onActivate,
  onExtendSelection,
  onDragStart,
  onDragEnter,
  onDraftChange,
  onCommit,
}: {
  rowIndex: number
  column: SheetColumn
  value: string
  displayValue: string
  isActive: boolean
  isSelected: boolean
  isDragging: boolean
  onActivate: (extend: boolean) => void
  onExtendSelection: (rowDelta: number, columnDelta: number) => void
  onDragStart: () => void
  onDragEnter: () => void
  onDraftChange: (dirty: boolean) => void
  onCommit: (value: string) => void
}) {
  const [draft, setDraft] = useState(displayValue)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    setDraft(displayValue)
  }, [displayValue])
  const pointerActivated = useRef(false)

  return (
    <input
      ref={inputRef}
      aria-label={`${column.name}, row ${rowIndex + 1}`}
      className={`cell-input${column.type === 'text' ? ' text-cell' : ''}${value === '' ? ' missing' : ''}${isSelected ? ' selected' : ''}`}
      data-column={column.id}
      data-row={rowIndex}
      value={draft}
      placeholder="*"
      onMouseDown={(event) => {
        if (event.button !== 0) return
        pointerActivated.current = true
        onActivate(event.shiftKey)
        onDragStart()
      }}
      onMouseEnter={() => {
        if (isDragging) onDragEnter()
      }}
      onClick={() => {
        pointerActivated.current = false
      }}
      onFocus={() => {
        setDraft(value)
        if (pointerActivated.current) {
          pointerActivated.current = false
          return
        }
        if (!isActive) onActivate(false)
      }}
      onChange={(event) => {
        setDraft(event.target.value)
        onDraftChange(event.target.value !== value)
      }}
      onBlur={() => {
        if (draft !== value) onCommit(draft)
        onDraftChange(false)
      }}
      onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
        if (event.shiftKey && draft === value) {
          const movement: Record<string, [number, number]> = {
            ArrowDown: [1, 0],
            ArrowLeft: [0, -1],
            ArrowRight: [0, 1],
            ArrowUp: [-1, 0],
          }
          const delta = movement[event.key]
          if (delta) {
            event.preventDefault()
            onExtendSelection(...delta)
            return
          }
        }
        if (event.key === 'Enter') {
          event.preventDefault()
          inputRef.current?.blur()
          document
            .querySelector<HTMLInputElement>(
              `[data-row="${rowIndex + 1}"][data-column="${column.id}"]`,
            )
            ?.focus()
        }
        if (event.key === 'Escape') {
          setDraft(value)
          onDraftChange(false)
          inputRef.current?.blur()
        }
      }}
    />
  )
}

function parseTable(data: unknown[][]): { columns: SheetColumn[]; rows: SheetRow[] } | null {
  const nonEmpty = data.filter((row) => row.some((value) => String(value ?? '').trim() !== ''))
  if (nonEmpty.length < 2) return null
  const headers = nonEmpty[0].map((value, index) => String(value || `Variable ${index + 1}`))
  const body = nonEmpty.slice(1).map((row) => headers.map((_, index) => String(row[index] ?? '')))
  const columns = headers.map((name, index): SheetColumn => ({
    id: `C${index + 1}`,
    name,
    type: inferColumnType(body.map((row) => row[index])),
  }))
  const rows = body.map((values) =>
    Object.fromEntries(columns.map((column, index) => [column.id, values[index]])),
  )
  return { columns, rows }
}

function DialogChunkBoundary({ language, children }: { language: string; children: ReactNode }) {
  return (
    <Suspense
      fallback={<div role="status">{language === 'sv' ? 'Laddar verktyg…' : 'Loading tool…'}</div>}
    >
      {children}
    </Suspense>
  )
}

function App() {
  const language: string = 'en'
  const storageErrors = useStorageFailures()
  const [initialLocal] = useState(() => ({
    project: initialLocalValue('meanstat-project-name'),
    history: initialLocalValue(analysisHistoryStorageKey),
    comparison: initialLocalValue(analysisComparisonStorageKey),
    active: initialLocalValue(activeAnalysisStorageKey),
    dashboard: initialLocalValue(dashboardStorageKey),
    report: initialLocalValue(reportSettingsStorageKey),
  }))
  const [projectName, setProjectName] = useState(() => {
    try {
      const savedName =
        initialLocal.project.value ??
        localStorage.getItem('statlab-project-name') ??
        localStorage.getItem('moreanalys-project-name')
      return savedName && savedName !== 'Nytt projekt' && savedName !== 'Productionsanalys'
        ? savedName
        : 'New project'
    } catch {
      protectStorageKey('meanstat-project-name', 'Could not read the local project name.')
      return 'New project'
    }
  })
  const [hasEnteredWorkspace, setHasEnteredWorkspace] = useState(false)
  const t = (key: string) => i18n.t(key, { lng: language })
  const columns = useWorkbookStore((state) => state.columns)
  const rows = useWorkbookStore((state) => state.rows)
  const worksheets = useWorkbookStore((state) => state.worksheets)
  const activeSheetId = useWorkbookStore((state) => state.activeSheetId)
  const activeCell = useWorkbookStore((state) => state.activeCell)
  const setCell = useWorkbookStore((state) => state.setCell)
  const pasteCells = useWorkbookStore((state) => state.pasteCells)
  const fillCells = useWorkbookStore((state) => state.fillCells)
  const insertRow = useWorkbookStore((state) => state.insertRow)
  const addColumn = useWorkbookStore((state) => state.addColumn)
  const appendNumericColumn = useWorkbookStore((state) => state.appendNumericColumn)
  const appendColumn = useWorkbookStore((state) => state.appendColumn)
  const deleteRow = useWorkbookStore((state) => state.deleteRow)
  const deleteColumn = useWorkbookStore((state) => state.deleteColumn)
  const replaceMissing = useWorkbookStore((state) => state.replaceMissing)
  const replaceColumnValues = useWorkbookStore((state) => state.replaceColumnValues)
  const replaceColumnValuesBatch = useWorkbookStore((state) => state.replaceColumnValuesBatch)
  const renameColumn = useWorkbookStore((state) => state.renameColumn)
  const setColumnType = useWorkbookStore((state) => state.setColumnType)
  const replaceData = useWorkbookStore((state) => state.replaceData)
  const createWorksheet = useWorkbookStore((state) => state.createWorksheet)
  const renameWorksheetInStore = useWorkbookStore((state) => state.renameWorksheet)
  const deleteWorksheetFromStore = useWorkbookStore((state) => state.deleteWorksheet)
  const activateWorksheet = useWorkbookStore((state) => state.activateWorksheet)
  const replaceWorkbook = useWorkbookStore((state) => state.replaceWorkbook)
  const sortByColumn = useWorkbookStore((state) => state.sortByColumn)
  const setActiveCell = useWorkbookStore((state) => state.setActiveCell)
  const undo = useWorkbookStore((state) => state.undo)
  const redo = useWorkbookStore((state) => state.redo)
  const canUndo = useWorkbookStore((state) => state.past.length > 0)
  const canRedo = useWorkbookStore((state) => state.future.length > 0)
  const [targetColumn, setTargetColumn] = useState('')
  const [filterQuery, setFilterQuery] = useState('')
  const [selectionAnchor, setSelectionAnchor] = useState({ row: 0, column: 0 })
  const [isDraggingSelection, setIsDraggingSelection] = useState(false)
  const [isDraggingFill, setIsDraggingFill] = useState(false)
  const fillSourceRef = useRef(selectionBounds(selectionAnchor, activeCell))
  const fillTargetRef = useRef({ row: activeCell.row, column: activeCell.column })
  const [renamingColumnId, setRenamingColumnId] = useState<string | null>(null)
  const [columnNameDraft, setColumnNameDraft] = useState('')
  const [renamingWorksheetId, setRenamingWorksheetId] = useState<string | null>(null)
  const [worksheetNameDraft, setWorksheetNameDraft] = useState('')
  const [pendingDeleteWorksheetId, setPendingDeleteWorksheetId] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<'ascending' | 'descending'>('ascending')
  const [session, setSessionState] = useState<SessionResult | null>(null)
  const [sessionHistory, setSessionHistory] = useState<SessionHistoryEntry[]>(() =>
    loadAnalysisHistory(initialLocal.history.value),
  )
  const [sessionSearchQuery, setSessionSearchQuery] = useState('')
  const [resultView, setResultView] = useState<'cards' | 'compare'>('cards')
  const [activeSessionId, setActiveSessionId] = useState<string | null>(() => {
    try {
      return initialLocal.active.value
    } catch {
      protectStorageKey(activeAnalysisStorageKey, 'Could not read the active analysis.')
      return null
    }
  })
  const [comparisonIds, setComparisonIds] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(initialLocal.comparison.value ?? '[]')
      if (!Array.isArray(saved) || !saved.every((id: unknown) => typeof id === 'string')) {
        throw new Error('Invalid comparison data.')
      }
      return saved as string[]
    } catch {
      protectStorageKey(
        analysisComparisonStorageKey,
        'Could not read comparison data. Existing data was not overwritten.',
      )
      return []
    }
  })
  const [dashboardOpen, setDashboardOpen] = useState(false)
  const [reportBuilderOpen, setReportBuilderOpen] = useState(false)
  const [reportBuilderRequested, setReportBuilderRequested] = useState(false)
  const [reportSettings, setReportSettings] = useState<ReportSettings>(() => {
    if (initialLocal.report.value === null) return defaultReportSettings
    try {
      const saved: unknown = JSON.parse(initialLocal.report.value)
      if (!isReportSettings(saved)) throw new Error('Invalid report settings.')
      return saved
    } catch {
      protectStorageKey(
        reportSettingsStorageKey,
        'Could not read report settings. Existing data was not overwritten.',
      )
      return defaultReportSettings
    }
  })
  const [macroDialogOpen, setMacroDialogOpen] = useState(false)
  const [decisionGuideOpen, setDecisionGuideOpen] = useState(false)
  const [macros, setMacros] = useState<MacroRecording[]>(loadMacros)
  const [macroRecording, setMacroRecording] = useState<MacroAction[]>([])
  const [isRecordingMacro, setIsRecordingMacro] = useState(false)
  const [macroPending, setMacroPending] = useState(false)
  const [macroName, setMacroName] = useState('New macro')
  const [dashboardBlocks, setDashboardBlocks] = useState<DashboardBlock[]>(() =>
    loadDashboardBlocks(initialLocal.dashboard.value),
  )
  const [oneSampleTDialogOpen, setOneSampleTDialogOpen] = useState(false)
  const [oneSampleZDialogOpen, setOneSampleZDialogOpen] = useState(false)
  const [normalKSDialogOpen, setNormalKSDialogOpen] = useState(false)
  const [normalADDialogOpen, setNormalADDialogOpen] = useState(false)
  const [ryanJoinerDialogOpen, setRyanJoinerDialogOpen] = useState(false)
  const [poissonGoodnessOfFitDialogOpen, setPoissonGoodnessOfFitDialogOpen] = useState(false)
  const [chiSquareDialogOpen, setChiSquareDialogOpen] = useState(false)
  const [chiSquareGoodnessOfFitDialogOpen, setChiSquareGoodnessOfFitDialogOpen] = useState(false)
  const [fisherExactDialogOpen, setFisherExactDialogOpen] = useState(false)
  const [processCapabilityDialogOpen, setProcessCapabilityDialogOpen] = useState(false)
  const [imrControlChartDialogOpen, setImrControlChartDialogOpen] = useState(false)
  const [graphDialogOpen, setGraphDialogOpen] = useState(false)
  const [qualityStudioOpen, setQualityStudioOpen] = useState(false)
  const [qualityStudioRequested, setQualityStudioRequested] = useState(false)
  const [acceptanceSamplingDialogOpen, setAcceptanceSamplingDialogOpen] = useState(false)
  const [gageRrDialogOpen, setGageRrDialogOpen] = useState(false)
  const [gageStudyDialogOpen, setGageStudyDialogOpen] = useState(false)
  const [subgroupControlChartDialogOpen, setSubgroupControlChartDialogOpen] = useState(false)
  const [advancedControlChartDialogOpen, setAdvancedControlChartDialogOpen] = useState(false)
  const [attributeAgreementDialogOpen, setAttributeAgreementDialogOpen] = useState(false)
  const [twoSampleZDialogOpen, setTwoSampleZDialogOpen] = useState(false)
  const [twoSampleTDialogOpen, setTwoSampleTDialogOpen] = useState(false)
  const [pairedTDialogOpen, setPairedTDialogOpen] = useState(false)
  const [equivalenceDialogOpen, setEquivalenceDialogOpen] = useState(false)
  const [oneProportionDialogOpen, setOneProportionDialogOpen] = useState(false)
  const [twoProportionsDialogOpen, setTwoProportionsDialogOpen] = useState(false)
  const [correlationDialogOpen, setCorrelationDialogOpen] = useState(false)
  const [oneSamplePoissonDialogOpen, setOneSamplePoissonDialogOpen] = useState(false)
  const [twoSamplePoissonDialogOpen, setTwoSamplePoissonDialogOpen] = useState(false)
  const [varianceDialogOpen, setVarianceDialogOpen] = useState(false)
  const [oneWayAnovaDialogOpen, setOneWayAnovaDialogOpen] = useState(false)
  const [twoWayAnovaDialogOpen, setTwoWayAnovaDialogOpen] = useState(false)
  const [generalLinearModelDialogOpen, setGeneralLinearModelDialogOpen] = useState(false)
  const [twoLevelFactorialDialogOpen, setTwoLevelFactorialDialogOpen] = useState(false)
  const [responseSurfaceDialogOpen, setResponseSurfaceDialogOpen] = useState(false)
  const [linearRegressionDialogOpen, setLinearRegressionDialogOpen] = useState(false)
  const [generalizedRegressionDialogOpen, setGeneralizedRegressionDialogOpen] = useState(false)
  const [ordinalRegressionDialogOpen, setOrdinalRegressionDialogOpen] = useState(false)
  const [ancovaDialogOpen, setAncovaDialogOpen] = useState(false)
  const [manovaDialogOpen, setManovaDialogOpen] = useState(false)
  const [nestedAnovaDialogOpen, setNestedAnovaDialogOpen] = useState(false)
  const [multivariateDialogOpen, setMultivariateDialogOpen] = useState(false)
  const [survivalDialogOpen, setSurvivalDialogOpen] = useState(false)
  const [coxRegressionDialogOpen, setCoxRegressionDialogOpen] = useState(false)
  const [timeSeriesDialogOpen, setTimeSeriesDialogOpen] = useState(false)
  const [powerDialogOpen, setPowerDialogOpen] = useState(false)
  const [flowchartEditorOpen, setFlowchartEditorOpen] = useState(false)
  const [innovationWorkbenchOpen, setInnovationWorkbenchOpen] = useState(false)
  const [innovationWorkbenchRequested, setInnovationWorkbenchRequested] = useState(false)
  const [innovationPortfolioOpen, setInnovationPortfolioOpen] = useState(false)
  const [innovationPortfolioRequested, setInnovationPortfolioRequested] = useState(false)
  const [stickyBoardOpen, setStickyBoardOpen] = useState(false)
  const [stickyBoardRequested, setStickyBoardRequested] = useState(false)
  const [flowchartInitialTemplate, setFlowchartInitialTemplate] =
    useState<CreativeTemplateKind | null>(null)
  const [sampleDataDialogOpen, setSampleDataDialogOpen] = useState(false)
  const [nonparametricDialogOpen, setNonparametricDialogOpen] = useState(false)
  const [resamplingDialogOpen, setResamplingDialogOpen] = useState(false)
  const [dataOperationsDialogOpen, setDataOperationsDialogOpen] = useState(false)
  const [missingDataDialogOpen, setMissingDataDialogOpen] = useState(false)
  const [columnFormulaDialogOpen, setColumnFormulaDialogOpen] = useState(false)
  const [formulaDraft, setFormulaDraft] = useState('')
  const [formulaEditing, setFormulaEditing] = useState(false)
  const [hasDraft, setHasDraft] = useState(false)
  const [menuOpen, setMenuOpen] = useState<string | null>(null)
  const [menuPosition, setMenuPosition] = useState({ top: 98, left: 18, maxHeight: 420 })
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [commandQuery, setCommandQuery] = useState('')
  const [commandIndex, setCommandIndex] = useState(0)
  const [appDialog, setAppDialog] = useState<'settings' | 'about' | 'analysis' | null>(null)
  const [localBackupOpen, setLocalBackupOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const savedTheme =
        localStorage.getItem('meanstat-theme') ??
        localStorage.getItem('statlab-theme') ??
        localStorage.getItem('moreanalys-theme')
      return savedTheme === 'dark' ? 'dark' : 'light'
    } catch {
      protectStorageKey('meanstat-theme', 'Could not read the local theme.')
      return 'light'
    }
  })
  const [savedAt, setSavedAt] = useState<Date | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [workbookReady, setWorkbookReady] = useState(false)
  const [workbookLoadFailed, setWorkbookLoadFailed] = useState(false)
  const [workbookSaveState, setWorkbookSaveState] = useState<
    'loading' | 'saving' | 'saved' | 'error'
  >('loading')
  const restoreInProgressRef = useRef(false)
  const saveRevisionRef = useRef(0)
  const pendingWorkbookSaveRef = useRef(false)
  const [isDeletingProject, setIsDeletingProject] = useState(false)
  const suppressNextAutosaveRef = useRef(false)
  const analysisRequestRef = useRef(0)
  const fileImportRequestRef = useRef(0)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const projectInputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  function recordMacroAction(action: MacroAction) {
    if (isRecordingMacro) setMacroRecording((current) => [...current, action])
  }

  function startMacro(name: string) {
    setMacroName(name)
    setMacroRecording([])
    setIsRecordingMacro(true)
    setToast(`Recording macro: ${name}`)
  }

  async function stopMacro() {
    const name = macroName
    if (macroRecording.length === 0) {
      setIsRecordingMacro(false)
      setToast('Macro recording has no actions.')
      return
    }
    const macro: MacroRecording = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      createdAt: new Date().toISOString(),
      actions: macroRecording,
    }
    setIsRecordingMacro(false)
    setMacroPending(true)
    try {
      setMacros(await addMacro(macro))
      setMacroRecording([])
      setToast(`Macro saved: ${name}`)
    } catch {
      setIsRecordingMacro(true)
      setToast('Could not save the macro. The recording remains in this tab; retry or export it.')
    } finally {
      setMacroPending(false)
    }
  }

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (
        event.storageArea === localStorage &&
        (event.key === macroStorageKey || event.key === null)
      )
        setMacros(loadMacros())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  function runMacro(macro: MacroRecording) {
    macro.actions.forEach((action) => {
      if (action.type === 'set-cell') setCell(action.row, action.columnId, action.value)
      else if (action.type === 'rename-column') renameColumn(action.columnId, action.name)
      else if (action.type === 'add-row') insertRow(action.rowIndex ?? activeCell.row)
      else if (action.type === 'add-column') appendColumn(action.name, 'numeric', [])
      else if (action.type === 'create-worksheet') createWorksheet(action.name)
      else if (action.type === 'replace-missing')
        replaceMissing(action.columnId, action.replacement)
      else if (action.type === 'replace-column-values')
        replaceColumnValues(action.columnId, action.values)
      else if (action.type === 'replace-column-values-batch')
        replaceColumnValuesBatch(action.updates)
    })
    setToast(`Macro ran: ${macro.name}`)
  }

  function setSession(next: SessionResult | null) {
    ++analysisRequestRef.current
    if (next === null) {
      setSessionState(null)
      setSessionHistory([])
      setActiveSessionId(null)
      return
    }
    const activeWorksheet = worksheets.find((worksheet) => worksheet.id === activeSheetId)
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      result: next,
      source: fingerprintSource(
        activeSheetId,
        englishSheetName(activeWorksheet?.name ?? 'Worksheet'),
        visibleRowIndexes,
        columns,
        rows,
        0,
      ),
    }
    setSessionState(next)
    setSessionHistory((current) => [entry, ...current].slice(0, 40))
    setActiveSessionId(entry.id)
    const hasVisualResult = Boolean(
      next.graph ||
      next.additionalGraphs?.length ||
      next.powerGraph ||
      next.survivalGraph ||
      next.timeSeriesGraph ||
      next.imrControlChart ||
      next.subgroupControlChart ||
      next.gageLinearity ||
      next.gageRunChart,
    )
    const hasPlotlyResult = Boolean(
      next.graph ||
      next.additionalGraphs?.length ||
      next.powerGraph ||
      next.survivalGraph ||
      next.timeSeriesGraph ||
      next.power ||
      next.survival ||
      next.timeSeries ||
      next.gageLinearity,
    )
    if (hasVisualResult && !hasPlotlyResult) {
      window.setTimeout(() => {
        const panel = document.getElementById('session')
        if (!panel) return
        if (window.innerWidth <= 1120) {
          panel.scrollIntoView({ behavior: 'smooth', block: 'start' })
        } else {
          panel.scrollTo({ top: panel.scrollHeight, behavior: 'smooth' })
        }
      }, 220)
    } else if (hasPlotlyResult) {
      window.setTimeout(() => {
        const plot = document.querySelector<HTMLDivElement>('#session .session-entry .graph-plot')
        if (plot) {
          revealSessionGraph(plot)
          return
        }
        const panel = document.getElementById('session')
        if (panel && window.innerWidth <= 1120) {
          panel.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      }, 220)
    } else {
      window.setTimeout(() => {
        const panel = document.getElementById('session')
        if (panel && window.innerWidth <= 700) {
          panel.focus({ preventScroll: true })
          panel.scrollIntoView({
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 'instant'
              : 'smooth',
            block: 'start',
          })
        }
      }, 220)
    }
  }

  function revealSessionGraph(plot: HTMLDivElement) {
    window.setTimeout(() => {
      const panel = document.getElementById('session')
      if (!panel || !plot.isConnected) return
      if (window.innerWidth <= 1120) {
        plot.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return
      }
      const top =
        plot.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop
      panel.scrollTo({ top: Math.max(0, top - 12), behavior: 'smooth' })
    }, 250)
  }

  function activateSession(entry: SessionHistoryEntry) {
    setActiveSessionId(entry.id)
    setSessionState(entry.result)
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const plot = document.querySelector<HTMLDivElement>('#session .session-entry .graph-plot')
        if (plot) revealSessionGraph(plot)
      })
    })
  }

  function removeSession(entryId: string) {
    setComparisonIds((current) => current.filter((id) => id !== entryId))
    const remaining = sessionHistory.filter((entry) => entry.id !== entryId)
    setSessionHistory(remaining)
    if (entryId !== activeSessionId) return
    const next = remaining[0]
    setActiveSessionId(next?.id ?? null)
    setSessionState(next?.result ?? null)
  }

  function clearSessionHistory() {
    if (!confirmDiscardAnalysis()) return
    setComparisonIds([])
    setSessionHistory([])
    setActiveSessionId(null)
    setSessionState(null)
  }
  const visibleRowIndexes = useMemo(() => filterRowIndexes(rows, filterQuery), [filterQuery, rows])
  const operationWorksheets = useMemo(
    () =>
      worksheets.map((worksheet) =>
        worksheet.id === activeSheetId ? { ...worksheet, columns, rows } : worksheet,
      ),
    [activeSheetId, columns, rows, worksheets],
  )
  const commands = useMemo<AppCommand[]>(
    () =>
      menuKeys.flatMap((menuKey) =>
        menuContent[menuKey].map((action) => ({
          action,
          group: i18n.t(menuKey, { lng: language }),
          label: i18n.t(actionLabelKeys[action] ?? action, { lng: language }),
          keywords: commandSearchTerms[action] ?? '',
          disabled: action === 'copySession' && !session,
        })),
      ),
    [language, session],
  )
  const filteredCommands = useMemo(() => {
    const terms = normalizeCommandSearch(commandQuery).split(/\s+/).filter(Boolean)
    if (terms.length === 0) return commands
    return commands.filter((command) => {
      const haystack = normalizeCommandSearch(
        `${command.label} ${command.group} ${command.keywords}`,
      )
      return terms.every((term) => haystack.includes(term))
    })
  }, [commandQuery, commands])
  const groupedFilteredCommands = useMemo(() => {
    const groups = new Map<string, AppCommand[]>()
    filteredCommands.forEach((command) => {
      const group = groups.get(command.group) ?? []
      group.push(command)
      groups.set(command.group, group)
    })
    return [...groups.entries()].map(([group, groupCommands]) => ({
      group,
      commands: groupCommands,
    }))
  }, [filteredCommands])
  const dashboardGraphSources = useMemo<DashboardGraphSource[]>(() => {
    const sources: DashboardGraphSource[] = []
    sessionHistory.forEach(({ id, result }) => {
      graphsForSession(result, language).forEach((graph, index) => {
        const displayedGraph = language === 'sv' ? graph : englishLegacyGraph(graph)
        sources.push({
          id: `${id}:${index}`,
          label: `${sessionTitle(result)} · ${displayedGraph.title}`,
          graph: displayedGraph,
        })
      })
    })
    return sources
  }, [language, sessionHistory])

  useEffect(() => {
    setComparisonIds((current) =>
      current.filter((id) => sessionHistory.some((entry) => entry.id === id)),
    )
  }, [sessionHistory])

  useEffect(() => {
    if (sessionHistory.length === 0) {
      setActiveSessionId(null)
      setSessionState(null)
      return
    }
    const persistedId = activeSessionId
    const activeEntry = persistedId
      ? sessionHistory.find((entry) => entry.id === persistedId)
      : undefined
    const nextEntry = activeEntry ?? sessionHistory[0]
    if (activeSessionId !== nextEntry.id) setActiveSessionId(nextEntry.id)
    setSessionState(nextEntry.result)
  }, [activeSessionId, sessionHistory])

  useCoordinatedLocalAutosave(
    activeAnalysisStorageKey,
    initialLocal.active.revision,
    activeSessionId,
  )
  useCoordinatedLocalAutosave(
    analysisComparisonStorageKey,
    initialLocal.comparison.revision,
    JSON.stringify(comparisonIds),
  )
  useCoordinatedLocalAutosave(
    analysisHistoryStorageKey,
    initialLocal.history.revision,
    JSON.stringify(sessionHistory),
  )
  useCoordinatedLocalAutosave(
    dashboardStorageKey,
    initialLocal.dashboard.revision,
    JSON.stringify(dashboardBlocks),
  )
  useCoordinatedLocalAutosave(
    reportSettingsStorageKey,
    initialLocal.report.revision,
    JSON.stringify(reportSettings),
  )

  const virtualizer = useVirtualizer({
    count: visibleRowIndexes.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 36,
    overscan: 10,
  })
  const virtualRows = virtualizer.getVirtualItems()
  const topPadding = virtualRows[0]?.start ?? 0
  const bottomPadding =
    virtualRows.length > 0
      ? virtualizer.getTotalSize() - virtualRows[virtualRows.length - 1].end
      : 0
  const validNumericCount = useMemo(
    () =>
      rows.reduce(
        (count, row) =>
          count +
          columns.filter((column) => column.type === 'numeric' && row[column.id]?.trim()).length,
        0,
      ),
    [columns, rows],
  )

  useEffect(() => {
    const column = columns[activeCell.column]
    if (!column) return
    document
      .querySelector<HTMLInputElement>(`[data-row="${activeCell.row}"][data-column="${column.id}"]`)
      ?.focus()
  }, [activeCell.row, activeCell.column, columns])

  useEffect(() => {
    setSelectionAnchor({ row: 0, column: 0 })
  }, [activeSheetId])

  useEffect(() => {
    if (!isDraggingSelection) return
    const stopDragging = () => setIsDraggingSelection(false)
    window.addEventListener('mouseup', stopDragging)
    window.addEventListener('blur', stopDragging)
    return () => {
      window.removeEventListener('mouseup', stopDragging)
      window.removeEventListener('blur', stopDragging)
    }
  }, [isDraggingSelection])

  useEffect(() => {
    if (!isDraggingFill) return
    const finishFill = () => {
      setIsDraggingFill(false)
      fillCells(fillSourceRef.current, {
        lastRow: fillTargetRef.current.row,
        lastColumn: fillTargetRef.current.column,
      })
    }
    window.addEventListener('mouseup', finishFill)
    window.addEventListener('blur', finishFill)
    return () => {
      window.removeEventListener('mouseup', finishFill)
      window.removeEventListener('blur', finishFill)
    }
  }, [fillCells, isDraggingFill])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    writeLocalStorage('meanstat-theme', theme)
  }, [theme])

  useEffect(() => {
    writeLocalStorage('meanstat-language', 'en')
    void i18n.changeLanguage('en')
  }, [])

  useCoordinatedLocalAutosave('meanstat-project-name', initialLocal.project.revision, projectName)

  useEffect(() => {
    let active = true
    void loadAutosave()
      .then((saved) => {
        if (!active) return
        if (saved) {
          suppressNextAutosaveRef.current = true
          replaceWorkbook(saved)
        }
        setWorkbookSaveState(saved ? 'saved' : 'saving')
        setWorkbookReady(true)
      })
      .catch(() => {
        if (active) {
          setSaveError('Local workbook could not be restored. Browser storage may be unavailable.')
          setWorkbookLoadFailed(true)
          setWorkbookSaveState('error')
          setWorkbookReady(true)
        }
      })
    return () => {
      active = false
    }
  }, [replaceWorkbook])

  useEffect(() => {
    if (!workbookReady || workbookLoadFailed || isDeletingProject) return
    if (suppressNextAutosaveRef.current) {
      suppressNextAutosaveRef.current = false
      return
    }
    const revision = ++saveRevisionRef.current
    pendingWorkbookSaveRef.current = true
    setWorkbookSaveState('saving')
    const timer = window.setTimeout(() => {
      if (restoreInProgressRef.current) return
      const state = useWorkbookStore.getState()
      void saveAutosave(workbookDocument(state))
        .then(() => {
          if (revision !== saveRevisionRef.current) return
          pendingWorkbookSaveRef.current = false
          setSavedAt(new Date())
          setSaveError(null)
          setWorkbookSaveState('saved')
        })
        .catch((error: unknown) => {
          if (revision !== saveRevisionRef.current) return
          setSaveError(
            error instanceof AutosaveConflictError
              ? error.message
              : 'Autosave could not be written. Check browser storage permissions or quota.',
          )
          setWorkbookSaveState('error')
        })
    }, 700)
    return () => window.clearTimeout(timer)
  }, [
    activeSheetId,
    columns,
    isDeletingProject,
    rows,
    workbookReady,
    workbookLoadFailed,
    worksheets,
  ])

  useEffect(() => {
    if (!workbookReady || workbookLoadFailed) return
    const flushAutosave = () => {
      if (
        suppressNextAutosaveRef.current ||
        restoreInProgressRef.current ||
        !pendingWorkbookSaveRef.current
      )
        return
      void saveAutosave(workbookDocument(useWorkbookStore.getState())).catch((error: unknown) => {
        setSaveError(
          error instanceof AutosaveConflictError
            ? error.message
            : 'Autosave could not be written. Check browser storage permissions or quota.',
        )
        setWorkbookSaveState('error')
      })
    }
    window.addEventListener('pagehide', flushAutosave)
    window.addEventListener('beforeunload', flushAutosave)
    return () => {
      window.removeEventListener('pagehide', flushAutosave)
      window.removeEventListener('beforeunload', flushAutosave)
    }
  }, [workbookReady, workbookLoadFailed])

  useEffect(() => {
    const warnUnsaved = (event: BeforeUnloadEvent) => {
      if (restoreInProgressRef.current) return
      if (
        saveError ||
        hasDraft ||
        pendingWorkbookSaveRef.current ||
        (isRecordingMacro && macroRecording.length > 0) ||
        hasPendingLocalWrites() ||
        Object.keys(storageFailures()).length > 0
      ) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', warnUnsaved)
    return () => window.removeEventListener('beforeunload', warnUnsaved)
  }, [saveError, hasDraft, isRecordingMacro, macroRecording.length])

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (event: globalThis.PointerEvent) => {
      const target = event.target
      if (target instanceof Element && target.closest('.menubar, .menu-popover')) return
      setMenuOpen(null)
    }
    const onKeyboard = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMenuOpen(null)
        document.querySelector<HTMLButtonElement>(`.menu-button[aria-expanded="false"]`)?.focus()
        return
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
      const items = Array.from(
        document.querySelectorAll<HTMLButtonElement>('.menu-popover [role="menuitem"]'),
      ).filter((item) => !item.disabled)
      if (items.length === 0) return
      event.preventDefault()
      const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement)
      const nextIndex =
        event.key === 'ArrowDown'
          ? (currentIndex + 1 + items.length) % items.length
          : (currentIndex - 1 + items.length) % items.length
      items[nextIndex].focus()
    }
    window.requestAnimationFrame(() => {
      document
        .querySelector<HTMLButtonElement>('.menu-popover [role="menuitem"]:not(:disabled)')
        ?.focus()
    })
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyboard)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyboard)
    }
  }, [menuOpen])

  useEffect(() => {
    const listener = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setMenuOpen(null)
        setCommandQuery('')
        setCommandIndex(0)
        setCommandPaletteOpen(true)
        return
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        const focusedCell = document.activeElement
        if (focusedCell instanceof HTMLInputElement && focusedCell.classList.contains('cell-input'))
          focusedCell.blur()
        if (event.shiftKey) redo()
        else undo()
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        const focusedCell = document.activeElement
        if (focusedCell instanceof HTMLInputElement && focusedCell.classList.contains('cell-input'))
          focusedCell.blur()
        redo()
      }
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [redo, undo])

  useEffect(() => {
    setCommandIndex(0)
  }, [commandQuery, commandPaletteOpen])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2800)
    return () => window.clearTimeout(timer)
  }, [toast])

  const activeColumn = columns[activeCell.column]
  useEffect(() => {
    if (formulaEditing) return
    setFormulaDraft(rows[activeCell.row]?.[activeColumn?.id ?? ''] ?? '')
  }, [activeCell.row, activeCell.column, activeColumn?.id, rows, formulaEditing])
  const selectedBounds = selectionBounds(selectionAnchor, activeCell)
  const activeWorksheet = worksheets.find((worksheet) => worksheet.id === activeSheetId)
  const graphCount = dashboardGraphSources.length
  const analysisDialogKey = `${activeSheetId}:${targetColumn}:${columns
    .map((column) => `${column.id}:${column.type}`)
    .join('|')}`
  const worksheetName = (worksheet: WorksheetSnapshot) =>
    worksheet.id === 'worksheet-1' && worksheet.name === 'Arbetsblad 1'
      ? t('sheet')
      : worksheet.name
  const isSwedish = language === 'sv'
  const numericColumns = useMemo(
    () => columns.filter((column) => column.type === 'numeric'),
    [columns],
  )
  useEffect(() => {
    if (numericColumns.some((column) => column.id === targetColumn)) return
    setTargetColumn(numericColumns[0]?.id ?? '')
  }, [numericColumns, targetColumn])
  const categoryColumns = useMemo(
    () => columns.filter((column) => column.type === 'text'),
    [columns],
  )

  async function runAnalysis(columnId = targetColumn) {
    const column = columns.find((item) => item.id === columnId)
    if (!column || column.type !== 'numeric') {
      setToast('Select a numeric column for descriptive statistics.')
      return
    }
    const values = rows.map((row) => {
      const raw = row[column.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const summary = await statsWorker.describe(values)
      setSession({
        title: 'Descriptive statistics',
        columnName: column.name,
        summary,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The analysis could not be completed.')
    }
  }

  async function runNonparametricAnalysis(request: NonparametricRequest) {
    try {
      let result: NonparametricResult
      let columnName: string
      if (request.kind === 'mannWhitney' || request.kind === 'exactMannWhitney') {
        const firstColumn = columns.find((column) => column.id === request.column1)
        const secondColumn = columns.find((column) => column.id === request.column2)
        if (!firstColumn || !secondColumn) throw new Error('Choose both numeric group columns.')
        const first = rows.map((row) => {
          const raw = row[firstColumn.id]?.trim()
          return raw ? Number(raw.replace(',', '.')) : null
        })
        const second = rows.map((row) => {
          const raw = row[secondColumn.id]?.trim()
          return raw ? Number(raw.replace(',', '.')) : null
        })
        result = {
          kind: request.kind,
          result:
            request.kind === 'exactMannWhitney'
              ? await statsWorker.exactMannWhitney(first, second, request.alpha)
              : await statsWorker.mannWhitney(first, second, request.alpha),
        }
        columnName = `${firstColumn.name} · ${secondColumn.name}`
      } else if (request.kind === 'kruskalWallis') {
        const measurement = columns.find((column) => column.id === request.measurement)
        const group = columns.find((column) => column.id === request.group)
        if (!measurement || !group) throw new Error('Choose measurement and group columns.')
        const values = rows.map((row) => {
          const raw = row[measurement.id]?.trim()
          return raw ? Number(raw.replace(',', '.')) : null
        })
        result = {
          kind: request.kind,
          result: await statsWorker.kruskalWallis(
            values,
            rows.map((row) => row[group.id] ?? null),
            request.alpha,
          ),
        }
        columnName = `${measurement.name} · ${group.name}`
      } else if (request.kind === 'moodMedian') {
        const measurement = columns.find((column) => column.id === request.measurement)
        const group = columns.find((column) => column.id === request.group)
        if (!measurement || !group) throw new Error('Choose measurement and group columns.')
        const values = rows.map((row) => {
          const raw = row[measurement.id]?.trim()
          return raw ? Number(raw.replace(',', '.')) : null
        })
        result = {
          kind: request.kind,
          result: await statsWorker.moodMedian(
            values,
            rows.map((row) => row[group.id] ?? null),
            request.alpha,
          ),
        }
        columnName = `${measurement.name} · ${group.name}`
      } else if (request.kind === 'friedman') {
        const treatments = request.treatments.map((id) =>
          columns.find((column) => column.id === id),
        )
        if (treatments.some((column) => !column || column.type !== 'numeric')) {
          throw new Error('Choose valid numeric treatment columns.')
        }
        const validTreatments = treatments as SheetColumn[]
        const treatmentValues = validTreatments.map((column) =>
          rows.map((row) => {
            const raw = row[column.id]?.trim()
            return raw ? Number(raw.replace(',', '.')) : null
          }),
        )
        result = {
          kind: request.kind,
          result: await statsWorker.friedman(
            treatmentValues,
            validTreatments.map((column) => column.name),
            request.alpha,
          ),
        }
        columnName = validTreatments.map((column) => column.name).join(' · ')
      } else {
        const column = columns.find((item) => item.id === request.column)
        if (!column || column.type !== 'numeric') throw new Error('Choose a numeric column.')
        const values = rows.map((row) => {
          const raw = row[column.id]?.trim()
          return raw ? Number(raw.replace(',', '.')) : null
        })
        if (request.kind === 'sign') {
          result = {
            kind: request.kind,
            result: await statsWorker.signTest(values, request.median, request.alpha),
          }
        } else if (request.kind === 'wilcoxon') {
          result = {
            kind: request.kind,
            result: await statsWorker.wilcoxonSignedRank(values, request.median, request.alpha),
          }
        } else {
          result = { kind: request.kind, result: await statsWorker.runsTest(values, request.alpha) }
        }
        columnName = column.name
      }
      setSession({
        title: language === 'sv' ? 'Icke-parametriskt test' : 'Nonparametric test',
        columnName,
        nonparametric: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'Nonparametric test could not be completed.',
      )
    }
  }

  async function runResamplingAnalysis(request: ResamplingRequest) {
    try {
      let result: ResamplingResult
      let columnName: string
      if (request.kind === 'bootstrap') {
        const column = columns.find((item) => item.id === request.column)
        if (!column || column.type !== 'numeric') throw new Error('Choose a numeric column.')
        const values = rows.map((row) => {
          const raw = row[column.id]?.trim()
          return raw ? Number(raw.replace(',', '.')) : null
        })
        result = {
          kind: 'bootstrap',
          result: await statsWorker.bootstrapInterval(
            values,
            request.statistic,
            request.resamples,
            request.seed,
            request.alpha,
          ),
        }
        columnName = column.name
      } else {
        const firstColumn = columns.find((column) => column.id === request.column1)
        const secondColumn = columns.find((column) => column.id === request.column2)
        if (
          !firstColumn ||
          !secondColumn ||
          firstColumn.type !== 'numeric' ||
          secondColumn.type !== 'numeric'
        ) {
          throw new Error('Choose two numeric columns.')
        }
        const first = rows.map((row) => {
          const raw = row[firstColumn.id]?.trim()
          return raw ? Number(raw.replace(',', '.')) : null
        })
        const second = rows.map((row) => {
          const raw = row[secondColumn.id]?.trim()
          return raw ? Number(raw.replace(',', '.')) : null
        })
        result = {
          kind: 'permutation',
          result: await statsWorker.permutationDifference(
            first,
            second,
            request.permutations,
            request.seed,
            request.alpha,
            request.statistic,
          ),
        }
        columnName = `${firstColumn.name} − ${secondColumn.name}`
      }
      setSession({
        title: language === 'sv' ? 'Resamplingstest' : 'Resampling analysis',
        columnName,
        resampling: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'Resampling analysis could not be completed.',
      )
    }
  }

  async function standardizeSelectedColumn() {
    const column = columns.find((item) => item.id === targetColumn)
    if (!column || column.type !== 'numeric') {
      setToast('Select a numeric column for standardization.')
      return
    }
    const values = rows.map((row) => {
      const raw = row[column.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const result = await statsWorker.standardize(values)
      const name = `Z(${column.name})`
      const newColumnId = appendNumericColumn(
        name,
        result.values.map((value) => (value === null ? '' : String(value))),
      )
      setToast(`${name} saved in ${newColumnId}.`)
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The column could not be standardized.')
    }
  }

  function addCalculatedColumn(result: CalculatedColumn) {
    const columnId = appendNumericColumn(
      result.name,
      result.values.map((value) => (value === null ? '' : String(value))),
    )
    setTargetColumn(columnId)
    setToast(
      language === 'sv'
        ? `${result.name} lagrad i ${columnId}.`
        : `${result.name} stored in ${columnId}.`,
    )
  }

  async function runOneSampleTAnalysis(columnId: string, hypothesizedMean: number, alpha: number) {
    const column = columns.find((item) => item.id === columnId)
    if (!column || column.type !== 'numeric') {
      setToast('Select a numeric column for the one-sample t-test.')
      return
    }
    const values = rows.map((row) => {
      const raw = row[column.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.oneSampleT(values, hypothesizedMean, alpha),
        statsWorker.describe(values),
      ])
      setSession({
        title: 'One-sample t-test',
        columnName: column.name,
        summary,
        oneSampleT: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The t-test could not be completed.')
    }
  }

  async function runOneSampleZAnalysis(
    columnId: string,
    hypothesizedMean: number,
    knownStandardDeviation: number,
    alpha: number,
  ) {
    const column = columns.find((item) => item.id === columnId)
    if (!column || column.type !== 'numeric') {
      setToast('Select a numeric column for the one-sample Z-test.')
      return
    }
    const values = rows.map((row) => {
      const raw = row[column.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.oneSampleZ(values, hypothesizedMean, knownStandardDeviation, alpha),
        statsWorker.describe(values),
      ])
      setSession({
        title: 'One-sample Z-test',
        columnName: column.name,
        summary,
        oneSampleZ: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The Z-test could not be completed.')
    }
  }

  async function runTwoSampleZAnalysis(
    columnId1: string,
    columnId2: string,
    sigma1: number,
    sigma2: number,
    hypothesizedDifference: number,
    alpha: number,
  ) {
    const column1 = columns.find((item) => item.id === columnId1)
    const column2 = columns.find((item) => item.id === columnId2)
    if (!column1 || !column2 || column1.type !== 'numeric' || column2.type !== 'numeric') {
      setToast('Select two numeric columns for the two-sample Z-test.')
      return
    }
    const values1 = rows.map((row) => {
      const raw = row[column1.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const values2 = rows.map((row) => {
      const raw = row[column2.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.twoSampleZ(values1, values2, sigma1, sigma2, hypothesizedDifference, alpha),
        statsWorker.describe(values1),
      ])
      setSession({
        title: 'Two-sample Z-test',
        columnName: `${column1.name} − ${column2.name}`,
        summary,
        twoSampleZ: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The Z-test could not be completed.')
    }
  }

  async function runRyanJoinerAnalysis(columnId: string, alpha: number) {
    const column = columns.find((item) => item.id === columnId)
    if (!column || column.type !== 'numeric') {
      setToast('Select a numeric column for the Ryan-Joiner test.')
      return
    }
    const values = rows.map((row) => {
      const raw = row[column.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.ryanJoiner(values, alpha),
        statsWorker.describe(values),
      ])
      setSession({
        title: 'Ryan-Joiner normality test',
        columnName: column.name,
        summary,
        ryanJoiner: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Ryan-Joiner test could not be completed.')
    }
  }

  async function runNormalKSAnalysis(columnId: string, mean: number, standardDeviation: number) {
    const column = columns.find((item) => item.id === columnId)
    if (!column || column.type !== 'numeric') {
      setToast('Select a numeric column for the Kolmogorov-Smirnov test.')
      return
    }
    const values = rows.map((row) => {
      const raw = row[column.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.normalKolmogorovSmirnov(values, mean, standardDeviation),
        statsWorker.describe(values),
      ])
      setSession({
        title: 'Kolmogorov-Smirnov normality test',
        columnName: column.name,
        summary,
        normalKS: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'The normality test could not be completed.',
      )
    }
  }

  async function runNormalADAnalysis(columnId: string, alpha: number) {
    const column = columns.find((item) => item.id === columnId)
    if (!column || column.type !== 'numeric') {
      setToast('Select a numeric column for the Anderson-Darling test.')
      return
    }
    const values = rows.map((row) => {
      const raw = row[column.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.normalAndersonDarling(values, alpha),
        statsWorker.describe(values),
      ])
      setSession({
        title: 'Anderson-Darling normality test',
        columnName: column.name,
        summary,
        normalAD: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error
          ? error.message
          : 'The Anderson-Darling test could not be completed.',
      )
    }
  }

  async function runProcessCapability(
    columnId: string,
    lowerSpecLimit: number,
    upperSpecLimit: number,
    target: number | null,
    subgroupSize: number | null = null,
    distribution:
      | 'normal'
      | 'lognormal'
      | 'weibull'
      | 'exponential'
      | 'gamma'
      | 'attribute'
      | 'poisson' = 'normal',
  ) {
    const column = columns.find((item) => item.id === columnId)
    if (!column || column.type !== 'numeric') {
      setToast('Select a numeric column for process capability analysis.')
      return
    }
    const values = rows.map((row) => {
      const raw = row[column.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const result =
        distribution === 'attribute'
          ? await statsWorker.binomialProcessCapability(values, subgroupSize ?? 100)
          : distribution === 'poisson'
            ? await statsWorker.poissonProcessCapability(values)
            : distribution === 'lognormal' ||
                distribution === 'weibull' ||
                distribution === 'exponential' ||
                distribution === 'gamma'
              ? await statsWorker.nonNormalProcessCapability(
                  values,
                  distribution,
                  lowerSpecLimit,
                  upperSpecLimit,
                  target,
                )
              : subgroupSize === null
                ? await statsWorker.normalProcessCapability(
                    values,
                    lowerSpecLimit,
                    upperSpecLimit,
                    target,
                  )
                : await statsWorker.subgroupProcessCapability(
                    values,
                    subgroupSize,
                    lowerSpecLimit,
                    upperSpecLimit,
                    target,
                  )
      setSession({
        title:
          distribution === 'lognormal'
            ? 'Process capability (lognormal)'
            : distribution === 'weibull'
              ? 'Process capability (Weibull)'
              : distribution === 'exponential'
                ? 'Process capability (exponential)'
                : distribution === 'gamma'
                  ? 'Process capability (gamma)'
                  : distribution === 'attribute'
                    ? 'Process capability (attribute)'
                    : distribution === 'poisson'
                      ? 'Process capability (Poisson)'
                      : subgroupSize === null
                        ? 'Process capability (normal)'
                        : 'Process capability (subgroups)',
        columnName: column.name,
        processCapability: result,
        additionalGraphs:
          distribution === 'attribute' || distribution === 'poisson'
            ? [
                {
                  kind: 'histogram',
                  title: 'Process Sixpack · defect counts',
                  xTitle: 'Defects',
                  yTitle: 'Frequency',
                  sampleCount: values.filter((value): value is number => value !== null).length,
                  cumulativeAxis: false,
                  data: [
                    {
                      type: 'histogram',
                      name: 'Defects',
                      x: values.filter((value): value is number => value !== null),
                    },
                  ],
                },
              ]
            : [
                {
                  kind: 'histogram',
                  title: 'Process Sixpack · histogram',
                  xTitle: 'Measurement',
                  yTitle: 'Frequency',
                  sampleCount: values.filter((value): value is number => value !== null).length,
                  cumulativeAxis: false,
                  data: [
                    {
                      type: 'histogram',
                      name: 'Measurements',
                      x: values.filter((value): value is number => value !== null),
                    },
                  ],
                },
                {
                  kind: 'timeSeries',
                  title: 'Process Sixpack · individuals',
                  xTitle: 'Observation',
                  yTitle: 'Measurement',
                  sampleCount: values.filter((value): value is number => value !== null).length,
                  cumulativeAxis: false,
                  data: [
                    {
                      type: 'scatter',
                      mode: 'lines+markers',
                      name: 'Individuals',
                      x: values.map((_, index) => index + 1),
                      y: values.map((value) => value ?? 0),
                    },
                  ],
                },
              ],
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'The capability analysis could not be completed.',
      )
    }
  }

  async function runImrControlChartAnalysis(columnId: string, ruleSet: ImrRuleSet) {
    const column = columns.find((item) => item.id === columnId)
    if (!column || column.type !== 'numeric') {
      setToast('Select a numeric column for the I-MR chart.')
      return
    }
    const values = rows.map((row) => {
      const raw = row[column.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const result = await statsWorker.imrControlChart(values, ruleSet)
      setSession({
        title: 'I-MR control chart',
        columnName: column.name,
        imrControlChart: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The I-MR chart could not be calculated.')
    }
  }

  async function runGageRrAnalysis(request: GageRrRequest) {
    if (request.kind === 'expanded') {
      const partColumn = columns.find((column) => column.id === request.partColumnId)
      const operatorColumn = columns.find((column) => column.id === request.operatorColumnId)
      const conditionColumn = columns.find((column) => column.id === request.conditionColumnId)
      const measurementColumn = columns.find((column) => column.id === request.measurementColumnId)
      if (
        !partColumn ||
        !operatorColumn ||
        !conditionColumn ||
        !measurementColumn ||
        partColumn.type === 'numeric' ||
        operatorColumn.type === 'numeric' ||
        conditionColumn.type === 'numeric' ||
        measurementColumn.type !== 'numeric' ||
        new Set([partColumn.id, operatorColumn.id, conditionColumn.id]).size !== 3
      ) {
        setToast(
          'Select three separate text factors and a numeric measurement for Expanded Gage R&R.',
        )
        return
      }
      try {
        const result = await statsWorker.expandedGageRr({
          parts: rows.map((row) => row[partColumn.id]?.trim() || null),
          operators: rows.map((row) => row[operatorColumn.id]?.trim() || null),
          conditions: rows.map((row) => row[conditionColumn.id]?.trim() || null),
          measurements: rows.map((row) => {
            const raw = row[measurementColumn.id]?.trim()
            return raw ? Number(raw.replace(',', '.')) : null
          }),
          tolerance: request.tolerance,
        })
        setSession({
          title: 'Gage R&R (expanded)',
          columnName: `${measurementColumn.name} · ${partColumn.name} · ${operatorColumn.name} · ${conditionColumn.name}`,
          expandedGageRr: result,
          createdAt: new Date(),
        })
      } catch (error) {
        setToast(
          error instanceof Error ? error.message : 'Expanded Gage R&R could not be calculated.',
        )
      }
      return
    }
    const batchColumnId =
      request.kind === 'destructive' ? request.batchColumnId : request.partColumnId
    const batchColumn = columns.find((column) => column.id === batchColumnId)
    const operatorColumn = columns.find((column) => column.id === request.operatorColumnId)
    const specimenColumn =
      request.kind === 'destructive'
        ? columns.find((column) => column.id === request.specimenColumnId)
        : undefined
    const measurementColumn = columns.find((column) => column.id === request.measurementColumnId)
    if (
      !batchColumn ||
      !operatorColumn ||
      !measurementColumn ||
      batchColumn.type === 'numeric' ||
      operatorColumn.type === 'numeric' ||
      measurementColumn.type !== 'numeric' ||
      (request.kind === 'destructive' && (!specimenColumn || specimenColumn.type === 'numeric'))
    ) {
      setToast('Select part/batch, operator, and numeric measurement columns for Gage R&R.')
      return
    }
    const measurements = rows.map((row) => {
      const raw = row[measurementColumn.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      let gageRr: GageRrResult
      if (request.kind === 'destructive') {
        const result = await statsWorker.destructiveGageRr({
          batches: rows.map((row) => row[batchColumn.id]?.trim() || null),
          operators: rows.map((row) => row[operatorColumn.id]?.trim() || null),
          specimenIds: rows.map((row) => row[specimenColumn!.id]?.trim() || null),
          measurements,
          tolerance: request.tolerance,
        })
        gageRr = result.analysis
      } else {
        gageRr = await statsWorker.crossedGageRr({
          parts: rows.map((row) => row[batchColumn.id]?.trim() || null),
          operators: rows.map((row) => row[operatorColumn.id]?.trim() || null),
          measurements,
          tolerance: request.tolerance,
        })
      }
      setSession({
        title: request.kind === 'destructive' ? 'Gage R&R (destructive)' : 'Gage R&R (crossed)',
        columnName: `${measurementColumn.name} · ${batchColumn.name} · ${operatorColumn.name}`,
        gageRr,
        gageRrDesign: request.kind,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Gage R&R could not be calculated.')
    }
  }

  async function runGageStudy(request: GageStudyRequest) {
    try {
      if (request.kind === 'type1') {
        const measurementColumn = columns.find(
          (column) => column.id === request.measurementColumnId,
        )
        if (!measurementColumn || measurementColumn.type !== 'numeric') {
          throw new Error('Select a numeric measurement column.')
        }
        const measurements = rows.map((row) => {
          const raw = row[measurementColumn.id]?.trim()
          return raw ? Number(raw.replace(',', '.')) : null
        })
        const result = await statsWorker.type1GageStudy({
          measurements,
          referenceValue: request.referenceValue,
          tolerance: request.tolerance,
          alpha: request.alpha,
        })
        setSession({
          title: language === 'sv' ? 'Type 1 Gage Study' : 'Type 1 Gage Study',
          columnName: measurementColumn.name,
          type1Gage: result,
          createdAt: new Date(),
        })
      } else if (request.kind === 'linearity') {
        const referenceColumn = columns.find((column) => column.id === request.referenceColumnId)
        const measurementColumn = columns.find(
          (column) => column.id === request.measurementColumnId,
        )
        if (
          !referenceColumn ||
          !measurementColumn ||
          referenceColumn.type !== 'numeric' ||
          measurementColumn.type !== 'numeric' ||
          referenceColumn.id === measurementColumn.id
        ) {
          throw new Error('Select two different numeric reference and measurement columns.')
        }
        const readColumn = (columnId: string) =>
          rows.map((row) => {
            const raw = row[columnId]?.trim()
            return raw ? Number(raw.replace(',', '.')) : null
          })
        const result = await statsWorker.gageLinearityAndBias({
          referenceValues: readColumn(referenceColumn.id),
          measurements: readColumn(measurementColumn.id),
          alpha: request.alpha,
        })
        setSession({
          title: language === 'sv' ? 'Bias / Linearity' : 'Bias / Linearity',
          columnName: `${measurementColumn.name} · ${referenceColumn.name}`,
          gageLinearity: result,
          createdAt: new Date(),
        })
      } else if (request.kind === 'runChart') {
        const partColumn = columns.find((column) => column.id === request.partColumnId)
        const operatorColumn = columns.find((column) => column.id === request.operatorColumnId)
        const measurementColumn = columns.find(
          (column) => column.id === request.measurementColumnId,
        )
        if (
          !partColumn ||
          !operatorColumn ||
          !measurementColumn ||
          partColumn.type === 'numeric' ||
          operatorColumn.type === 'numeric' ||
          measurementColumn.type !== 'numeric'
        ) {
          throw new Error('Select text columns for part/operator and a numeric measurement.')
        }
        const result = await statsWorker.gageRunChart({
          parts: rows.map((row) => row[partColumn.id]?.trim() || null),
          operators: rows.map((row) => row[operatorColumn.id]?.trim() || null),
          measurements: rows.map((row) => {
            const raw = row[measurementColumn.id]?.trim()
            return raw ? Number(raw.replace(',', '.')) : null
          }),
        })
        const graph: GraphModel = {
          stableKey: result,
          kind: 'timeSeries',
          title: 'Gage Run Chart',
          xTitle: language === 'sv' ? 'Del · replikat' : 'Part · replicate',
          yTitle: measurementColumn.name,
          sampleCount: result.measurementCount,
          cumulativeAxis: false,
          data: result.operators.map((series) => ({
            type: 'scatter',
            mode: 'lines+markers',
            name: series.operator,
            x: series.points.map((point) => `${point.part} · ${point.replicate}`),
            y: series.points.map((point) => point.measurement),
          })),
        }
        setSession({
          title: language === 'sv' ? 'Gage Run Chart' : 'Gage Run Chart',
          columnName: `${measurementColumn.name} · ${partColumn.name} · ${operatorColumn.name}`,
          gageRunChart: result,
          graph,
          createdAt: new Date(),
        })
      } else {
        const partColumn = columns.find((column) => column.id === request.partColumnId)
        const operatorColumn = columns.find((column) => column.id === request.operatorColumnId)
        const measurementColumn = columns.find(
          (column) => column.id === request.measurementColumnId,
        )
        if (
          !partColumn ||
          !operatorColumn ||
          !measurementColumn ||
          partColumn.type === 'numeric' ||
          operatorColumn.type === 'numeric' ||
          measurementColumn.type !== 'numeric'
        ) {
          throw new Error('Select nested text columns for part/operator and a numeric measurement.')
        }
        const result = await statsWorker.nestedGageRr({
          parts: rows.map((row) => row[partColumn.id]?.trim() || null),
          operators: rows.map((row) => row[operatorColumn.id]?.trim() || null),
          measurements: rows.map((row) => {
            const raw = row[measurementColumn.id]?.trim()
            return raw ? Number(raw.replace(',', '.')) : null
          }),
          tolerance: request.tolerance,
        })
        setSession({
          title: language === 'sv' ? 'Nested Gage R&R' : 'Nested Gage R&R',
          columnName: `${measurementColumn.name} · ${partColumn.name} · ${operatorColumn.name}`,
          nestedGageRr: result,
          createdAt: new Date(),
        })
      }
    } catch (error) {
      setToast(
        error instanceof Error
          ? error.message
          : language === 'sv'
            ? 'Gage-studien kunde inte beräknas.'
            : 'The gage study could not be calculated.',
      )
    }
  }

  async function runAttributeAgreement(request: AttributeAgreementRequest) {
    try {
      const itemColumn = columns.find((column) => column.id === request.itemColumnId)
      const referenceColumn = request.referenceColumnId
        ? columns.find((column) => column.id === request.referenceColumnId)
        : undefined
      const raterColumns = request.raterColumnIds.map((id) =>
        columns.find((column) => column.id === id),
      )
      if (
        !itemColumn ||
        raterColumns.length < 2 ||
        raterColumns.some((column) => !column) ||
        request.raterColumnIds.includes(request.itemColumnId) ||
        (referenceColumn && request.raterColumnIds.includes(referenceColumn.id))
      ) {
        throw new Error(
          'Select an item ID, at least two appraisers, and a separate optional standard column.',
        )
      }
      const result = await statsWorker.analyzeAttributeAgreement({
        items: rows.map((row) => row[itemColumn.id] ?? null),
        reference: referenceColumn ? rows.map((row) => row[referenceColumn.id] ?? null) : undefined,
        raters: raterColumns.map((column) => ({
          name: column!.name,
          ratings: rows.map((row) => row[column!.id] ?? null),
        })),
        weighting: request.weighting === 'none' ? undefined : request.weighting,
        categoryOrder: request.weighting === 'none' ? undefined : request.categoryOrder,
      })
      setSession({
        title: language === 'sv' ? 'Attributöverensstämmelse' : 'Attribute Agreement Analysis',
        columnName: `${itemColumn.name} · ${raterColumns.map((column) => column!.name).join(' · ')}`,
        attributeAgreement: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error
          ? error.message
          : language === 'sv'
            ? 'Attributöverensstämmelsen kunde inte beräknas.'
            : 'Attribute agreement could not be calculated.',
      )
    }
  }

  async function runSubgroupControlChartAnalysis(
    kind: SubgroupChartKind,
    groupColumnId: string,
    measurementColumnId: string,
  ) {
    const groupColumn = columns.find((column) => column.id === groupColumnId)
    const measurementColumn = columns.find((column) => column.id === measurementColumnId)
    if (!groupColumn || !measurementColumn || measurementColumn.type !== 'numeric') {
      setToast('Select a subgroup column and a numeric measurement.')
      return
    }
    const groups = rows.map((row) => row[groupColumn.id]?.trim() || null)
    const measurements = rows.map((row) => {
      const raw = row[measurementColumn.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const result = await statsWorker.subgroupControlChart(groups, measurements, kind)
      setSession({
        title: kind === 'xbar-r' ? 'Xbar-R control chart' : 'Xbar-S control chart',
        columnName: `${measurementColumn.name} · ${groupColumn.name}`,
        subgroupControlChart: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'The subgroup chart could not be calculated.',
      )
    }
  }

  async function runAdvancedControlChart(request: AdvancedControlChartRequest) {
    const readNumeric = (columnId: string) => {
      const column = columns.find((item) => item.id === columnId)
      if (!column || column.type !== 'numeric') return null
      return rows.map((row) => {
        const raw = row[column.id]?.trim()
        return raw ? Number(raw.replace(',', '.')) : null
      })
    }

    try {
      let advancedControlChart: AdvancedControlChartResult
      let columnName: string
      if (request.kind === 'attribute') {
        const counts = readNumeric(request.countColumnId)
        if (!counts) throw new Error('Select a numeric defects column.')
        let result
        if (request.chartKind === 'c') {
          result = await statsWorker.attributeControlChart(
            'c',
            counts.map((value) => value ?? Number.NaN),
          )
          columnName = columns.find((column) => column.id === request.countColumnId)?.name ?? ''
        } else if (request.chartKind === 'np') {
          result = await statsWorker.attributeControlChart(
            'np',
            counts.map((value) => value ?? Number.NaN),
            Array.from({ length: rows.length }, () => request.constantSampleSize ?? Number.NaN),
          )
          columnName = columns.find((column) => column.id === request.countColumnId)?.name ?? ''
        } else {
          const sizeColumnId = request.sizeColumnId
          const sizes = sizeColumnId ? readNumeric(sizeColumnId) : null
          if (!sizes || !sizeColumnId) throw new Error('Select a column for sample size/units.')
          result = await statsWorker.attributeControlChart(
            request.chartKind,
            counts.map((value) => value ?? Number.NaN),
            sizes.map((value) => value ?? Number.NaN),
          )
          columnName = `${columns.find((column) => column.id === request.countColumnId)?.name ?? ''} · ${columns.find((column) => column.id === sizeColumnId)?.name ?? ''}`
        }
        advancedControlChart = { kind: 'attribute', result }
      } else {
        const values = readNumeric(request.columnId)
        if (!values) throw new Error('Select a numeric measurement column.')
        if (request.kind === 'cusum') {
          advancedControlChart = {
            kind: 'cusum',
            result: await statsWorker.cusumControlChart(
              values,
              request.target,
              request.sigma,
              request.referenceValue,
              request.decisionInterval,
            ),
          }
        } else if (request.kind === 'ewma') {
          advancedControlChart = {
            kind: 'ewma',
            result: await statsWorker.ewmaControlChart(
              values,
              request.target,
              request.sigma,
              request.lambda,
              request.width,
            ),
          }
        } else if (request.kind === 'zone') {
          advancedControlChart = {
            kind: 'zone',
            result: await statsWorker.zoneControlChart(values, request.target, request.sigma),
          }
        } else {
          advancedControlChart = {
            kind: 'zmr',
            result: await statsWorker.zMrControlChart(values, request.target, request.sigma),
          }
        }
        columnName = columns.find((column) => column.id === request.columnId)?.name ?? ''
      }

      const chartLabels: Record<AttributeControlChartKind, string> = {
        p: 'P chart',
        pPrime: 'P′ chart (Laney)',
        np: 'NP chart',
        c: 'C chart',
        u: 'U chart',
        uPrime: 'U′ chart (Laney)',
      }
      const title =
        advancedControlChart.kind === 'attribute'
          ? chartLabels[advancedControlChart.result.kind]
          : advancedControlChart.kind.toUpperCase()
      setSession({
        title,
        columnName,
        advancedControlChart,
        graph: advancedControlChartGraph(advancedControlChart, language),
        ...(advancedControlChart.kind === 'zmr'
          ? { additionalGraphs: [zMrMovingRangeGraph(advancedControlChart.result, language)] }
          : {}),
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'The control chart could not be calculated.',
      )
    }
  }

  async function runGraphAnalysis(selection: GraphSelection, addToDashboard = false) {
    const valueColumn = columns.find((column) => column.id === selection.valueColumnId)
    const xColumn = columns.find((column) => column.id === selection.xColumnId)
    const yColumn = columns.find((column) => column.id === selection.yColumnId)
    const zColumn = columns.find((column) => column.id === selection.zColumnId)
    const categoryColumn = columns.find((column) => column.id === selection.categoryColumnId)
    const readNumeric = (columnId: string | undefined) => {
      if (!columnId) return undefined
      return rows.map((row) => {
        const raw = row[columnId]?.trim()
        return raw ? Number(raw.replace(',', '.')) : null
      })
    }
    const names = [valueColumn, xColumn, yColumn, zColumn, categoryColumn]
      .filter((column): column is SheetColumn => column !== undefined)
      .map((column) => column.name)
    try {
      const graph = await statsWorker.buildGraph({
        kind: selection.kind,
        values: readNumeric(
          selection.kind === 'scatter' ||
            selection.kind === 'bubble' ||
            selection.kind === 'scatter3d'
            ? selection.yColumnId
            : selection.valueColumnId,
        ),
        xValues: readNumeric(selection.xColumnId),
        zValues: readNumeric(selection.zColumnId),
        categories: categoryColumn
          ? rows.map((row) => row[categoryColumn.id]?.trim() || null)
          : undefined,
        language,
      })
      if (addToDashboard) {
        const snapshot = structuredClone(graph)
        delete snapshot.stableKey
        setDashboardBlocks((current) => [
          ...current,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            kind: 'chart',
            title: graph.title,
            graph: snapshot,
            layout: 'standard',
          },
        ])
        setToast(
          language === 'sv' ? 'Grafen lades till i dashboarden.' : 'Graph added to the dashboard.',
        )
      } else {
        setSession({
          title: graph.title,
          columnName: names.join(' · '),
          graph,
          createdAt: new Date(),
        })
      }
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The chart could not be created.')
    }
  }

  async function runChiSquareAnalysis(
    columnId1: string,
    columnId2: string,
    alpha: number,
    mode: 'independence' | 'contingency' = 'independence',
  ) {
    const column1 = columns.find((item) => item.id === columnId1)
    const column2 = columns.find((item) => item.id === columnId2)
    if (!column1 || !column2) {
      setToast('Select two category columns for the chi-square test.')
      return
    }
    const values1 = rows.map((row) => row[column1.id] ?? null)
    const values2 = rows.map((row) => row[column2.id] ?? null)
    try {
      const result =
        mode === 'contingency'
          ? await statsWorker.contingencyTable(values1, values2)
          : await statsWorker.chiSquareIndependence(values1, values2, alpha)
      setSession({
        title: 'Contingency table and chi-square test',
        columnName: `${column1.name} · ${column2.name}`,
        ...(mode === 'contingency'
          ? { contingencyTable: result as ContingencyTableResult }
          : { chiSquare: result as ChiSquareIndependenceResult }),
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'The chi-square test could not be completed.',
      )
    }
  }

  async function runChiSquareGoodnessOfFit(
    columnId: string,
    alpha: number,
    probabilities: CategoryProbability[] | null,
  ) {
    const column = columns.find((item) => item.id === columnId)
    if (!column) {
      setToast('Select a category column for the goodness-of-fit test.')
      return
    }
    const values = rows.map((row) => row[column.id] ?? null)
    try {
      const result = probabilities
        ? await statsWorker.chiSquareGoodnessOfFit(values, probabilities, alpha)
        : await statsWorker.chiSquareUniformGoodnessOfFit(values, alpha)
      setSession({
        title:
          result.probabilitySource === 'equal'
            ? 'Chi-square goodness-of-fit (equal proportions)'
            : 'Chi-square goodness-of-fit (specified probabilities)',
        columnName: column.name,
        chiSquareGoodnessOfFit: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'The goodness-of-fit test could not be completed.',
      )
    }
  }

  async function runPoissonGoodnessOfFitAnalysis(
    columnId: string,
    alpha: number,
    specifiedRate: number | null,
  ) {
    const column = columns.find((item) => item.id === columnId)
    if (!column || column.type !== 'numeric') {
      setToast('Select a numeric count column for Poisson goodness-of-fit.')
      return
    }
    const values = rows.map((row) => {
      const raw = row[column.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.poissonGoodnessOfFit(values, alpha, 5, specifiedRate),
        statsWorker.describe(values),
      ])
      setSession({
        title:
          specifiedRate === null
            ? 'Poisson goodness-of-fit (estimated λ)'
            : 'Poisson goodness-of-fit (specified λ)',
        columnName: column.name,
        summary,
        poissonGoodnessOfFit: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'Poisson goodness-of-fit could not be completed.',
      )
    }
  }

  async function runFisherExact(columnId1: string, columnId2: string) {
    const column1 = columns.find((item) => item.id === columnId1)
    const column2 = columns.find((item) => item.id === columnId2)
    if (!column1 || !column2) {
      setToast('Select two category columns for Fisher’s exact test.')
      return
    }
    try {
      const result = await statsWorker.fisherExactTwoSided(
        rows.map((row) => row[column1.id] ?? null),
        rows.map((row) => row[column2.id] ?? null),
      )
      setSession({
        title: "Fisher's exact test",
        columnName: `${column1.name} · ${column2.name}`,
        fisherExact: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Fisher exact test could not be completed.')
    }
  }

  async function runTwoSampleTAnalysis(
    columnId1: string,
    columnId2: string,
    hypothesizedDifference: number,
    alpha: number,
  ) {
    const column1 = columns.find((item) => item.id === columnId1)
    const column2 = columns.find((item) => item.id === columnId2)
    if (!column1 || !column2 || column1.type !== 'numeric' || column2.type !== 'numeric') {
      setToast('Select two numeric columns for the two-sample t-test.')
      return
    }
    const values1 = rows.map((row) => {
      const raw = row[column1.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const values2 = rows.map((row) => {
      const raw = row[column2.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.twoSampleT(values1, values2, hypothesizedDifference, alpha),
        statsWorker.describe(values1),
      ])
      setSession({
        title: 'Two-sample t-test (Welch)',
        columnName: `${column1.name} − ${column2.name}`,
        summary,
        twoSampleT: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The t-test could not be completed.')
    }
  }

  async function runPairedTAnalysis(
    columnId1: string,
    columnId2: string,
    hypothesizedDifference: number,
    alpha: number,
  ) {
    const column1 = columns.find((item) => item.id === columnId1)
    const column2 = columns.find((item) => item.id === columnId2)
    if (!column1 || !column2 || column1.type !== 'numeric' || column2.type !== 'numeric') {
      setToast('Select two numeric columns for the paired t-test.')
      return
    }
    const values1 = rows.map((row) => {
      const raw = row[column1.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const values2 = rows.map((row) => {
      const raw = row[column2.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.pairedT(values1, values2, hypothesizedDifference, alpha),
        statsWorker.describe(values1),
      ])
      setSession({
        title: 'Paired t-test',
        columnName: `${column1.name} − ${column2.name}`,
        summary,
        pairedT: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The paired t-test could not be completed.')
    }
  }

  async function runEquivalenceTest(
    mode: 'one-sample' | 'two-sample' | 'paired',
    columnId1: string,
    columnId2: string,
    referenceMean: number,
    lowerBound: number,
    upperBound: number,
    alpha: number,
  ) {
    const column1 = columns.find((item) => item.id === columnId1)
    const column2 =
      mode === 'one-sample' ? undefined : columns.find((item) => item.id === columnId2)
    if (
      !column1 ||
      column1.type !== 'numeric' ||
      (mode !== 'one-sample' && (!column2 || column2.type !== 'numeric'))
    ) {
      setToast('Select numeric column(s) for the equivalence test.')
      return
    }
    const values1 = rows.map((row) => {
      const raw = row[column1.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const values2 =
      mode === 'one-sample'
        ? []
        : rows.map((row) => {
            const raw = row[column2!.id]?.trim()
            return raw ? Number(raw.replace(',', '.')) : null
          })
    try {
      const result =
        mode === 'one-sample'
          ? await statsWorker.oneSampleEquivalence(
              values1,
              referenceMean,
              lowerBound,
              upperBound,
              alpha,
            )
          : mode === 'paired'
            ? await statsWorker.pairedEquivalence(values1, values2, lowerBound, upperBound, alpha)
            : await statsWorker.twoSampleEquivalence(
                values1,
                values2,
                lowerBound,
                upperBound,
                alpha,
              )
      setSession({
        title: 'Equivalence test (TOST)',
        columnName: mode === 'one-sample' ? column1.name : `${column1.name} − ${column2!.name}`,
        equivalence: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Equivalence test could not be completed.')
    }
  }

  async function runOneProportionAnalysis(
    columnId: string,
    hypothesizedProportion: number,
    alpha: number,
  ) {
    const column = columns.find((item) => item.id === columnId)
    if (!column || column.type !== 'numeric') {
      setToast('Select a numeric 0/1 column for the proportion test.')
      return
    }
    const values = rows.map((row) => {
      const raw = row[column.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.oneProportion(values, hypothesizedProportion, alpha),
        statsWorker.describe(values),
      ])
      setSession({
        title: '1-proportion Z-test',
        columnName: column.name,
        summary,
        oneProportion: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'The proportion test could not be completed.',
      )
    }
  }

  async function runTwoProportionsAnalysis(columnId1: string, columnId2: string, alpha: number) {
    const column1 = columns.find((item) => item.id === columnId1)
    const column2 = columns.find((item) => item.id === columnId2)
    if (!column1 || !column2 || column1.type !== 'numeric' || column2.type !== 'numeric') {
      setToast('Select two numeric 0/1 columns for the proportion test.')
      return
    }
    const values1 = rows.map((row) => {
      const raw = row[column1.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const values2 = rows.map((row) => {
      const raw = row[column2.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.twoProportions(values1, values2, alpha),
        statsWorker.describe(values1),
      ])
      setSession({
        title: '2-proportion Z-test',
        columnName: `${column1.name} − ${column2.name}`,
        summary,
        twoProportions: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'The proportion test could not be completed.',
      )
    }
  }

  async function runCorrelationAnalysis(columnId1: string, columnId2: string, alpha: number) {
    const column1 = columns.find((item) => item.id === columnId1)
    const column2 = columns.find((item) => item.id === columnId2)
    if (!column1 || !column2 || column1.type !== 'numeric' || column2.type !== 'numeric') {
      setToast('Select two numeric columns for correlation analysis.')
      return
    }
    const values1 = rows.map((row) => {
      const raw = row[column1.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const values2 = rows.map((row) => {
      const raw = row[column2.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.correlation(values1, values2, alpha),
        statsWorker.describe(values1),
      ])
      setSession({
        title: 'Correlation and covariance',
        columnName: `${column1.name} · ${column2.name}`,
        summary,
        correlation: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'The correlation analysis could not be completed.',
      )
    }
  }

  async function runOneSamplePoissonAnalysis(
    columnId: string,
    exposurePerObservation: number,
    hypothesizedRate: number,
    alpha: number,
  ) {
    const column = columns.find((item) => item.id === columnId)
    if (!column || column.type !== 'numeric') {
      setToast('Select a numeric column containing integer counts.')
      return
    }
    const counts = rows.map((row) => {
      const raw = row[column.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.oneSamplePoissonRate(counts, exposurePerObservation, hypothesizedRate, alpha),
        statsWorker.describe(counts),
      ])
      setSession({
        title: 'One-sample Poisson rate',
        columnName: column.name,
        summary,
        oneSamplePoissonRate: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The Poisson test could not be completed.')
    }
  }

  async function runTwoSamplePoissonAnalysis(
    columnId1: string,
    exposurePerObservation1: number,
    columnId2: string,
    exposurePerObservation2: number,
    alpha: number,
  ) {
    const column1 = columns.find((item) => item.id === columnId1)
    const column2 = columns.find((item) => item.id === columnId2)
    if (!column1 || !column2 || column1.type !== 'numeric' || column2.type !== 'numeric') {
      setToast('Select two numeric columns containing integer counts.')
      return
    }
    const counts1 = rows.map((row) => {
      const raw = row[column1.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const counts2 = rows.map((row) => {
      const raw = row[column2.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.twoSamplePoissonRate(
          counts1,
          exposurePerObservation1,
          counts2,
          exposurePerObservation2,
          alpha,
        ),
        statsWorker.describe(counts1),
      ])
      setSession({
        title: 'Two-sample Poisson rate',
        columnName: `${column1.name} − ${column2.name}`,
        summary,
        twoSamplePoissonRate: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The Poisson test could not be completed.')
    }
  }

  async function runVarianceComparison(columnId1: string, columnId2: string, alpha: number) {
    const column1 = columns.find((item) => item.id === columnId1)
    const column2 = columns.find((item) => item.id === columnId2)
    if (!column1 || !column2 || column1.type !== 'numeric' || column2.type !== 'numeric') {
      setToast('Select two numeric columns for variance comparison.')
      return
    }
    const values1 = rows.map((row) => {
      const raw = row[column1.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const values2 = rows.map((row) => {
      const raw = row[column2.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const [result, summary] = await Promise.all([
        statsWorker.compareVariances(values1, values2, alpha),
        statsWorker.describe(values1),
      ])
      setSession({
        title: 'Compare two variances',
        columnName: `${column1.name} · ${column2.name}`,
        summary,
        varianceComparison: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'The variance comparison could not be completed.',
      )
    }
  }

  async function runOneWayAnova(measurementColumnId: string, groupColumnId: string, alpha: number) {
    const measurementColumn = columns.find((column) => column.id === measurementColumnId)
    const groupColumn = columns.find((column) => column.id === groupColumnId)
    if (!measurementColumn || measurementColumn.type !== 'numeric' || !groupColumn) {
      setToast(
        language === 'sv' ? 'Välj mät- och gruppkolumn.' : 'Select measurement and group columns.',
      )
      return
    }
    const values = rows.map((row) => {
      const raw = row[measurementColumn.id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const groupLabels = rows.map((row) => row[groupColumn.id] ?? null)
    try {
      const result = await statsWorker.oneWayAnova(values, groupLabels, alpha)
      setSession({
        title: language === 'sv' ? 'Envägs-ANOVA' : 'One-way ANOVA',
        columnName: `${measurementColumn.name} · ${groupColumn.name}`,
        oneWayAnova: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'ANOVA could not be completed.')
    }
  }

  async function runTwoWayAnova(
    responseColumnId: string,
    factor1ColumnId: string,
    factor2ColumnId: string,
    alpha: number,
  ) {
    const responseColumn = columns.find((column) => column.id === responseColumnId)
    const factor1Column = columns.find((column) => column.id === factor1ColumnId)
    const factor2Column = columns.find((column) => column.id === factor2ColumnId)
    if (
      !responseColumn ||
      responseColumn.type !== 'numeric' ||
      !factor1Column ||
      !factor2Column ||
      factor1Column.id === factor2Column.id
    ) {
      setToast(
        language === 'sv'
          ? 'Välj ett svar och två olika faktorkolumner.'
          : 'Select a response and two different factor columns.',
      )
      return
    }
    const values = rows.map((row) => {
      const raw = row[responseColumnId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const factor1Labels = rows.map((row) => row[factor1ColumnId] ?? null)
    const factor2Labels = rows.map((row) => row[factor2ColumnId] ?? null)
    try {
      const result = await statsWorker.twoWayAnova(
        values,
        factor1Labels,
        factor2Labels,
        {
          response: responseColumn.name,
          factor1: factor1Column.name,
          factor2: factor2Column.name,
        },
        alpha,
      )
      setSession({
        title: language === 'sv' ? 'Tvåvägs-ANOVA' : 'Two-way ANOVA',
        columnName: `${responseColumn.name} · ${factor1Column.name} · ${factor2Column.name}`,
        twoWayAnova: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Two-way ANOVA could not be completed.')
    }
  }

  async function runGeneralLinearModel(
    responseId: string,
    factor1Id: string,
    factor2Id: string | undefined,
    covariateId: string | undefined,
    alpha: number,
  ) {
    const response = rows.map((row) => {
      const raw = row[responseId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const factor1 = rows.map((row) => row[factor1Id] ?? null)
    const factor2 = factor2Id ? rows.map((row) => row[factor2Id] ?? null) : null
    const covariate = covariateId
      ? rows.map((row) => {
          const raw = row[covariateId]?.trim()
          return raw ? Number(raw.replace(',', '.')) : null
        })
      : null
    try {
      const result = await statsWorker.generalLinearModel(
        response,
        factor1,
        factor2,
        covariate,
        alpha,
      )
      setSession({
        title: 'General linear model',
        columnName: [
          columns.find((column) => column.id === responseId)?.name,
          columns.find((column) => column.id === factor1Id)?.name,
        ]
          .filter(Boolean)
          .join(' · '),
        generalLinearModel: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'General linear model could not be completed.',
      )
    }
  }

  async function runLinearRegression(
    responseColumnId: string,
    predictorColumnIds: string[],
    alpha: number,
    modelOptions: {
      quadraticPredictorIds: string[]
      includeInteractions: boolean
      boxCox: boolean
      bestSubset: boolean
    },
  ) {
    const responseColumn = columns.find((column) => column.id === responseColumnId)
    const predictorColumns = predictorColumnIds.map((id) =>
      columns.find((column) => column.id === id),
    )
    if (
      !responseColumn ||
      responseColumn.type !== 'numeric' ||
      predictorColumns.some((column) => !column || column.type === 'date') ||
      predictorColumnIds.includes(responseColumnId)
    ) {
      setToast(
        language === 'sv'
          ? 'Välj ett numeriskt svar och numeriska prediktorer.'
          : 'Select a numeric response and numeric predictors.',
      )
      return
    }
    const values = rows.map((row) => {
      const raw = row[responseColumnId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const predictors = predictorColumnIds.map((id, index) => ({
      name: predictorColumns[index]!.name,
      type:
        predictorColumns[index]!.type === 'numeric'
          ? ('numeric' as const)
          : ('categorical' as const),
      values: rows.map((row): number | string | null => {
        const raw = row[id]?.trim()
        if (!raw) return null
        return predictorColumns[index]!.type === 'numeric' ? Number(raw.replace(',', '.')) : raw
      }),
    }))
    try {
      const regressionValues = modelOptions.boxCox
        ? (await statsWorker.boxCoxTransform(values)).values
        : values
      const result = await statsWorker.multipleLinearRegression(regressionValues, predictors, {
        responseName: responseColumn.name,
        alpha,
        includeInteractions: modelOptions.includeInteractions,
        quadraticPredictors: modelOptions.quadraticPredictorIds.map(
          (id) => columns.find((column) => column.id === id)!.name,
        ),
      })
      const diagnostics = await statsWorker.regressionDiagnostics(
        result.observations.map((observation) => ({
          sourceRow: observation.sourceRow,
          fitted: observation.fitted,
          residual: observation.residual,
          standardizedResidual: observation.standardizedResidual,
          studentizedResidual: observation.studentizedResidual,
          leverage: observation.leverage,
          cooksDistance: observation.cooksDistance,
          dfits: observation.dfits,
        })),
      )
      setSession({
        title: language === 'sv' ? 'Multipel linjär regression' : 'Multiple linear regression',
        columnName: `${responseColumn.name} · ${predictorColumns.map((column) => column!.name).join(' · ')}`,
        linearRegression: result,
        regressionDiagnostics: diagnostics,
        ...(modelOptions.bestSubset
          ? {
              regressionCandidates: await statsWorker.bestSubsetRegression(
                regressionValues,
                predictors,
                predictorColumns.length,
              ),
            }
          : {}),
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Linear regression could not be completed.')
    }
  }

  async function runGeneralizedRegressionAnalysis(
    mode: 'logistic' | 'poisson',
    responseId: string,
    predictorIds: string[],
    exposureId: string,
    alpha: number,
  ) {
    const responseColumn = columns.find((column) => column.id === responseId)
    const predictors = predictorIds
      .map((id) => columns.find((column) => column.id === id))
      .filter((column): column is SheetColumn => Boolean(column))
    if (
      !responseColumn ||
      (mode === 'poisson' && responseColumn.type !== 'numeric') ||
      (mode === 'logistic' &&
        responseColumn.type !== 'numeric' &&
        responseColumn.type !== 'text') ||
      predictors.length !== predictorIds.length ||
      predictors.some((column) => column.type !== 'numeric')
    ) {
      setToast('Select a numeric response and at least one numeric predictor.')
      return
    }
    const response = rows.map((row) => {
      const raw = row[responseId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const predictorValues = predictors.map((column) => ({
      name: column.name,
      values: rows.map((row) => {
        const raw = row[column.id]?.trim()
        return raw ? Number(raw.replace(',', '.')) : null
      }),
    }))
    try {
      if (mode === 'logistic') {
        const result = await statsWorker.logisticRegression(response, predictorValues, alpha)
        setSession({
          title: 'Logistic regression',
          columnName: responseColumn.name,
          logisticRegression: result,
          createdAt: new Date(),
        })
      } else {
        const exposure = exposureId
          ? rows.map((row) => {
              const raw = row[exposureId]?.trim()
              return raw ? Number(raw.replace(',', '.')) : null
            })
          : null
        const result = await statsWorker.poissonRegression(
          response,
          predictorValues,
          exposure,
          alpha,
        )
        setSession({
          title: 'Poisson regression',
          columnName: responseColumn.name,
          poissonRegression: result,
          createdAt: new Date(),
        })
      }
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'Generalized regression could not be completed.',
      )
    }
  }

  async function runMultivariateAnalysis(
    mode: 'pca' | 'kmeans' | 'factor' | 'hierarchical' | 'lda' | 'cronbach',
    selectedIds: string[],
    componentCount: number,
    clusterCount: number,
  ) {
    const selected = selectedIds
      .map((id) => columns.find((column) => column.id === id))
      .filter((column): column is SheetColumn => Boolean(column))
    if (selected.length < 2 || selected.length !== selectedIds.length) {
      setToast('Choose at least two valid numeric variables.')
      return
    }
    const data = selected.map((column) =>
      rows.map((row) => {
        const raw = row[column.id]?.trim()
        return raw ? Number(raw.replace(',', '.')) : null
      }),
    )
    try {
      if (mode === 'pca') {
        const result = await statsWorker.principalComponentAnalysis(data, componentCount)
        setSession({
          title: 'Principal component analysis',
          columnName: selected.map((column) => column.name).join(' · '),
          pca: result,
          createdAt: new Date(),
        })
      } else if (mode === 'kmeans') {
        const result = await statsWorker.kMeans(data, clusterCount)
        setSession({
          title: 'K-means clustering',
          columnName: selected.map((column) => column.name).join(' · '),
          kMeans: result,
          createdAt: new Date(),
        })
      } else if (mode === 'factor') {
        const result = await statsWorker.factorAnalysis(data, componentCount)
        setSession({
          title: 'Factor analysis',
          columnName: selected.map((column) => column.name).join(' · '),
          factorAnalysis: result,
          createdAt: new Date(),
        })
      } else if (mode === 'hierarchical') {
        const result = await statsWorker.hierarchicalClustering(data, clusterCount)
        setSession({
          title: 'Hierarchical clustering',
          columnName: selected.map((column) => column.name).join(' · '),
          hierarchicalClusters: result,
          createdAt: new Date(),
        })
      } else if (mode === 'lda') {
        const groupColumn = columns.find((column) => column.type === 'text')
        if (!groupColumn) throw new Error('LDA requires a text group column.')
        const groups = rows.map((row) => row[groupColumn.id] ?? null)
        const result = await statsWorker.linearDiscriminantAnalysis(data, groups)
        setSession({
          title: 'Linear discriminant analysis',
          columnName: `${selected.map((column) => column.name).join(' · ')} · ${groupColumn.name}`,
          linearDiscriminant: result,
          createdAt: new Date(),
        })
      } else {
        const result = await statsWorker.cronbachAlpha(data)
        setSession({
          title: 'Cronbach alpha',
          columnName: selected.map((column) => column.name).join(' · '),
          cronbachAlpha: result,
          createdAt: new Date(),
        })
      }
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'Multivariate analysis could not be completed.',
      )
    }
  }

  async function runSurvivalAnalysis(
    timeColumnId: string,
    statusColumnId: string,
    groupColumnId: string | undefined,
    alpha: number,
    mode: 'standard' | 'multiLogRank' | 'acceleratedLife' = 'standard',
  ) {
    const timeColumn = columns.find((column) => column.id === timeColumnId)
    const statusColumn = columns.find((column) => column.id === statusColumnId)
    const groupColumn = groupColumnId
      ? columns.find((column) => column.id === groupColumnId)
      : undefined
    if (
      !timeColumn ||
      timeColumn.type !== 'numeric' ||
      !statusColumn ||
      statusColumn.type !== 'numeric' ||
      timeColumn.id === statusColumn.id ||
      (groupColumnId && (!groupColumn || groupColumn.type !== 'text'))
    ) {
      setToast(
        language === 'sv'
          ? 'Välj tid, status och en valfri textgrupp.'
          : 'Select time, status, and an optional text group.',
      )
      return
    }
    const times = rows.map((row) => {
      const raw = row[timeColumnId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const statuses = rows.map((row) => {
      const raw = row[statusColumnId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const groups = groupColumnId ? rows.map((row) => row[groupColumnId] ?? null) : undefined
    try {
      if (mode === 'multiLogRank') {
        const groupLabels = groupColumnId ? rows.map((row) => row[groupColumnId] ?? null) : null
        if (!groupLabels) throw new Error('Multi-group log-rank requires a text group column.')
        const result = await statsWorker.multiGroupLogRank(times, statuses, groupLabels)
        const summary = await statsWorker.censoringSummary(statuses)
        setSession({
          title: 'Multi-group log-rank',
          columnName: groupColumn?.name ?? 'Groups',
          multiGroupLogRank: result,
          censoringSummary: summary,
          createdAt: new Date(),
        })
        return
      }
      if (mode === 'acceleratedLife') {
        const predictorColumns = columns.filter(
          (column) =>
            column.type === 'numeric' && column.id !== timeColumnId && column.id !== statusColumnId,
        )
        const predictors = predictorColumns.slice(0, 8).map((column) => ({
          name: column.name,
          values: rows.map((row) => (row[column.id] ? Number(row[column.id]) : null)),
        }))
        const result = await statsWorker.acceleratedLognormalLife(times, statuses, predictors)
        setSession({
          title: 'Accelerated lognormal life',
          columnName: timeColumn.name,
          acceleratedLife: result,
          createdAt: new Date(),
        })
        return
      }
      const [result, parametricResult] = await Promise.all([
        statsWorker.kaplanMeier(times, statuses, groups, alpha),
        statsWorker.parametricSurvival(times, statuses, groups),
      ])
      setSession({
        title: language === 'sv' ? 'Överlevnadsanalys' : 'Survival analysis',
        columnName: `${timeColumn.name} · ${statusColumn.name}${groupColumn ? ` · ${groupColumn.name}` : ''}`,
        survival: result,
        parametricSurvival: parametricResult,
        survivalGraph: survivalGraph(result, parametricResult, language),
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Survival analysis could not be completed.')
    }
  }

  async function runCoxRegression(
    timeColumnId: string,
    statusColumnId: string,
    predictorIds: string[],
    alpha: number,
  ) {
    const timeColumn = columns.find((column) => column.id === timeColumnId)
    const statusColumn = columns.find((column) => column.id === statusColumnId)
    const predictors = predictorIds
      .map((id) => columns.find((column) => column.id === id))
      .filter((column): column is SheetColumn => Boolean(column))
    if (
      !timeColumn ||
      timeColumn.type !== 'numeric' ||
      !statusColumn ||
      statusColumn.type !== 'numeric' ||
      timeColumn.id === statusColumn.id ||
      predictors.length !== predictorIds.length ||
      predictors.length === 0
    ) {
      setToast('Select time, status, and at least one numeric predictor.')
      return
    }
    const times = rows.map((row) => {
      const raw = row[timeColumnId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const statuses = rows.map((row) => {
      const raw = row[statusColumnId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const predictorValues = predictors.map((column) => ({
      name: column.name,
      values: rows.map((row) => {
        const raw = row[column.id]?.trim()
        return raw ? Number(raw.replace(',', '.')) : null
      }),
    }))
    try {
      const result = await statsWorker.coxProportionalHazards(
        times,
        statuses,
        predictorValues,
        alpha,
      )
      setSession({
        title: 'Cox proportional hazards',
        columnName: `${timeColumn.name} · ${statusColumn.name} · ${predictors.map((column) => column.name).join(' · ')}`,
        coxRegression: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Cox regression could not be completed.')
    }
  }

  async function runTimeSeriesAnalysis(columnId: string, options: TimeSeriesOptions) {
    const column = columns.find((item) => item.id === columnId)
    if (!column || column.type !== 'numeric') {
      setToast(
        language === 'sv'
          ? 'Välj en numerisk tidsseriekolumn.'
          : 'Select a numeric time-series column.',
      )
      return
    }
    const values = rows.map((row) => {
      const raw = row[columnId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const analysisOptions = options.secondColumnId
        ? {
            ...options,
            secondColumn: rows.map((row) => {
              const raw = row[options.secondColumnId!]?.trim()
              return raw ? Number(raw.replace(',', '.')) : null
            }),
          }
        : options
      const result = await statsWorker.analyzeTimeSeries(values, analysisOptions)
      setSession({
        title: language === 'sv' ? 'Tidsserieanalys' : 'Time-series analysis',
        columnName: column.name,
        timeSeries: result,
        timeSeriesGraph: timeSeriesGraph(result, language),
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'Time-series analysis could not be completed.',
      )
    }
  }

  async function runPowerAnalysis(request: PowerRequest) {
    try {
      const result = await statsWorker.powerAndSampleSize(request)
      setSession({
        title: language === 'sv' ? 'Power och stickprovsstorlek' : 'Power and sample size',
        columnName: request.test,
        power: result,
        powerGraph: powerCurveGraph(result, language),
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Power analysis could not be completed.')
    }
  }

  async function runOrdinalRegression(predictorId: string, outcomeId: string) {
    const predictor = columns.find((column) => column.id === predictorId)
    const outcome = columns.find((column) => column.id === outcomeId)
    if (!predictor || predictor.type !== 'numeric' || !outcome || outcome.type !== 'text') {
      setToast('Select a numeric predictor and ordered text outcome.')
      return
    }
    const predictorValues = rows.map((row) => {
      const raw = row[predictorId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const outcomeValues = rows.map((row) => row[outcomeId]?.trim() || null)
    try {
      const result = await statsWorker.ordinalLogisticRegression(
        predictorValues,
        outcomeValues,
        predictor.name,
      )
      setSession({
        title: 'Ordinal logistic regression',
        columnName: `${outcome.name} · ${predictor.name}`,
        ordinalRegression: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : 'Ordinal regression could not be completed.',
      )
    }
  }

  async function runNestedAnova(responseId: string, outerId: string, nestedId: string) {
    const response = columns.find((column) => column.id === responseId)
    const outer = columns.find((column) => column.id === outerId)
    const nested = columns.find((column) => column.id === nestedId)
    if (!response || response.type !== 'numeric' || !outer || !nested) {
      setToast('Select numeric response and two text factors.')
      return
    }
    const responses = rows.map((row) => {
      const raw = row[responseId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const outers = rows.map((row) => row[outerId]?.trim() || null)
    const nesteds = rows.map((row) => row[nestedId]?.trim() || null)
    try {
      const result = await statsWorker.nestedAnova(responses, outers, nesteds)
      setSession({
        title: 'Nested ANOVA',
        columnName: `${response.name} · ${outer.name} / ${nested.name}`,
        nestedAnova: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Nested ANOVA could not be completed.')
    }
  }

  async function runManova(groupId: string, responseIds: string[]) {
    const groupColumn = columns.find((column) => column.id === groupId)
    const responseColumns = responseIds
      .map((id) => columns.find((column) => column.id === id))
      .filter((column): column is SheetColumn => Boolean(column))
    if (
      !groupColumn ||
      responseColumns.length !== responseIds.length ||
      responseColumns.length < 2
    ) {
      setToast('Select a group factor and at least two numeric response variables.')
      return
    }
    const groups = rows.map((row) => row[groupId]?.trim() || null)
    const responses = responseColumns.map((column) =>
      rows.map((row) => {
        const raw = row[column.id]?.trim()
        return raw ? Number(raw.replace(',', '.')) : null
      }),
    )
    try {
      const result = await statsWorker.manova(responses, groups)
      setSession({
        title: 'MANOVA',
        columnName: `${groupColumn.name} · ${responseColumns.map((column) => column.name).join(' · ')}`,
        manova: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'MANOVA could not be completed.')
    }
  }

  async function runAncova(responseId: string, groupId: string, covariateId: string) {
    const responseColumn = columns.find((column) => column.id === responseId)
    const groupColumn = columns.find((column) => column.id === groupId)
    const covariateColumn = columns.find((column) => column.id === covariateId)
    if (
      !responseColumn ||
      responseColumn.type !== 'numeric' ||
      !groupColumn ||
      !covariateColumn ||
      covariateColumn.type !== 'numeric'
    ) {
      setToast('Select numeric response/covariate columns and a group factor.')
      return
    }
    const response = rows.map((row) => {
      const raw = row[responseId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const groups = rows.map((row) => row[groupId]?.trim() || null)
    const covariate = rows.map((row) => {
      const raw = row[covariateId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const result = await statsWorker.ancova(response, groups, covariate, {
        response: responseColumn.name,
        covariate: covariateColumn.name,
      })
      setSession({
        title: 'ANCOVA',
        columnName: `${responseColumn.name} · ${groupColumn.name} · ${covariateColumn.name}`,
        ancova: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'ANCOVA could not be completed.')
    }
  }

  async function runResponseSurface(x1Id: string, x2Id: string, responseId: string) {
    const x1Column = columns.find((column) => column.id === x1Id)
    const x2Column = columns.find((column) => column.id === x2Id)
    const responseColumn = columns.find((column) => column.id === responseId)
    if (!x1Column || !x2Column || !responseColumn) {
      setToast('Select two factors and one response column.')
      return
    }
    const x1 = rows.map((row) => {
      const raw = row[x1Id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const x2 = rows.map((row) => {
      const raw = row[x2Id]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    const response = rows.map((row) => {
      const raw = row[responseId]?.trim()
      return raw ? Number(raw.replace(',', '.')) : null
    })
    try {
      const result = await statsWorker.fitSecondOrderResponseSurface({ x1, x2, response })
      setSession({
        title: 'Response surface analysis',
        columnName: `${responseColumn.name} · ${x1Column.name} · ${x2Column.name}`,
        responseSurface: result,
        createdAt: new Date(),
      })
    } catch (error) {
      setToast(
        error instanceof Error
          ? error.message
          : 'Response surface analysis could not be completed.',
      )
    }
  }

  async function runTwoLevelFactorial(request: TwoLevelFactorialRequest) {
    try {
      if (request.kind === 'create') {
        if (request.advancedDesign) {
          let advanced: unknown
          if (request.advancedDesign === 'box-behnken') {
            advanced = await statsWorker.createBoxBehnken(
              request.factors,
              request.centerPoints,
              request.seed,
            )
          } else if (request.advancedDesign === 'central-composite') {
            advanced = await statsWorker.createCentralComposite(
              request.factors,
              request.centerPoints,
              'face',
              request.seed,
            )
          } else if (request.advancedDesign === 'simplex-lattice') {
            advanced = await statsWorker.createSimplexLattice(
              request.factors.length,
              request.simplexDegree ?? 2,
            )
          } else {
            advanced = await statsWorker.createTaguchiArray(request.factors.length, request.seed)
          }
          const advancedJson = JSON.stringify(advanced, null, 2)
          createWorksheet('DOE')
          const designColumns: SheetColumn[] = request.factors.map((factor, index) => ({
            id: `C${index + 1}`,
            name: factor.name,
            type: 'numeric',
          }))
          let designRows: SheetRow[] = []
          if ('runs' in (advanced as object)) {
            const runs = (
              advanced as {
                runs: { factors?: number[]; standardized?: number[]; levels?: number[] }[]
              }
            ).runs
            designRows = runs.map((run) => {
              const values = run.factors ?? run.standardized ?? run.levels ?? []
              return Object.fromEntries(
                designColumns.map((column, index) => [column.id, String(values[index] ?? '')]),
              )
            })
          } else {
            designRows = (advanced as { proportions: number[] }[]).map((run) =>
              Object.fromEntries(
                designColumns.map((column, index) => [
                  column.id,
                  String(run.proportions[index] ?? ''),
                ]),
              ),
            )
          }
          replaceData(designColumns, designRows)
          setSession({
            title: `Advanced DOE · ${request.advancedDesign}`,
            columnName: `${designColumns.length} factors · ${designRows.length} runs`,
            advancedDoe: {
              name: request.advancedDesign,
              runCount: designRows.length,
              factorCount: designColumns.length,
            },
            createdAt: new Date(),
          })
          setToast(`Advanced DOE worksheet created: ${request.advancedDesign}.`)
          void advancedJson
          return
        }
        const design = request.fractionLevel
          ? await statsWorker.createFractionalFactorial(
              request.factors,
              request.fractionLevel,
              request.randomize,
              request.seed,
            )
          : createTwoLevelFactorial(
              request.factors,
              request.replicates,
              request.centerPoints,
              request.randomize,
              request.seed,
            )
        const runCount = 'totalRuns' in design ? design.totalRuns : design.standardRuns
        createWorksheet('DOE')
        replaceData(design.columns, design.rows)
        if ('resolution' in design) {
          setSession({
            title: 'Fractional factorial design',
            columnName: `${design.factorCount} factors`,
            fractionalDoe: {
              factorCount: design.factorCount,
              fractionLevel: design.fractionLevel,
              standardRuns: design.standardRuns,
              resolution: design.resolution,
              generators: design.generators,
              definingRelation: design.definingRelation,
              aliases: design.aliases,
            },
            createdAt: new Date(),
          })
        }
        setToast(
          `DOE worksheet created with ${runCount} runs and ${request.factors.length} factors.`,
        )
        return
      }
      if (request.kind === 'analyze-fractional') {
        const result = await statsWorker.analyzeFractionalFactorial(
          rows,
          columns,
          request.responseColumnId,
          request.factorColumnIds,
        )
        setSession({
          title: language === 'sv' ? 'Fraktionell DOE-screening' : 'Fractional DOE screening',
          columnName: result.responseName,
          fractionalDoeAnalysis: result,
          createdAt: new Date(),
        })
      } else {
        const result = await statsWorker.analyzeTwoLevelFactorial(
          rows,
          columns,
          request.responseColumnId,
          request.factorColumnIds,
          request.alpha,
        )
        setSession({
          title: language === 'sv' ? '2-nivåers faktorförsök' : 'Two-level factorial DOE',
          columnName: result.responseName,
          twoLevelFactorial: result,
          createdAt: new Date(),
        })
      }
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'DOE analysis could not be completed.')
    }
  }

  async function deleteCurrentProject() {
    if (!window.confirm(t('confirmDeleteProject'))) return
    if (!confirmDiscardAnalysis()) return
    suppressNextAutosaveRef.current = true
    setIsDeletingProject(true)
    try {
      await deleteAutosave()
      replaceWorkbook({ columns: [], rows: [] })
      setSession(null)
      setFilterQuery('')
      setTargetColumn('')
      setProjectName('New project')
      setSavedAt(null)
      setToast(t('projectDeleted'))
    } catch (error) {
      if (error instanceof AutosaveConflictError) {
        setSaveError(error.message)
        setWorkbookSaveState('error')
        setToast(error.message)
      } else {
        setToast(t('projectDeleteFailed'))
      }
    } finally {
      setIsDeletingProject(false)
    }
  }

  function showMenuAction(action: string) {
    setMenuOpen(null)
    if (action === 'deleteProject') {
      void deleteCurrentProject()
      return
    }
    if (action === 'sampleDatasets') {
      setSampleDataDialogOpen(true)
      return
    }
    if (action === 'newProject') {
      const confirmed = window.confirm(
        language === 'sv'
          ? 'Skapa ett nytt projekt? Osparade ändringar ersätts.'
          : 'Create a new project? Unsaved changes will be replaced.',
      )
      if (!confirmed) return
      if (!confirmDiscardAnalysis()) return
      replaceWorkbook({ columns: [], rows: [] })
      setSession(null)
      setFilterQuery('')
      setTargetColumn('')
      setProjectName('New project')
      setToast('New project created.')
    } else if (action === 'addRow') {
      insertRow(activeCell.row)
      recordMacroAction({ type: 'add-row', rowIndex: activeCell.row })
    } else if (action === 'addColumn') {
      addColumn()
      recordMacroAction({ type: 'add-column', name: `Column ${columns.length + 1}` })
    } else if (action === 'undo') undo()
    else if (action === 'redo') redo()
    else if (action === 'sortAscending' && activeColumn) {
      sortByColumn(activeColumn.id, 'ascending')
      setSortDirection('descending')
    } else if (action === 'sortDescending' && activeColumn) {
      sortByColumn(activeColumn.id, 'descending')
      setSortDirection('ascending')
    } else if (action === 'deleteActiveRow') deleteRow(activeCell.row)
    else if (action === 'deleteActiveColumn' && activeColumn) {
      if (columns.length <= 1) setToast('At least one column must remain.')
      else {
        deleteColumn(activeColumn.id)
        const remainingNumeric = columns.find(
          (column) => column.id !== activeColumn.id && column.type === 'numeric',
        )
        setTargetColumn(
          remainingNumeric?.id ?? columns.find((column) => column.id !== activeColumn.id)!.id,
        )
      }
    } else if (action === 'replaceMissing' && activeColumn) {
      const replacement = window.prompt(`Replace missing values in ${activeColumn.name} with:`, '0')
      if (replacement !== null) replaceMissing(activeColumn.id, replacement)
    } else if (action === 'dataOperations') setDataOperationsDialogOpen(true)
    else if (action === 'missingData') setMissingDataDialogOpen(true)
    else if (action === 'exportCsv') exportCsv()
    else if (action === 'importData') fileInputRef.current?.click()
    else if (action === 'openProject') projectInputRef.current?.click()
    else if (action === 'saveProject') saveProject()
    else if (action === 'descriptiveStatistics') void runAnalysis()
    else if (action === 'copySession') void copySession()
    else if (action === 'settings') setAppDialog('settings')
    else if (action === 'macros') setMacroDialogOpen(true)
    else if (action === 'decisionGuide') setDecisionGuideOpen(true)
    else if (action === 'aboutMeanStat') setAppDialog('about')
    else if (action === 'analysisStatus') setAppDialog('analysis')
    else if (action === 'worksheetWindow') {
      document.getElementById('arbetsblad')?.scrollIntoView({ behavior: 'smooth' })
      document.querySelector<HTMLElement>('#arbetsblad [data-row]')?.focus()
    } else if (action === 'sessionWindow') {
      const panel = document.getElementById('session')
      panel?.scrollIntoView({ behavior: 'smooth' })
      panel?.focus()
    } else if (action === 'standardizeColumn') void standardizeSelectedColumn()
    else if (action === 'columnCalculator') setColumnFormulaDialogOpen(true)
    else if (action === 'oneSampleT') setOneSampleTDialogOpen(true)
    else if (action === 'oneSampleZ') setOneSampleZDialogOpen(true)
    else if (action === 'twoSampleZ') setTwoSampleZDialogOpen(true)
    else if (action === 'normalKS') setNormalKSDialogOpen(true)
    else if (action === 'normalAD') setNormalADDialogOpen(true)
    else if (action === 'ryanJoiner') setRyanJoinerDialogOpen(true)
    else if (action === 'poissonGOF') setPoissonGoodnessOfFitDialogOpen(true)
    else if (action === 'chiSquare') setChiSquareDialogOpen(true)
    else if (action === 'chiSquareUniform') setChiSquareGoodnessOfFitDialogOpen(true)
    else if (action === 'fisherExact') setFisherExactDialogOpen(true)
    else if (action === 'processCapability') setProcessCapabilityDialogOpen(true)
    else if (action === 'imrControlChart') setImrControlChartDialogOpen(true)
    else if (action === 'chartBuilder') setGraphDialogOpen(true)
    else if (action === 'dashboard') setDashboardOpen(true)
    else if (action === 'qualityStudio') {
      setQualityStudioRequested(true)
      setQualityStudioOpen(true)
    } else if (action === 'acceptanceSampling') setAcceptanceSamplingDialogOpen(true)
    else if (action === 'gageRr') setGageRrDialogOpen(true)
    else if (action === 'gageStudy') setGageStudyDialogOpen(true)
    else if (action === 'subgroupControlChart') setSubgroupControlChartDialogOpen(true)
    else if (action === 'advancedControlCharts') setAdvancedControlChartDialogOpen(true)
    else if (action === 'attributeAgreement') setAttributeAgreementDialogOpen(true)
    else if (action === 'twoSampleT') setTwoSampleTDialogOpen(true)
    else if (action === 'pairedT') setPairedTDialogOpen(true)
    else if (action === 'equivalenceTest') setEquivalenceDialogOpen(true)
    else if (action === 'oneProportion') setOneProportionDialogOpen(true)
    else if (action === 'twoProportions') setTwoProportionsDialogOpen(true)
    else if (action === 'correlation') setCorrelationDialogOpen(true)
    else if (action === 'oneSamplePoissonRate') setOneSamplePoissonDialogOpen(true)
    else if (action === 'twoSamplePoissonRate') setTwoSamplePoissonDialogOpen(true)
    else if (action === 'compareVariances') setVarianceDialogOpen(true)
    else if (action === 'oneWayAnova') setOneWayAnovaDialogOpen(true)
    else if (action === 'twoWayAnova') setTwoWayAnovaDialogOpen(true)
    else if (action === 'generalLinearModel') setGeneralLinearModelDialogOpen(true)
    else if (action === 'manova') setManovaDialogOpen(true)
    else if (action === 'nestedAnova') setNestedAnovaDialogOpen(true)
    else if (action === 'twoLevelFactorial') setTwoLevelFactorialDialogOpen(true)
    else if (action === 'responseSurface') setResponseSurfaceDialogOpen(true)
    else if (action === 'linearRegression') setLinearRegressionDialogOpen(true)
    else if (action === 'generalizedRegression') setGeneralizedRegressionDialogOpen(true)
    else if (action === 'ordinalRegression') setOrdinalRegressionDialogOpen(true)
    else if (action === 'ancova') setAncovaDialogOpen(true)
    else if (action === 'multivariateAnalysis') setMultivariateDialogOpen(true)
    else if (action === 'survivalAnalysis') setSurvivalDialogOpen(true)
    else if (action === 'coxRegression') setCoxRegressionDialogOpen(true)
    else if (action === 'timeSeriesAnalysis') setTimeSeriesDialogOpen(true)
    else if (action === 'powerSampleSize') setPowerDialogOpen(true)
    else if (action === 'innovationPortfolio') {
      setInnovationPortfolioRequested(true)
      setInnovationPortfolioOpen(true)
    } else if (action === 'innovationWorkbench') {
      setInnovationWorkbenchRequested(true)
      setInnovationWorkbenchOpen(true)
    } else if (action === 'stickyBoard') {
      setStickyBoardRequested(true)
      setStickyBoardOpen(true)
    } else if (action === 'flowchartEditor') {
      setFlowchartInitialTemplate(null)
      setFlowchartEditorOpen(true)
    } else if (
      action === 'fishboneTool' ||
      action === 'manMachinesTool' ||
      action === 'ctoTool' ||
      action === 'mindMapTool' ||
      action === 'ideaMapTool' ||
      action === '4sTool' ||
      action === '8pTool'
    ) {
      const template: CreativeTemplateKind =
        action === 'fishboneTool'
          ? 'fishbone'
          : action === 'manMachinesTool'
            ? 'manMachines'
            : action === 'ctoTool'
              ? 'cto'
              : action === 'mindMapTool'
                ? 'mindMap'
                : action === 'ideaMapTool'
                  ? 'ideaMap'
                  : action === '4sTool'
                    ? '4s'
                    : '8p'
      setFlowchartInitialTemplate(template)
      setFlowchartEditorOpen(true)
    } else if (action === 'nonparametricTests') setNonparametricDialogOpen(true)
    else if (action === 'resamplingTests') setResamplingDialogOpen(true)
    else setToast(`${action}: not available.`)
  }

  function exportCsv() {
    const csv = Papa.unparse({
      fields: columns.map((column) => column.name),
      data: rows.map((row) => columns.map((column) => row[column.id] ?? '')),
    })
    downloadFile(csv, 'meanstat-data.csv', 'text/csv;charset=utf-8')
  }

  function exportLinearRegressionDiagnostics() {
    const result = session?.linearRegression
    if (!result) return
    const csv = Papa.unparse({
      fields: [
        'Worksheet row',
        'Observed',
        'Fitted',
        'Residual',
        'Leverage',
        'Standardized residual',
        "Cook's distance",
        'Mean CI lower',
        'Mean CI upper',
        'Prediction interval lower',
        'Prediction interval upper',
      ],
      data: result.observations.map((observation) => [
        observation.sourceRow,
        observation.observed,
        observation.fitted,
        observation.residual,
        observation.leverage,
        observation.standardizedResidual,
        observation.cooksDistance,
        observation.fittedConfidenceInterval[0],
        observation.fittedConfidenceInterval[1],
        observation.predictionInterval[0],
        observation.predictionInterval[1],
      ]),
    })
    downloadFile(csv, 'regression-diagnostics.csv', 'text/csv;charset=utf-8')
  }

  function exportSurvivalEstimates() {
    const result = session?.survival
    if (!result) return
    const csv = Papa.unparse({
      fields: [
        'Group',
        'Time',
        'At risk',
        'Events',
        'Censored',
        'Survival probability',
        'Lower confidence limit',
        'Upper confidence limit',
      ],
      data: result.curves.flatMap((curve) =>
        curve.points.map((point) => [
          curve.group,
          point.time,
          point.atRisk,
          point.events,
          point.censored,
          point.survival,
          point.lowerConfidenceLimit,
          point.upperConfidenceLimit,
        ]),
      ),
    })
    downloadFile(csv, 'kaplan-meier-estimates.csv', 'text/csv;charset=utf-8')
  }

  function saveProject() {
    const data = { ...workbookDocument(useWorkbookStore.getState()), name: projectName }
    const fileName = projectName.trim().replace(/[\\/:*?"<>|]+/g, '-') || 'meanstat'
    downloadFile(JSON.stringify(data, null, 2), `${fileName}.meanstat`, 'application/json')
  }

  function applyDataOperation(result: DataOperationResult) {
    if (result.kind === 'worksheets' || result.kind === 'worksheet') {
      const outputWorksheets = result.kind === 'worksheets' ? result.worksheets : [result]
      for (const worksheet of outputWorksheets) {
        createWorksheet(worksheet.name)
        const worksheetId = useWorkbookStore.getState().activeSheetId
        renameWorksheetInStore(worksheetId, worksheet.name)
        replaceData(worksheet.columns, worksheet.rows)
      }
      const state = useWorkbookStore.getState()
      setTargetColumn(state.columns.find((column) => column.type === 'numeric')?.id ?? '')
      setSelectionAnchor({ row: 0, column: 0 })
    } else {
      const columnId = appendColumn(result.name, result.type, result.values)
      setTargetColumn(columnId)
    }
    setFilterQuery('')
    if (scrollRef.current) scrollRef.current.scrollTop = 0
    setToast(result.summary)
  }

  function openWorksheet(id: string) {
    const worksheet = worksheets.find((item) => item.id === id)
    if (!worksheet) return
    setRenamingWorksheetId(null)
    setPendingDeleteWorksheetId(null)
    activateWorksheet(id)
    setTargetColumn(worksheet.columns.find((column) => column.type === 'numeric')?.id ?? '')
    setFilterQuery('')
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }

  function addWorksheet() {
    setRenamingWorksheetId(null)
    setPendingDeleteWorksheetId(null)
    createWorksheet(language === 'sv' ? 'Arbetsblad' : 'Worksheet')
    setTargetColumn('C1')
    setFilterQuery('')
    if (scrollRef.current) scrollRef.current.scrollTop = 0
    setToast(language === 'sv' ? 'Nytt arbetsblad skapat.' : 'New worksheet created.')
  }

  function renameActiveWorksheet() {
    const worksheet = worksheets.find((item) => item.id === activeSheetId)
    if (!worksheet) return
    setPendingDeleteWorksheetId(null)
    setRenamingWorksheetId(activeSheetId)
    setWorksheetNameDraft(worksheet.name)
  }

  function deleteActiveWorksheet() {
    if (worksheets.length <= 1) {
      setToast(
        language === 'sv'
          ? 'Minst ett arbetsblad måste finnas kvar.'
          : 'At least one worksheet must remain.',
      )
      return
    }
    setRenamingWorksheetId(null)
    setPendingDeleteWorksheetId(activeSheetId)
  }

  function confirmWorksheetDeletion() {
    if (!pendingDeleteWorksheetId || !deleteWorksheetFromStore(pendingDeleteWorksheetId)) return
    const state = useWorkbookStore.getState()
    const nextWorksheet = state.worksheets.find((item) => item.id === state.activeSheetId)
    setPendingDeleteWorksheetId(null)
    setTargetColumn(nextWorksheet?.columns.find((column) => column.type === 'numeric')?.id ?? '')
    setFilterQuery('')
    if (scrollRef.current) scrollRef.current.scrollTop = 0
    setToast(language === 'sv' ? 'Arbetsbladet har tagits bort.' : 'Worksheet deleted.')
  }

  function downloadFile(content: string, name: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = name
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setToast(`Exported ${name}.`)
  }

  async function handleDataFile(file?: File) {
    if (!file) return
    const importRequestId = ++fileImportRequestRef.current
    try {
      let data: unknown[][]
      let singleColumnWarning = false
      if (/\.xlsx?$/i.test(file.name)) {
        if (file.size > 25 * 1024 * 1024) {
          throw new Error('Excel files must be smaller than 25 MB.')
        }
        const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
        const worksheet = workbook.Sheets[workbook.SheetNames[0]]
        if (!worksheet) throw new Error('The Excel workbook does not contain a worksheet.')
        data = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, raw: false })
      } else {
        const text = await file.text()
        const parsed = Papa.parse<unknown[]>(text, { skipEmptyLines: true })
        const isSingleColumn = parsed.data.every((row) => row.length === 1)
        const parseError = parsed.errors.find(
          (error) => error.code !== 'UndetectableDelimiter' || !isSingleColumn,
        )
        if (parseError) throw new Error(parseError.message)
        singleColumnWarning = parsed.errors.some((error) => error.code === 'UndetectableDelimiter')
        data = parsed.data
      }
      if (importRequestId !== fileImportRequestRef.current) return
      const parsed = parseTable(data)
      if (!parsed) throw new Error('The file must contain a header row and at least one data row.')
      replaceData(parsed.columns, parsed.rows)
      setTargetColumn(
        parsed.columns.find((column) => column.type === 'numeric')?.id ?? parsed.columns[0].id,
      )
      setToast(
        `${file.name}: ${parsed.rows.length} rows imported.${singleColumnWarning ? ' No delimiter was detected; imported as one column. Check the worksheet.' : ''}`,
      )
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The file could not be read.')
    }
  }

  async function openProject(file?: File) {
    if (!file) return
    const importRequestId = ++fileImportRequestRef.current
    try {
      const value: unknown = JSON.parse(await file.text())
      if (importRequestId !== fileImportRequestRef.current) return
      if (!isWorkbookDocument(value) && !isWorkbookSnapshot(value))
        throw new Error('Invalid project file format.')
      if (!confirmDiscardAnalysis()) return
      replaceWorkbook(value)
      setWorkbookLoadFailed(false)
      setSaveError(null)
      setSession(null)
      setFilterQuery('')
      setProjectName(file.name.replace(/\.(meanstat|statlab|json)$/i, ''))
      setHasEnteredWorkspace(true)
      setToast(`Opened ${file.name}.`)
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'The project could not be opened.')
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    if (
      event.target !== event.currentTarget &&
      (!(event.target instanceof HTMLInputElement) || !event.target.matches('.cell-input'))
    )
      return
    const text = event.clipboardData.getData('text/plain')
    if (!text) return
    if (event.target instanceof HTMLInputElement && !/[\t\r\n]/.test(text)) return
    event.preventDefault()
    try {
      const values = parseClipboardTsv(text)
      const width = values.reduce((maximum, line) => Math.max(maximum, line.length), 0)
      const addedColumns = Math.max(
        0,
        activeCell.column + width - useWorkbookStore.getState().columns.length,
      )
      pasteCells(activeCell.row, activeCell.column, values)
      setToast(
        `${values.length} row${values.length === 1 ? '' : 's'} pasted.${addedColumns ? ` ${addedColumns} new column${addedColumns === 1 ? '' : 's'} added; check inferred types.` : ''}`,
      )
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Clipboard data could not be pasted.')
    }
  }

  function activateCell(row: number, column: number, extend: boolean) {
    if (!extend) setSelectionAnchor({ row, column })
    setActiveCell(row, column)
  }

  function startFillDrag() {
    const bounds = selectionBounds(selectionAnchor, activeCell)
    fillSourceRef.current = bounds
    fillTargetRef.current = { row: bounds.lastRow, column: bounds.lastColumn }
    setIsDraggingFill(true)
  }

  function extendActiveSelection(rowDelta: number, columnDelta: number) {
    if (visibleRowIndexes.length === 0 || columns.length === 0) return
    const visibleIndex = visibleRowIndexes.indexOf(activeCell.row)
    const nextVisibleIndex = Math.max(
      0,
      Math.min(visibleRowIndexes.length - 1, visibleIndex + rowDelta),
    )
    const nextColumn = Math.max(0, Math.min(columns.length - 1, activeCell.column + columnDelta))
    setActiveCell(visibleRowIndexes[nextVisibleIndex], nextColumn)
  }

  function handleCopy(event: ClipboardEvent<HTMLDivElement>) {
    const rowCount = selectedBounds.lastRow - selectedBounds.firstRow + 1
    const columnCount = selectedBounds.lastColumn - selectedBounds.firstColumn + 1
    const target = event.target
    if (target instanceof HTMLInputElement && !target.matches('.cell-input')) return
    if (
      rowCount * columnCount <= 1 &&
      target instanceof HTMLInputElement &&
      target.selectionStart !== target.selectionEnd
    ) {
      return
    }
    event.clipboardData.setData(
      'text/plain',
      selectionToTsv(rows, columns, selectionAnchor, activeCell),
    )
    event.preventDefault()
  }

  function handleCut(event: ClipboardEvent<HTMLDivElement>) {
    const rowCount = selectedBounds.lastRow - selectedBounds.firstRow + 1
    const columnCount = selectedBounds.lastColumn - selectedBounds.firstColumn + 1
    const target = event.target
    if (target instanceof HTMLInputElement && !target.matches('.cell-input')) return
    if (
      rowCount * columnCount <= 1 &&
      target instanceof HTMLInputElement &&
      target.selectionStart !== target.selectionEnd
    ) {
      return
    }
    const copied = selectionToTsv(rows, columns, selectionAnchor, activeCell)
    event.clipboardData.setData('text/plain', copied)
    event.preventDefault()
    const emptyValues = Array.from({ length: rowCount }, () =>
      Array.from({ length: columnCount }, () => ''),
    )
    pasteCells(selectedBounds.firstRow, selectedBounds.firstColumn, emptyValues)
  }

  async function copySession() {
    if (!session) return
    const { summary } = session
    const additionalResults = Object.fromEntries(
      Object.entries(session).filter(
        ([key, value]) =>
          !['title', 'columnName', 'summary', 'createdAt'].includes(key) && value !== undefined,
      ),
    )
    const testResult = session.equivalence
      ? `\nMode: ${session.equivalence.mode}\nDifference: ${formatValue(session.equivalence.difference)}\nEquivalence bounds: [${formatValue(session.equivalence.lowerEquivalenceBound)}, ${formatValue(session.equivalence.upperEquivalenceBound)}]\nLargest TOST p-value: ${formatPValue(session.equivalence.pValue, language)}\nEquivalent: ${session.equivalence.equivalent ? 'Yes' : 'No'}`
      : session.oneSampleT
        ? `\nt(${session.oneSampleT.degreesOfFreedom}): ${formatValue(session.oneSampleT.statistic)}\ndf: ${session.oneSampleT.degreesOfFreedom}\np-value: ${formatPValue(session.oneSampleT.pValue, language)}\nCI: [${formatValue(session.oneSampleT.confidenceInterval[0])}, ${formatValue(session.oneSampleT.confidenceInterval[1])}]`
        : session.oneSampleZ
          ? `\nz: ${formatValue(session.oneSampleZ.statistic)}\nσ: ${formatValue(session.oneSampleZ.knownStandardDeviation)}\np-value: ${formatPValue(session.oneSampleZ.pValue, language)}\nCI: [${formatValue(session.oneSampleZ.confidenceInterval[0])}, ${formatValue(session.oneSampleZ.confidenceInterval[1])}]`
          : session.twoSampleZ
            ? `\nz: ${formatValue(session.twoSampleZ.statistic)}\nMean difference: ${formatValue(session.twoSampleZ.difference)}\nσ₁ / σ₂: ${formatValue(session.twoSampleZ.knownStandardDeviation1)} / ${formatValue(session.twoSampleZ.knownStandardDeviation2)}\np-value: ${formatPValue(session.twoSampleZ.pValue, language)}\nCI: [${formatValue(session.twoSampleZ.confidenceInterval[0])}, ${formatValue(session.twoSampleZ.confidenceInterval[1])}]`
            : session.twoSampleT
              ? `\nt(${formatValue(session.twoSampleT.degreesOfFreedom)}): ${formatValue(session.twoSampleT.statistic)}\nMean difference: ${formatValue(session.twoSampleT.difference)}\np-value: ${formatPValue(session.twoSampleT.pValue, language)}\nCI: [${formatValue(session.twoSampleT.confidenceInterval[0])}, ${formatValue(session.twoSampleT.confidenceInterval[1])}]`
              : session.pairedT
                ? `\nt(${session.pairedT.degreesOfFreedom}): ${formatValue(session.pairedT.statistic)}\nPair count: ${session.pairedT.pairCount}\nMean difference: ${formatValue(session.pairedT.meanDifference)}\np-value: ${formatPValue(session.pairedT.pValue, language)}\nCI: [${formatValue(session.pairedT.confidenceInterval[0])}, ${formatValue(session.pairedT.confidenceInterval[1])}]`
                : session.oneProportion
                  ? `\nz: ${formatValue(session.oneProportion.statistic)}\nProportion: ${formatValue(session.oneProportion.observedProportion)}\np-value: ${formatPValue(session.oneProportion.pValue, language)}\nCI: [${formatValue(session.oneProportion.confidenceInterval[0])}, ${formatValue(session.oneProportion.confidenceInterval[1])}]`
                  : session.twoProportions
                    ? `\nz: ${formatValue(session.twoProportions.statistic)}\nDifference in proportions: ${formatValue(session.twoProportions.difference)}\np-value: ${formatPValue(session.twoProportions.pValue, language)}\nCI: [${formatValue(session.twoProportions.confidenceInterval[0])}, ${formatValue(session.twoProportions.confidenceInterval[1])}]`
                    : session.correlation
                      ? `\nr: ${formatValue(session.correlation.correlation)}\nCovariance: ${formatValue(session.correlation.covariance)}\nt: ${formatValue(session.correlation.statistic)}\np-value: ${formatPValue(session.correlation.pValue, language)}\nCI: [${formatValue(session.correlation.confidenceInterval[0])}, ${formatValue(session.correlation.confidenceInterval[1])}]`
                      : session.oneSamplePoissonRate
                        ? `\nEvents: ${session.oneSamplePoissonRate.eventCount}\nExposure: ${formatValue(session.oneSamplePoissonRate.totalExposure)}\nRate: ${formatValue(session.oneSamplePoissonRate.observedRate)}\nz: ${formatValue(session.oneSamplePoissonRate.statistic)}\np-value: ${formatPValue(session.oneSamplePoissonRate.pValue, language)}\nGarwood CI: [${formatValue(session.oneSamplePoissonRate.confidenceInterval[0])}, ${formatValue(session.oneSamplePoissonRate.confidenceInterval[1])}]`
                        : session.twoSamplePoissonRate
                          ? `\nRate difference: ${formatValue(session.twoSamplePoissonRate.difference)}\nz: ${formatValue(session.twoSamplePoissonRate.statistic)}\np-value: ${formatPValue(session.twoSamplePoissonRate.pValue, language)}\nCI: [${formatValue(session.twoSamplePoissonRate.confidenceInterval[0])}, ${formatValue(session.twoSamplePoissonRate.confidenceInterval[1])}]`
                          : session.varianceComparison
                            ? `\nF: ${formatValue(session.varianceComparison.fStatistic)}\nF p-value: ${formatPValue(session.varianceComparison.fPValue, language)}\nBartlett p-value: ${formatPValue(session.varianceComparison.bartlettPValue, language)}\nLevene p-value: ${formatPValue(session.varianceComparison.levenePValue, language)}`
                            : session.chiSquare
                              ? `\nχ²: ${formatValue(session.chiSquare.statistic)}\ndf: ${session.chiSquare.degreesOfFreedom}\np-value: ${formatPValue(session.chiSquare.pValue, language)}\nCramér V: ${formatValue(session.chiSquare.cramersV)}`
                              : session.chiSquareGoodnessOfFit
                                ? `\nχ²: ${formatValue(session.chiSquareGoodnessOfFit.statistic)}\ndf: ${session.chiSquareGoodnessOfFit.degreesOfFreedom}\np-value: ${formatPValue(session.chiSquareGoodnessOfFit.pValue, language)}\nCategories: ${session.chiSquareGoodnessOfFit.categories.join(', ')}`
                                : session.poissonGoodnessOfFit
                                  ? `\nλ (${session.poissonGoodnessOfFit.rateSource}): ${formatValue(session.poissonGoodnessOfFit.rate)}\nχ²: ${formatValue(session.poissonGoodnessOfFit.statistic)}\ndf: ${session.poissonGoodnessOfFit.degreesOfFreedom}\np-value: ${formatPValue(session.poissonGoodnessOfFit.pValue, language)}`
                                  : session.fisherExact
                                    ? `\nFisher's two-sided p-value: ${formatPValue(session.fisherExact.pValue, language)}\nOdds ratio: ${session.fisherExact.oddsRatio === null ? 'undefined' : formatValue(session.fisherExact.oddsRatio)}`
                                    : session.processCapability
                                      ? 'model' in session.processCapability
                                        ? session.processCapability.model === 'binomial'
                                          ? `\nDefect rate: ${formatValue(session.processCapability.defectRate)}\nPPM: ${formatValue(session.processCapability.ppm)}\nZ-bench: ${formatValue(session.processCapability.zBench)}`
                                          : `\nDPU: ${formatValue(session.processCapability.dpu)}\nPPM: ${formatValue(session.processCapability.ppm)}\nZ-bench: ${formatValue(session.processCapability.zBench)}`
                                        : 'distribution' in session.processCapability
                                          ? `\nDistribution: ${session.processCapability.distribution}\nPpk: ${formatValue(session.processCapability.ppk)}\nObserved PPM: ${formatValue(session.processCapability.observedPpm)}\nExpected PPM: ${formatValue(session.processCapability.expectedPpm)}`
                                          : `\nCp/Cpk: ${formatValue(session.processCapability.cp)} / ${formatValue(session.processCapability.cpk)}\nPp/Ppk: ${formatValue(session.processCapability.pp)} / ${formatValue(session.processCapability.ppk)}\nWithin Z-bench: ${formatValue(session.processCapability.zBenchWithin)}\nObserved PPM: ${formatValue(session.processCapability.observedPpm)}\nExpected PPM (normal): ${formatValue(session.processCapability.expectedOverallPpm)}`
                                      : session.imrControlChart
                                        ? `\nI-center: ${formatValue(session.imrControlChart.individuals.centerLine)}\nI-LCL/UCL: ${formatValue(session.imrControlChart.individuals.lowerControlLimit)} / ${formatValue(session.imrControlChart.individuals.upperControlLimit)}\nMR̄: ${formatValue(session.imrControlChart.averageMovingRange)}\nMR-UCL: ${formatValue(session.imrControlChart.movingRange.upperControlLimit)}\nRule signals: ${session.imrControlChart.signals.length}`
                                        : session.graph
                                          ? `\nChart: ${englishLegacyGraph(session.graph).title}\nn: ${session.graph.sampleCount}`
                                          : session.gageRr
                                            ? `\nGage R&R: ${formatValue(session.gageRr.percentStudyVariation.gageRr)} % study variation\n% contribution: ${formatValue(session.gageRr.percentContribution.gageRr)}\nndc: ${session.gageRr.numberOfDistinctCategories}`
                                            : session.subgroupControlChart
                                              ? `\nSubgroups: ${session.subgroupControlChart.subgroupCount}\nn/subgroup: ${session.subgroupControlChart.subgroupSize}\nXbar center: ${formatValue(session.subgroupControlChart.xbar.centerLine)}\n${session.subgroupControlChart.variabilityChart.toUpperCase()} center: ${formatValue(session.subgroupControlChart.variability.centerLine)}\nRule signals: ${session.subgroupControlChart.signals.length}`
                                              : session.normalAD
                                                ? `\nA²: ${formatValue(session.normalAD.statistic)}\nAdjusted A²: ${formatValue(session.normalAD.adjustedStatistic)}\np-value: ${formatPValue(session.normalAD.pValue, language)}\nα: ${formatValue(session.normalAD.alpha)}`
                                                : session.normalKS
                                                  ? `\nD+: ${formatValue(session.normalKS.dPlus)}\nD−: ${formatValue(session.normalKS.dMinus)}\nD: ${formatValue(session.normalKS.statistic)}\np-value: ${formatPValue(session.normalKS.pValue, language)}\nμ: ${formatValue(session.normalKS.hypothesizedMean)}\nσ: ${formatValue(session.normalKS.hypothesizedStandardDeviation)}`
                                                  : Object.keys(additionalResults).length > 0
                                                    ? `\n${JSON.stringify(additionalResults, null, 2)}`
                                                    : ''
    const summaryText = summary
      ? `\nCount: ${summary.count}\nMean: ${formatValue(summary.mean)}\nMedian: ${formatValue(summary.median)}\nStandard deviation: ${formatValue(summary.standardDeviation)}\nVariance: ${formatValue(summary.variance)}\nStandard error: ${formatValue(summary.standardError)}\nQ1 (R-7): ${formatValue(summary.firstQuartile)}\nQ3 (R-7): ${formatValue(summary.thirdQuartile)}\nRange: ${formatValue(summary.range)}\nMin: ${formatValue(summary.minimum)}\nMax: ${formatValue(summary.maximum)}`
      : ''
    const text = `${sessionTitle(session)}: ${session.columnName}${summaryText}${testResult}\n${verificationDescription(session)}`
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const field = document.createElement('textarea')
      field.value = text
      field.style.position = 'fixed'
      field.style.opacity = '0'
      document.body.append(field)
      field.select()
      const copied = document.execCommand('copy')
      field.remove()
      if (!copied) {
        setToast(
          language === 'sv' ? 'Sessionen kunde inte kopieras.' : 'The session could not be copied.',
        )
        return
      }
    }
    setToast(language === 'sv' ? 'Sessionsresultatet kopierat.' : 'Session result copied.')
  }

  async function runCommand(action: string) {
    setCommandPaletteOpen(false)
    setCommandQuery('')
    showMenuAction(action)
  }

  function toggleMenu(button: HTMLButtonElement, key: string) {
    if (menuOpen === key) {
      setMenuOpen(null)
      return
    }
    const bounds = button.getBoundingClientRect()
    const menuWidth = 224
    const viewportPadding = 8
    const left =
      bounds.left + menuWidth <= window.innerWidth - viewportPadding
        ? bounds.left
        : Math.max(viewportPadding, bounds.right - menuWidth)
    const availableBelow = Math.max(0, window.innerHeight - bounds.bottom - viewportPadding)
    const availableAbove = Math.max(0, bounds.top - viewportPadding)
    const estimatedHeight = Math.min(menuContent[key].length * 36 + 16, window.innerHeight - 16)
    const openBelow = availableBelow >= estimatedHeight || availableBelow >= availableAbove
    const availableHeight = openBelow ? availableBelow : availableAbove
    const maxHeight = Math.max(80, Math.min(estimatedHeight, availableHeight))
    const top = openBelow ? bounds.bottom : Math.max(viewportPadding, bounds.top - maxHeight)
    setMenuPosition({ top, left, maxHeight })
    setMenuOpen(key)
  }

  const comparisonEntries = sessionHistory
    .filter((entry) => comparisonIds.includes(entry.id))
    .map<AnalysisRecord>((entry) => ({
      id: entry.id,
      kind: sessionTitle(entry.result),
      title: sessionTitle(entry.result),
      columnName: entry.result.columnName,
      createdAt: entry.result.createdAt?.toISOString() ?? new Date(0).toISOString(),
      source: entry.source,
      result: entry.result,
      status: 'success',
    }))
  const reportSections = useMemo<ReportSection[]>(
    () =>
      sessionHistory.map((entry) => {
        const result = entry.result
        const metrics = comparisonMetrics(result)
        const graphs = graphsForSession(result, language).map((graph, index) => {
          const displayedGraph = language === 'sv' ? graph : englishLegacyGraph(graph)
          return {
            id: `${entry.id}:${index}`,
            alt: `${displayedGraph.title}. ${displayedGraph.sampleCount} observations. ${displayedGraph.xTitle} by ${displayedGraph.yTitle}.`,
            model: displayedGraph,
          }
        })
        return {
          id: entry.id,
          title: `${sessionTitle(result)} · ${result.columnName}`,
          body: [
            `Analysis run: ${result.createdAt.toLocaleString('en-US')}`,
            `Worksheet: ${englishSheetName(entry.source.sheetName)}`,
            `Rows included: ${entry.source.rowIndexes.length}`,
            `Variables available: ${entry.source.columns.map((column) => column.name).join(', ') || 'None'}`,
            `Input fingerprint: ${entry.source.inputHash}`,
            '',
            result.summary
              ? `Descriptive summary\nCount: ${result.summary.count}\nMean: ${formatValue(result.summary.mean)}\nMedian: ${formatValue(result.summary.median)}\nStandard deviation: ${formatValue(result.summary.standardDeviation)}`
              : 'Descriptive summary: Not available for this analysis.',
            '',
            result.fractionalDoeAnalysis
              ? `Fractional DOE alias contrasts\n${result.fractionalDoeAnalysis.mainEffects
                  .map(
                    (effect) =>
                      `${effect.aliasEquation}: coefficient ${formatValue(effect.coefficient)}, effect ${formatValue(effect.effect)}`,
                  )
                  .join(
                    '\n',
                  )}\nDefining relation: ${result.fractionalDoeAnalysis.definingRelation.join('; ')}\nNo p-values computed; contrasts are descriptive and alias-confounded.`
              : '',
            `Estimate: ${metrics.estimate}`,
            `Statistic: ${metrics.statistic}`,
            `p-value: ${metrics.pValue}`,
            `Interval: ${metrics.interval}`,
            `Decision: ${metrics.decision}`,
            '',
            verificationDescription(result),
          ].join('\n'),
          graphs,
        }
      }),
    [language, sessionHistory],
  )
  const comparisonWarning = incompatibleComparisonReason(comparisonEntries)
  const hasExistingProject =
    rows.length > 0 ||
    columns.length > 0 ||
    (projectName !== 'New project' && projectName !== 'Nytt projekt')

  function confirmDiscardAnalysis(): boolean {
    return (
      sessionHistory.length === 0 ||
      window.confirm(
        'This replaces the current analysis history and its report results. A workbook project file does not include them. Create a complete local backup first if you need to keep them. Continue?',
      )
    )
  }

  function beginNewProject(): boolean {
    if (
      hasExistingProject &&
      !window.confirm('Create a new workbook? The current local workbook will be replaced.')
    ) {
      return false
    }
    if (!confirmDiscardAnalysis()) return false
    replaceWorkbook({ columns: [], rows: [] })
    setSession(null)
    setFilterQuery('')
    setTargetColumn('')
    setProjectName('New project')
    setSavedAt(null)
    setHasEnteredWorkspace(true)
    return true
  }

  if (!workbookReady) {
    return (
      <div className="app-loading" role="status">
        {t('loadingWorkbook')}
      </div>
    )
  }

  if (!hasEnteredWorkspace) {
    return (
      <>
        {(saveError || Object.keys(storageErrors).length > 0) && (
          <div role="alert">
            {saveError ?? 'Some local data could not be saved. Open Local backup for details.'}
          </div>
        )}
        <HomePage
          projectName={projectName}
          hasExistingProject={hasExistingProject}
          rowCount={rows.length}
          columnCount={columns.length}
          savedAt={savedAt}
          toast={toast}
          onContinue={() => setHasEnteredWorkspace(true)}
          onCreate={beginNewProject}
          onOpen={() => projectInputRef.current?.click()}
          onLocalBackup={() => setLocalBackupOpen(true)}
          onBrowseSamples={() => setSampleDataDialogOpen(true)}
          onAnalyze={() => setDecisionGuideOpen(true)}
          onImprove={() => {
            setQualityStudioRequested(true)
            setQualityStudioOpen(true)
          }}
          onVisualize={() => setGraphDialogOpen(true)}
          onStartMethod={(method) => {
            const methodActions: Record<string, string> = {
              'Descriptive statistics': 'descriptiveStatistics',
              'One-sample t-test': 'oneSampleT',
              'Two-sample t-test': 'twoSampleT',
              'Paired t-test': 'pairedT',
              Correlation: 'correlation',
              'Linear regression': 'linearRegression',
              'One-way ANOVA': 'oneWayAnova',
              'Nonparametric tests': 'nonparametricTests',
              'Process capability': 'processCapability',
              'Gage R&R': 'gageRr',
              'Gage study': 'gageStudy',
              'Attribute agreement': 'attributeAgreement',
              'Control charts': 'subgroupControlChart',
              'Acceptance sampling': 'acceptanceSampling',
              'Quality toolkit': 'qualityStudio',
              'Two-level factorial': 'twoLevelFactorial',
              'Response surface': 'responseSurface',
              'General linear model': 'generalLinearModel',
              'Time series analysis': 'timeSeriesAnalysis',
              'Survival analysis': 'survivalAnalysis',
              'Power and sample size': 'powerSampleSize',
            }
            const action = methodActions[method]
            if (action && beginNewProject()) showMenuAction(action)
          }}
        />
        <Dialog.Root open={localBackupOpen} onOpenChange={setLocalBackupOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="dialog-overlay" />
            <Dialog.Content className="dialog-content app-dialog">
              <Dialog.Title className="app-dialog-title">Local backup</Dialog.Title>
              <Dialog.Description className="app-dialog-description">
                Back up or restore this browser's MeanStat data.
              </Dialog.Description>
              <Dialog.Close asChild>
                <button
                  className="icon-button app-dialog-close"
                  type="button"
                  aria-label="Close local backup"
                >
                  <X size={15} />
                </button>
              </Dialog.Close>
              <LocalBackupPanel
                getWorkbook={() => workbookDocument(useWorkbookStore.getState())}
                workbookAvailable={!workbookLoadFailed}
                onRestoreStart={() => {
                  restoreInProgressRef.current = true
                }}
                onRestoreFailure={() => {
                  restoreInProgressRef.current = false
                }}
              />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <input
          ref={projectInputRef}
          className="hidden-input"
          type="file"
          accept=".meanstat,.statlab,.json,application/json"
          onChange={(event) => {
            void openProject(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        <SampleDataDialog
          open={sampleDataDialogOpen}
          datasets={sampleDatasets()}
          language={language}
          onOpenChange={setSampleDataDialogOpen}
          onLoad={(dataset) => {
            if (!confirmDiscardAnalysis()) return
            replaceData(dataset.columns, dataset.rows)
            setProjectName(dataset.name)
            setSession(null)
            setHasEnteredWorkspace(true)
          }}
        />
        <DecisionGuideDialog open={decisionGuideOpen} onOpenChange={setDecisionGuideOpen} />
        {qualityStudioRequested && (
          <DialogChunkBoundary language={language}>
            <LazyQualityStudioDialog
              open={qualityStudioOpen}
              language={language}
              theme={theme}
              onOpenChange={setQualityStudioOpen}
            />
          </DialogChunkBoundary>
        )}
        <GraphDialog
          open={graphDialogOpen}
          initialColumn={targetColumn}
          numericColumns={numericColumns}
          categoryColumns={categoryColumns}
          language={language}
          onOpenChange={setGraphDialogOpen}
          onSubmit={(selection, addToDashboard) => {
            void runGraphAnalysis(selection, addToDashboard)
          }}
        />
      </>
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a
          className="brand"
          href="#home"
          aria-label="MeanStat home"
          onClick={(event) => {
            event.preventDefault()
            if (
              (saveError || hasPendingLocalWrites() || Object.keys(storageFailures()).length > 0) &&
              !window.confirm(
                'Some local changes are unsaved or still saving. Leaving may discard them. Continue?',
              )
            )
              return
            setHasEnteredWorkspace(false)
          }}
        >
          <img className="brand-mark" src="/meanstat-icon.svg" alt="" />
          <span className="brand-name">
            Mean<span>Stat</span>
          </span>
        </a>
        <div className="project-name">
          <strong>{projectName}</strong>
          <span> / </span>
          {activeWorksheet ? worksheetName(activeWorksheet) : ''}
        </div>
        <div
          className="topbar-workspace-status"
          aria-label={language === 'sv' ? 'Arbetsboksstatus' : 'Workspace status'}
          data-save-state={
            saveError ? 'error' : hasDraft || workbookSaveState !== 'saved' ? 'pending' : 'saved'
          }
        >
          <span className="topbar-status-dot" />
          <span>
            {saveError
              ? 'Not saved'
              : hasDraft
                ? 'Editing, not yet saved'
                : workbookSaveState === 'saved'
                  ? 'Workbook saved locally'
                  : 'Saving workbook…'}
          </span>
          {activeColumn && (
            <span className="topbar-status-column">
              {activeColumn.id} · {activeColumn.name}
            </span>
          )}
        </div>
        <div className="topbar-spacer" />
        <button
          className="icon-button"
          type="button"
          title={t('theme')}
          aria-label={t('theme')}
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        >
          {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
        </button>
        <button
          className="command-search-button"
          type="button"
          title={language === 'sv' ? 'Sök kommando · Ctrl/Cmd+K' : 'Search commands · Ctrl/Cmd+K'}
          aria-label={language === 'sv' ? 'Sök kommando' : 'Search commands'}
          onClick={() => {
            setCommandQuery('')
            setCommandIndex(0)
            setCommandPaletteOpen(true)
          }}
        >
          <Search size={15} />
          <span>{language === 'sv' ? 'Sök kommando' : 'Search'}</span>
          <kbd>Ctrl K</kbd>
        </button>
      </header>

      <nav className="menubar" aria-label="Main menu">
        {menuKeys.map((key) => (
          <button
            key={key}
            className="menu-button"
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen === key}
            onClick={(event) => toggleMenu(event.currentTarget, key)}
          >
            {t(key)}
          </button>
        ))}
        {menuOpen && (
          <div
            className="menu-popover"
            role="menu"
            style={{
              top: menuPosition.top,
              left: menuPosition.left,
              maxHeight: menuPosition.maxHeight,
            }}
          >
            {menuContent[menuOpen].map((action) => (
              <button
                key={action}
                type="button"
                role="menuitem"
                disabled={action === 'copySession' && !session}
                onClick={() => showMenuAction(action)}
              >
                {actionLabelKeys[action] ? t(actionLabelKeys[action]) : action}
              </button>
            ))}
          </div>
        )}
      </nav>

      <section className="toolbar" aria-label="Toolbar">
        <button
          className="toolbar-button"
          type="button"
          title={t('undo')}
          disabled={!canUndo && !hasDraft}
          onClick={undo}
        >
          <Undo2 size={15} />
          {t('undo')}
        </button>
        <button
          className="toolbar-button"
          type="button"
          title={t('redo')}
          disabled={!canRedo}
          onClick={redo}
        >
          <Redo2 size={15} />
          {t('redo')}
        </button>
        <span className="toolbar-divider" />
        <button
          className="toolbar-button"
          type="button"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={15} />
          {t('import')}
        </button>
        <button className="toolbar-button" type="button" onClick={exportCsv}>
          <Download size={15} />
          {t('export')}
        </button>
        <label className="toolbar-search">
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            value={filterQuery}
            onChange={(event) => setFilterQuery(event.target.value)}
            placeholder={t('searchRows')}
            aria-label={t('searchRows')}
          />
        </label>
        <button
          className="toolbar-button"
          type="button"
          onClick={() => {
            insertRow(activeCell.row)
            recordMacroAction({ type: 'add-row', rowIndex: activeCell.row })
          }}
        >
          <Rows3 size={15} />
          {t('addRow')}
        </button>
        <button
          className="toolbar-button"
          type="button"
          onClick={() => {
            addColumn()
            recordMacroAction({ type: 'add-column', name: `Column ${columns.length + 1}` })
          }}
        >
          <Columns3 size={15} />
          {t('addColumn')}
        </button>
        <div className="toolbar-spacer" />
        <label className="analysis-run-control" htmlFor="analysis-column">
          <Sigma size={13} />
          {language === 'sv' ? 'Kolumn' : 'Column'}
          <select
            id="analysis-column"
            value={targetColumn}
            onChange={(event) => setTargetColumn(event.target.value)}
            aria-label={language === 'sv' ? 'Analyskolumn' : 'Analysis column'}
          >
            {numericColumns.map((column) => (
              <option key={column.id} value={column.id}>
                {column.id} · {column.name}
              </option>
            ))}
          </select>
        </label>
        <button
          className="toolbar-button primary analysis-run-button"
          type="button"
          onClick={() => void runAnalysis()}
        >
          <BarChart3 size={15} />
          {t('run')}
        </button>
      </section>

      {saveError && (
        <div className="workbook-save-warning" role="alert">
          <span>{saveError}</span>
          {!workbookLoadFailed && (
            <button type="button" onClick={saveProject}>
              Export workbook
            </button>
          )}
        </div>
      )}
      <div className="workspace">
        <aside className="navigator" aria-label="Project navigator">
          <div className="nav-heading">
            PROJECT <MoreHorizontal size={15} />
          </div>
          <div className="nav-section">{language === 'sv' ? 'Arbetsbok' : 'Workbook'}</div>
          {worksheets.map((worksheet) => (
            <button
              className={`nav-item${worksheet.id === activeSheetId ? ' active' : ''}`}
              type="button"
              key={worksheet.id}
              onClick={() => openWorksheet(worksheet.id)}
            >
              <Grid2X2 size={14} />
              {worksheetName(worksheet)}
              <span className="nav-count">
                {worksheet.id === activeSheetId ? rows.length : worksheet.rows.length}
              </span>
            </button>
          ))}
          <div className="nav-section">Session</div>
          <button
            className="nav-item"
            type="button"
            onClick={() =>
              document.getElementById('session')?.scrollIntoView({ behavior: 'smooth' })
            }
          >
            <Clock3 size={14} />
            Analysis results<span className="nav-count">{session ? '1' : '0'}</span>
          </button>
          {session && (
            <button
              className="nav-item indented"
              type="button"
              onClick={() =>
                document.getElementById('session')?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              <Sigma size={13} />
              {sessionTitle(session)}
            </button>
          )}
          <div className="nav-section">{language === 'sv' ? 'Utdata' : 'Output'}</div>
          <button
            className="nav-item"
            type="button"
            onClick={() => {
              if (graphCount === 0) setGraphDialogOpen(true)
              else {
                const panel = document.getElementById('session')
                panel?.scrollIntoView({ behavior: 'smooth' })
                panel?.focus()
              }
            }}
          >
            <Activity size={14} />
            {language === 'sv' ? 'Grafer' : 'Graphs'}
            <span className="nav-count">{graphCount}</span>
          </button>
          <button className="nav-item" type="button" onClick={() => setDashboardOpen(true)}>
            <LayoutDashboard size={14} />
            Dashboard
            <span className="nav-count">{dashboardBlocks.length}</span>
          </button>
          <div className="nav-bottom">
            {language === 'sv' ? 'Lokal arbetsbok' : 'Local workbook'}
            <br />
            {language === 'sv' ? 'Senast sparad' : 'Last saved'}{' '}
            {savedAt
              ? savedAt.toLocaleTimeString(i18n.language === 'sv' ? 'sv-SE' : 'en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : language === 'sv'
                ? 'nyss'
                : 'not yet'}
            <div className="verification-chip">
              <CircleHelp size={11} />
              {t('unverified')}
            </div>
          </div>
        </aside>

        <main className="main-column" id="arbetsblad" tabIndex={-1}>
          <div className="sheet-heading">
            <div>
              <div className="eyebrow">
                {language === 'sv' ? 'DATA · ARBETSBOK' : 'DATA · WORKBOOK'}
              </div>
              <h1>{activeWorksheet ? worksheetName(activeWorksheet) : t('sheet')}</h1>
              <p>
                {language === 'sv'
                  ? `${rows.length} rader · ${columns.length} kolumner`
                  : `${rows.length} rows · ${columns.length} columns`}
              </p>
              <div
                className="sheet-health"
                aria-label={language === 'sv' ? 'Datastatus' : 'Data status'}
              >
                <span>
                  <strong>{numericColumns.length}</strong>{' '}
                  {language === 'sv' ? 'numeriska' : 'numeric'}
                </span>
                <span>
                  <strong>{categoryColumns.length}</strong>{' '}
                  {language === 'sv' ? 'kategorier' : 'categories'}
                </span>
                <span>
                  <strong>{validNumericCount}</strong>{' '}
                  {language === 'sv' ? 'giltiga värden' : 'valid values'}
                </span>
              </div>
            </div>
            <div className="heading-actions">
              <button
                className="icon-button"
                type="button"
                title={language === 'sv' ? 'Sortera aktiv kolumn' : 'Sort active column'}
                aria-label={language === 'sv' ? 'Sortera aktiv kolumn' : 'Sort active column'}
                onClick={() => {
                  if (activeColumn) sortByColumn(activeColumn.id, sortDirection)
                  setSortDirection(sortDirection === 'ascending' ? 'descending' : 'ascending')
                }}
              >
                <ArrowDownAZ size={15} />
              </button>
              <button
                className="icon-button"
                type="button"
                title={
                  language === 'sv'
                    ? 'Exportera projektfil (.meanstat, endast arbetsboken)'
                    : 'Export workbook project (.meanstat, workbook only)'
                }
                aria-label={
                  language === 'sv'
                    ? 'Exportera projektfil (.meanstat, endast arbetsboken)'
                    : 'Export workbook project (.meanstat, workbook only)'
                }
                onClick={saveProject}
              >
                <Save size={15} />
              </button>
            </div>
          </div>
          <div
            className="sheet-tabs"
            role="group"
            aria-label={language === 'sv' ? 'Arbetsblad' : 'Worksheets'}
          >
            {worksheets.map((worksheet) =>
              renamingWorksheetId === worksheet.id ? (
                <form
                  className="sheet-tab-editing"
                  key={worksheet.id}
                  onSubmit={(event) => {
                    event.preventDefault()
                    const renamed = renameWorksheetInStore(worksheet.id, worksheetNameDraft)
                    if (!renamed) {
                      setToast(
                        language === 'sv'
                          ? 'Namnet måste vara unikt och får inte vara tomt.'
                          : 'Name must be unique and cannot be blank.',
                      )
                      return
                    }
                    setRenamingWorksheetId(null)
                    setToast(
                      language === 'sv' ? 'Arbetsbladet har bytt namn.' : 'Worksheet renamed.',
                    )
                  }}
                >
                  <input
                    autoFocus
                    maxLength={64}
                    value={worksheetNameDraft}
                    onChange={(event) => setWorksheetNameDraft(event.target.value)}
                    aria-label={language === 'sv' ? 'Nytt arbetsbladsnamn' : 'New worksheet name'}
                  />
                  <button
                    className="icon-button"
                    type="submit"
                    title={language === 'sv' ? 'Spara namn' : 'Save name'}
                    aria-label={language === 'sv' ? 'Spara namn' : 'Save name'}
                  >
                    <Check size={14} />
                  </button>
                  <button
                    className="icon-button"
                    type="button"
                    title={language === 'sv' ? 'Avbryt namnbyte' : 'Cancel rename'}
                    aria-label={language === 'sv' ? 'Avbryt namnbyte' : 'Cancel rename'}
                    onClick={() => setRenamingWorksheetId(null)}
                  >
                    <X size={14} />
                  </button>
                </form>
              ) : (
                <button
                  className={`sheet-tab${worksheet.id === activeSheetId ? ' active' : ''}`}
                  type="button"
                  key={worksheet.id}
                  aria-pressed={worksheet.id === activeSheetId}
                  onClick={() => openWorksheet(worksheet.id)}
                >
                  <Grid2X2 size={13} />
                  {worksheetName(worksheet)}
                </button>
              ),
            )}
            <button
              className="sheet-tab add-tab"
              type="button"
              title={language === 'sv' ? 'Nytt arbetsblad' : 'New worksheet'}
              aria-label={language === 'sv' ? 'Nytt arbetsblad' : 'New worksheet'}
              onClick={addWorksheet}
            >
              <Plus size={14} />
            </button>
            <div
              className="worksheet-actions"
              role="group"
              aria-label={language === 'sv' ? 'Arbetsbladsåtgärder' : 'Worksheet actions'}
            >
              <button
                className="icon-button"
                type="button"
                title={language === 'sv' ? 'Byt namn på arbetsbladet' : 'Rename worksheet'}
                aria-label={language === 'sv' ? 'Byt namn på arbetsbladet' : 'Rename worksheet'}
                onClick={renameActiveWorksheet}
              >
                <Pencil size={14} />
              </button>
              <button
                className="icon-button"
                type="button"
                disabled={worksheets.length <= 1}
                title={
                  worksheets.length <= 1
                    ? language === 'sv'
                      ? 'Minst ett arbetsblad måste finnas kvar'
                      : 'At least one worksheet must remain'
                    : language === 'sv'
                      ? 'Ta bort arbetsbladet'
                      : 'Delete worksheet'
                }
                aria-label={language === 'sv' ? 'Ta bort arbetsbladet' : 'Delete worksheet'}
                onClick={deleteActiveWorksheet}
              >
                <Trash2 size={14} />
              </button>
            </div>
            {pendingDeleteWorksheetId === activeSheetId && (
              <div
                className="worksheet-delete-confirm"
                role="group"
                aria-label={language === 'sv' ? 'Bekräfta borttagning' : 'Confirm deletion'}
              >
                <span>
                  {language === 'sv'
                    ? `Ta bort "${activeWorksheet ? worksheetName(activeWorksheet) : ''}"?`
                    : `Delete "${activeWorksheet ? worksheetName(activeWorksheet) : ''}"?`}
                </span>
                <button
                  className="icon-button"
                  type="button"
                  autoFocus
                  title={language === 'sv' ? 'Bekräfta borttagning' : 'Confirm deletion'}
                  aria-label={language === 'sv' ? 'Bekräfta borttagning' : 'Confirm deletion'}
                  onClick={confirmWorksheetDeletion}
                >
                  <Check size={14} />
                </button>
                <button
                  className="icon-button"
                  type="button"
                  title={language === 'sv' ? 'Avbryt' : 'Cancel'}
                  aria-label={language === 'sv' ? 'Avbryt' : 'Cancel'}
                  onClick={() => setPendingDeleteWorksheetId(null)}
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
          <div className="formula-bar" role="group" aria-label="Worksheet formula bar">
            <span className="formula-address">
              {activeColumn
                ? getCellAddress({
                    row: activeCell.row,
                    columnIndex: activeCell.column,
                    columns,
                    rows,
                  })
                : 'A1'}
            </span>
            <span className="formula-name">{activeColumn?.name ?? 'Column'}</span>
            <span className="formula-symbol" aria-hidden="true">
              fx
            </span>
            <input
              className="formula-input"
              aria-label="Active cell formula"
              autoCorrect="off"
              value={formulaDraft}
              onFocus={() => setFormulaEditing(true)}
              onChange={(event) => {
                setFormulaDraft(event.target.value)
                setFormulaEditing(true)
              }}
              onBlur={() => {
                let columnId = activeColumn?.id
                if (!columnId) {
                  columnId = appendColumn(
                    language === 'sv' ? 'Variabel 1' : 'Variable 1',
                    'numeric',
                    [],
                  )
                  setActiveCell(0, 0)
                }
                if (formulaDraft !== (rows[activeCell.row]?.[columnId] ?? '')) {
                  setCell(activeCell.row, columnId, formulaDraft)
                  recordMacroAction({
                    type: 'set-cell',
                    row: activeCell.row,
                    columnId,
                    value: formulaDraft,
                  })
                }
                setFormulaEditing(false)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  event.currentTarget.blur()
                }
                if (event.key === 'Escape') {
                  event.preventDefault()
                  setFormulaDraft(rows[activeCell.row]?.[activeColumn?.id ?? ''] ?? '')
                  setFormulaEditing(false)
                  event.currentTarget.blur()
                }
              }}
              placeholder="Enter text or =SUM(A1:A10)"
            />
          </div>
          <div
            className="sheet-scroll"
            autoCorrect="off"
            role="region"
            aria-label="Worksheet clipboard area"
            tabIndex={0}
            ref={scrollRef}
            onCopy={handleCopy}
            onCut={handleCut}
            onPaste={handlePaste}
          >
            <table className="data-table" aria-label="Editable worksheet">
              <thead>
                <tr>
                  <th className="corner">#</th>
                  {columns.map((column, columnIndex) => (
                    <th
                      className="data-column-header"
                      key={column.id}
                      style={{ width: column.type === 'text' ? 138 : 112 }}
                    >
                      {renamingColumnId === column.id ? (
                        <form
                          className="column-label-editing"
                          onSubmit={(event) => {
                            event.preventDefault()
                            const nextName = columnNameDraft.trim()
                            if (!nextName) {
                              setToast(t('columnNameRequired'))
                              return
                            }
                            renameColumn(column.id, nextName)
                            recordMacroAction({
                              type: 'rename-column',
                              columnId: column.id,
                              name: nextName,
                            })
                            setRenamingColumnId(null)
                          }}
                        >
                          <input
                            autoFocus
                            maxLength={64}
                            value={columnNameDraft}
                            onChange={(event) => setColumnNameDraft(event.target.value)}
                            aria-label={t('newColumnName')}
                          />
                          <button
                            className="icon-button"
                            type="submit"
                            title={t('saveName')}
                            aria-label={t('saveName')}
                          >
                            <Check size={13} />
                          </button>
                          <button
                            className="icon-button"
                            type="button"
                            title={t('cancelRename')}
                            aria-label={t('cancelRename')}
                            onClick={() => setRenamingColumnId(null)}
                          >
                            <X size={13} />
                          </button>
                        </form>
                      ) : (
                        <div className="column-heading">
                          <button
                            className="column-label"
                            type="button"
                            onClick={() => {
                              setSelectionAnchor({ row: 0, column: columnIndex })
                              setActiveCell(Math.max(rows.length - 1, 0), columnIndex)
                              if (column.type === 'numeric') setTargetColumn(column.id)
                            }}
                            onDoubleClick={() => {
                              setColumnNameDraft(column.name)
                              setRenamingColumnId(column.id)
                            }}
                          >
                            <span className="column-id">{column.id}</span>
                            <span className="column-name">{column.name}</span>
                          </button>
                          <button
                            className="column-rename-button"
                            type="button"
                            title={`Rename column ${column.name}`}
                            aria-label={`Rename column ${column.name}`}
                            onClick={() => {
                              setColumnNameDraft(column.name)
                              setRenamingColumnId(column.id)
                            }}
                          >
                            <Pencil size={10} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                      <select
                        className="column-type"
                        aria-label={`Data type for ${column.name}`}
                        value={column.type}
                        onChange={(event) => {
                          const type = event.target.value
                          if (type !== 'text' && type !== 'numeric' && type !== 'date') return
                          try {
                            setColumnType(column.id, type)
                            setToast(`${column.name}: data type changed to ${type}.`)
                          } catch (error) {
                            setToast(error instanceof Error ? error.message : 'Type change failed.')
                          }
                        }}
                      >
                        <option value="numeric">numeric</option>
                        <option value="text">text</option>
                        <option value="date">date/time</option>
                      </select>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td className="empty-filter" colSpan={columns.length + 1}>
                      {t('emptySheet')}
                    </td>
                  </tr>
                )}
                {rows.length > 0 && visibleRowIndexes.length === 0 && (
                  <tr>
                    <td className="empty-filter" colSpan={columns.length + 1}>
                      {t('noMatchingRows')}
                    </td>
                  </tr>
                )}
                {topPadding > 0 && (
                  <tr aria-hidden="true">
                    <td colSpan={columns.length + 1} style={{ height: topPadding }} />
                  </tr>
                )}
                {virtualRows.map((virtualRow) => {
                  const rowIndex = visibleRowIndexes[virtualRow.index]
                  const row = rows[rowIndex]
                  return (
                    <tr key={rowIndex}>
                      <td className="row-number">
                        <button
                          type="button"
                          aria-label={`Select row ${rowIndex + 1}`}
                          onMouseDown={(event) => {
                            event.preventDefault()
                            setSelectionAnchor({ row: rowIndex, column: 0 })
                            setActiveCell(rowIndex, Math.max(columns.length - 1, 0))
                          }}
                        >
                          {rowIndex + 1}
                        </button>
                      </td>
                      {columns.map((column, columnIndex) => (
                        <td
                          className={`cell${
                            rowIndex >= selectedBounds.firstRow &&
                            rowIndex <= selectedBounds.lastRow &&
                            columnIndex >= selectedBounds.firstColumn &&
                            columnIndex <= selectedBounds.lastColumn
                              ? ' selected'
                              : ''
                          }`}
                          key={column.id}
                          onMouseEnter={() => {
                            if (isDraggingFill) {
                              fillTargetRef.current = { row: rowIndex, column: columnIndex }
                            }
                          }}
                        >
                          <GridCell
                            key={`${rowIndex}-${column.id}-${row[column.id] ?? ''}`}
                            rowIndex={rowIndex}
                            column={column}
                            value={row[column.id] ?? ''}
                            displayValue={resolveCellFormula(row[column.id] ?? '', {
                              row: rowIndex,
                              columnIndex,
                              columns,
                              rows,
                            })}
                            isActive={
                              activeCell.row === rowIndex && activeCell.column === columnIndex
                            }
                            isSelected={
                              rowIndex >= selectedBounds.firstRow &&
                              rowIndex <= selectedBounds.lastRow &&
                              columnIndex >= selectedBounds.firstColumn &&
                              columnIndex <= selectedBounds.lastColumn
                            }
                            isDragging={isDraggingSelection}
                            onActivate={(extend) => activateCell(rowIndex, columnIndex, extend)}
                            onExtendSelection={extendActiveSelection}
                            onDragStart={() => setIsDraggingSelection(true)}
                            onDragEnter={() => activateCell(rowIndex, columnIndex, true)}
                            onDraftChange={setHasDraft}
                            onCommit={(value) => {
                              setCell(rowIndex, column.id, value)
                              recordMacroAction({
                                type: 'set-cell',
                                row: rowIndex,
                                columnId: column.id,
                                value,
                              })
                            }}
                          />
                          {rowIndex === selectedBounds.lastRow &&
                            columnIndex === selectedBounds.lastColumn &&
                            !isDraggingFill && (
                              <button
                                className="fill-handle"
                                type="button"
                                aria-label={language === 'sv' ? 'Fyll markering' : 'Fill selection'}
                                title={
                                  language === 'sv'
                                    ? 'Dra för att fylla celler'
                                    : 'Drag to fill cells'
                                }
                                onMouseDown={(event) => {
                                  event.preventDefault()
                                  event.stopPropagation()
                                  startFillDrag()
                                }}
                                onClick={(event) => event.preventDefault()}
                              />
                            )}
                        </td>
                      ))}
                    </tr>
                  )
                })}
                {bottomPadding > 0 && (
                  <tr aria-hidden="true">
                    <td colSpan={columns.length + 1} style={{ height: bottomPadding }} />
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="sheet-footer">
            <span>
              {visibleRowIndexes.length === rows.length
                ? rows.length
                : `${visibleRowIndexes.length} / ${rows.length}`}{' '}
              {t('rows')}
            </span>
            <span>
              {columns.length} {t('columns')}
            </span>
            <span>
              {validNumericCount} {language === 'sv' ? 'numeriska värden' : 'numeric values'}
            </span>
            <span className="footer-spacer" />
            <span>
              <kbd>Ctrl</kbd> + Z {t('undo').toLowerCase()}
            </span>
          </div>
        </main>

        <aside className="session-panel" id="session" aria-label={t('session')} tabIndex={-1}>
          <div className="session-title">
            <h2>{t('session')}</h2>
            <div className="session-title-actions">
              {sessionHistory.length > 0 && (
                <div
                  className="session-view-toggle"
                  aria-label={language === 'sv' ? 'Resultatvy' : 'Result view'}
                >
                  <button
                    type="button"
                    className={resultView === 'cards' ? 'active' : ''}
                    aria-pressed={resultView === 'cards'}
                    onClick={() => setResultView('cards')}
                  >
                    {language === 'sv' ? 'Kort' : 'Cards'}
                  </button>
                  <button
                    type="button"
                    className={resultView === 'compare' ? 'active' : ''}
                    aria-pressed={resultView === 'compare'}
                    onClick={() => setResultView('compare')}
                  >
                    {language === 'sv' ? 'Jämför' : 'Compare'}
                  </button>
                </div>
              )}
              <span>
                {language === 'sv'
                  ? `${sessionHistory.length} resultat (högst 40)`
                  : `${sessionHistory.length} results (40 max)`}
              </span>
              {sessionHistory.length > 0 && (
                <button
                  className="icon-button"
                  type="button"
                  title={language === 'sv' ? 'Rensa alla analyser' : 'Clear all analyses'}
                  aria-label={language === 'sv' ? 'Rensa alla analyser' : 'Clear all analyses'}
                  onClick={clearSessionHistory}
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
          <div className="session-verification-strip">
            <CircleHelp size={13} />
            <span>Reference checks cover selected cases, not every result or its assumptions.</span>
          </div>
          {sessionHistory.length > 0 && (
            <label className="toolbar-search session-history-search">
              <Search size={14} aria-hidden="true" />
              <input
                type="search"
                value={sessionSearchQuery}
                onChange={(event) => setSessionSearchQuery(event.target.value)}
                placeholder={language === 'sv' ? 'Sök resultat' : 'Search results'}
                aria-label={language === 'sv' ? 'Sök analysresultat' : 'Search analysis results'}
              />
            </label>
          )}
          {sessionHistory.length > 0 && (
            <nav
              className="session-history-list"
              aria-label={language === 'sv' ? 'Analysresultat' : 'Analysis history'}
            >
              {sessionHistory
                .filter((entry) => {
                  const query = sessionSearchQuery.trim().toLocaleLowerCase()
                  if (!query) return true
                  return `${sessionTitle(entry.result)} ${entry.result.columnName}`
                    .toLocaleLowerCase()
                    .includes(query)
                })
                .map((entry) => (
                  <div className="session-history-row" key={entry.id}>
                    <button
                      className={`session-history-select${entry.id === activeSessionId ? ' active' : ''}`}
                      type="button"
                      aria-current={entry.id === activeSessionId ? 'true' : undefined}
                      onClick={() => activateSession(entry)}
                    >
                      <span>{sessionTitle(entry.result)}</span>
                      <small>{entry.result.columnName}</small>
                    </button>
                    <input
                      type="checkbox"
                      checked={comparisonIds.includes(entry.id)}
                      aria-label={`Compare ${sessionTitle(entry.result)}`}
                      onChange={() =>
                        setComparisonIds((current) =>
                          current.includes(entry.id)
                            ? current.filter((id) => id !== entry.id)
                            : [...current, entry.id].slice(-6),
                        )
                      }
                    />
                    <button
                      className="icon-button"
                      type="button"
                      aria-label={`${language === 'sv' ? 'Ta bort analys' : 'Remove analysis'}: ${sessionTitle(entry.result)}`}
                      onClick={() => removeSession(entry.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
            </nav>
          )}
          {comparisonEntries.length >= 2 && resultView === 'compare' && (
            <section className="analysis-comparison" aria-label="Analysis comparison">
              <h3>Analysis comparison</h3>
              {comparisonWarning ? (
                <p className="session-caption">{comparisonWarning}</p>
              ) : (
                <div className="analysis-comparison-table-wrap">
                  <table className="analysis-comparison-table">
                    <thead>
                      <tr>
                        <th>Metric</th>
                        {comparisonEntries.map((entry) => (
                          <th key={entry.id}>{entry.title}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Column</td>
                        {comparisonEntries.map((entry) => (
                          <td key={entry.id}>{entry.columnName}</td>
                        ))}
                      </tr>
                      <tr>
                        <td>Created</td>
                        {comparisonEntries.map((entry) => (
                          <td key={entry.id}>{new Date(entry.createdAt).toLocaleTimeString()}</td>
                        ))}
                      </tr>
                      <tr>
                        <td>Rows</td>
                        {comparisonEntries.map((entry) => (
                          <td key={entry.id}>{entry.source.rowIndexes.length}</td>
                        ))}
                      </tr>
                      <tr>
                        <td>Worksheet</td>
                        {comparisonEntries.map((entry) => (
                          <td key={entry.id}>{englishSheetName(entry.source.sheetName)}</td>
                        ))}
                      </tr>
                      <tr>
                        <td>Estimate</td>
                        {comparisonEntries.map((entry) => (
                          <td key={entry.id}>
                            {comparisonMetrics(entry.result as SessionResult).estimate}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td>Statistic</td>
                        {comparisonEntries.map((entry) => (
                          <td key={entry.id}>
                            {comparisonMetrics(entry.result as SessionResult).statistic}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td>p-value</td>
                        {comparisonEntries.map((entry) => (
                          <td key={entry.id}>
                            {comparisonMetrics(entry.result as SessionResult).pValue}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td>Interval</td>
                        {comparisonEntries.map((entry) => (
                          <td key={entry.id}>
                            {comparisonMetrics(entry.result as SessionResult).interval}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td>Decision</td>
                        {comparisonEntries.map((entry) => (
                          <td key={entry.id}>
                            {comparisonMetrics(entry.result as SessionResult).decision}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td>Verification scope</td>
                        {comparisonEntries.map((entry) => (
                          <td key={entry.id}>
                            <VerificationEvidence
                              result={entry.result as SessionResult}
                              onOpenRegistry={() => setAppDialog('analysis')}
                            />
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
          {session ? (
            <div
              className={
                resultView === 'cards'
                  ? 'session-result-grid'
                  : 'session-result-grid session-result-grid-compare'
              }
            >
              {resultView === 'cards' ? (
                <article className="session-entry">
                  <div className="session-time">
                    {session.createdAt.toLocaleTimeString(language === 'sv' ? 'sv-SE' : 'en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </div>
                  <h3>
                    {sessionTitle(session)} · {session.columnName}
                  </h3>
                  <VerificationEvidence
                    result={session}
                    onOpenRegistry={() => setAppDialog('analysis')}
                  />
                  {session.summary && (
                    <div className="stat-grid">
                      <div className="stat-cell">
                        <span>Count</span>
                        <strong>{session.summary.count}</strong>
                      </div>
                      <div className="stat-cell">
                        <span>Mean</span>
                        <strong>{formatValue(session.summary.mean)}</strong>
                      </div>
                      <div className="stat-cell">
                        <span>Median</span>
                        <strong>{formatValue(session.summary.median)}</strong>
                      </div>
                      <div className="stat-cell">
                        <span>Standard deviation</span>
                        <strong>{formatValue(session.summary.standardDeviation)}</strong>
                      </div>
                      <div className="stat-cell">
                        <span>Variance</span>
                        <strong>{formatValue(session.summary.variance)}</strong>
                      </div>
                      <div className="stat-cell">
                        <span>Standard error</span>
                        <strong>{formatValue(session.summary.standardError)}</strong>
                      </div>
                      <div className="stat-cell">
                        <span>Q1 · R-7</span>
                        <strong>{formatValue(session.summary.firstQuartile)}</strong>
                      </div>
                      <div className="stat-cell">
                        <span>Q3 · R-7</span>
                        <strong>{formatValue(session.summary.thirdQuartile)}</strong>
                      </div>
                      <div className="stat-cell">
                        <span>Range</span>
                        <strong>{formatValue(session.summary.range)}</strong>
                      </div>
                      <div className="stat-cell">
                        <span>Minimum</span>
                        <strong>{formatValue(session.summary.minimum)}</strong>
                      </div>
                      <div className="stat-cell">
                        <span>Maximum</span>
                        <strong>{formatValue(session.summary.maximum)}</strong>
                      </div>
                    </div>
                  )}
                  {session.equivalence && (
                    <section className="t-test-result" aria-label="Equivalence test result">
                      <h4>TOST equivalence test</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>Mode</span>
                          <strong>{session.equivalence.mode}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Difference</span>
                          <strong>{formatValue(session.equivalence.difference)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Lower bound</span>
                          <strong>{formatValue(session.equivalence.lowerEquivalenceBound)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Upper bound</span>
                          <strong>{formatValue(session.equivalence.upperEquivalenceBound)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Largest TOST p-value</span>
                          <strong>{formatPValue(session.equivalence.pValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Alpha</span>
                          <strong>{formatValue(session.equivalence.alpha)}</strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {session.equivalence.equivalent
                          ? 'The difference is within the equivalence bounds at the selected significance level.'
                          : 'The difference is not demonstrated to be within the equivalence bounds.'}
                      </p>
                    </section>
                  )}
                  {session.logisticRegression && (
                    <section
                      className="t-test-result logistic-result"
                      aria-label="Logistic regression result"
                    >
                      <h4>Logistic regression</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>Rows</span>
                          <strong>{session.logisticRegression.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Accuracy</span>
                          <strong>{formatValue(session.logisticRegression.accuracy * 100)}%</strong>
                        </div>
                        <div className="stat-cell">
                          <span>McFadden R²</span>
                          <strong>{formatValue(session.logisticRegression.rSquared)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>AUC</span>
                          <strong>{formatValue(session.logisticRegression.auc)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Best threshold</span>
                          <strong>
                            {formatValue(
                              session.logisticRegression.roc.reduce(
                                (best, point) =>
                                  point.sensitivity + point.specificity - 1 >
                                  best.sensitivity + best.specificity - 1
                                    ? point
                                    : best,
                                session.logisticRegression.roc[0],
                              ).threshold,
                            )}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>Converged</span>
                          <strong>{session.logisticRegression.converged ? 'Yes' : 'No'}</strong>
                        </div>
                      </div>
                      <div className="logistic-detail-grid">
                        <div className="logistic-coefficients">
                          <h5>Coefficients and odds ratios</h5>
                          <div className="logistic-table-scroll">
                            <table>
                              <thead>
                                <tr>
                                  <th>Term</th>
                                  <th>Estimate</th>
                                  <th>Odds ratio</th>
                                  <th>95% CI</th>
                                  <th>p</th>
                                </tr>
                              </thead>
                              <tbody>
                                {session.logisticRegression.coefficients.map((coefficient) => (
                                  <tr key={coefficient.term}>
                                    <th>{coefficient.term}</th>
                                    <td>{formatValue(coefficient.estimate)}</td>
                                    <td>{formatValue(Math.exp(coefficient.estimate))}</td>
                                    <td>
                                      {formatValue(Math.exp(coefficient.confidenceInterval[0]))} to{' '}
                                      {formatValue(Math.exp(coefficient.confidenceInterval[1]))}
                                    </td>
                                    <td>{formatPValue(coefficient.pValue, language)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                        <div className="logistic-roc">
                          <div className="logistic-roc-heading">
                            <h5>ROC curve</h5>
                            <span>AUC {formatValue(session.logisticRegression.auc)}</span>
                          </div>
                          <svg
                            viewBox="0 0 200 150"
                            role="img"
                            aria-label="Receiver operating characteristic curve"
                          >
                            <line x1="10" y1="130" x2="190" y2="130" />
                            <line x1="10" y1="130" x2="10" y2="10" />
                            <line
                              className="logistic-roc-reference"
                              x1="10"
                              y1="130"
                              x2="190"
                              y2="10"
                            />
                            <polyline
                              points={session.logisticRegression.roc
                                .map((point) => {
                                  const falsePositive = 1 - point.specificity
                                  return `${10 + falsePositive * 180},${130 - point.sensitivity * 120}`
                                })
                                .join(' ')}
                            />
                          </svg>
                          <div className="logistic-roc-axis">
                            <span>1 - specificity</span>
                            <span>Sensitivity</span>
                          </div>
                        </div>
                      </div>
                    </section>
                  )}
                  {session.poissonRegression && (
                    <section className="t-test-result" aria-label="Poisson regression result">
                      <h4>Poisson regression</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>Rows</span>
                          <strong>{session.poissonRegression.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Deviance</span>
                          <strong>{formatValue(session.poissonRegression.deviance)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Pseudo R²</span>
                          <strong>{formatValue(session.poissonRegression.pseudoRSquared)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Converged</span>
                          <strong>{session.poissonRegression.converged ? 'Yes' : 'No'}</strong>
                        </div>
                      </div>
                    </section>
                  )}
                  {session.pca && (
                    <section className="t-test-result" aria-label="PCA result">
                      <h4>Principal component analysis</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>Rows</span>
                          <strong>{session.pca.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Variables</span>
                          <strong>{session.pca.variables}</strong>
                        </div>
                        {session.pca.components.slice(0, 3).map((component, index) => (
                          <div className="stat-cell" key={index}>
                            <span>PC {index + 1}</span>
                            <strong>{formatValue(component.proportion * 100)}%</strong>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                  {session.kMeans && (
                    <section className="t-test-result" aria-label="K-means result">
                      <h4>K-means clustering</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>Rows</span>
                          <strong>{session.kMeans.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Clusters</span>
                          <strong>{session.kMeans.clusters}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Iterations</span>
                          <strong>{session.kMeans.iterations}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Within SS</span>
                          <strong>{formatValue(session.kMeans.withinClusterSumSquares)}</strong>
                        </div>
                      </div>
                    </section>
                  )}
                  {session.factorAnalysis && (
                    <section className="t-test-result" aria-label="Factor analysis result">
                      <h4>Factor analysis</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>Factors</span>
                          <strong>{session.factorAnalysis.factorCount}</strong>
                        </div>
                        {session.factorAnalysis.eigenvalues.slice(0, 4).map((value, index) => (
                          <div className="stat-cell" key={index}>
                            <span>Eigenvalue {index + 1}</span>
                            <strong>{formatValue(value)}</strong>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                  {session.hierarchicalClusters && (
                    <section className="t-test-result" aria-label="Hierarchical clustering result">
                      <h4>Hierarchical clustering</h4>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th>Cluster</th>
                              <th>Members</th>
                              <th>Distance</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.hierarchicalClusters.map((cluster) => (
                              <tr key={cluster.clusterId}>
                                <td>{cluster.clusterId}</td>
                                <td>{cluster.members.join(', ')}</td>
                                <td>{formatValue(cluster.distance)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}
                  {session.linearDiscriminant && (
                    <section className="t-test-result" aria-label="Linear discriminant result">
                      <h4>Linear discriminant analysis</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>Groups</span>
                          <strong>{session.linearDiscriminant.groups.length}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Accuracy</span>
                          <strong>{formatValue(session.linearDiscriminant.accuracy * 100)}%</strong>
                        </div>
                      </div>
                    </section>
                  )}
                  {session.cronbachAlpha !== undefined && (
                    <section className="t-test-result" aria-label="Cronbach alpha result">
                      <h4>Cronbach alpha</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>Alpha</span>
                          <strong>{formatValue(session.cronbachAlpha)}</strong>
                        </div>
                      </div>
                    </section>
                  )}
                  {session.multiGroupLogRank && (
                    <section className="t-test-result" aria-label="Multi-group log-rank result">
                      <h4>Multi-group log-rank</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>Groups</span>
                          <strong>{session.multiGroupLogRank.groupCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>χ² statistic</span>
                          <strong>{formatValue(session.multiGroupLogRank.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>df</span>
                          <strong>{session.multiGroupLogRank.degreesOfFreedom}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>
                            {formatPValue(session.multiGroupLogRank.pValue, language)}
                          </strong>
                        </div>
                      </div>
                    </section>
                  )}
                  {session.acceleratedLife && (
                    <section className="t-test-result" aria-label="Accelerated life result">
                      <h4>Accelerated lognormal life</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>n</span>
                          <strong>{session.acceleratedLife.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Residual σ</span>
                          <strong>
                            {formatValue(session.acceleratedLife.residualStandardDeviation)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>R²</span>
                          <strong>{formatValue(session.acceleratedLife.rSquared)}</strong>
                        </div>
                      </div>
                    </section>
                  )}
                  {session.oneSampleT && (
                    <section
                      className="t-test-result"
                      aria-label={language === 'sv' ? 'Resultat från t-test' : 'T-test result'}
                    >
                      <h4>
                        {language === 'sv' ? 'Tvåsidigt test av medelvärde' : 'Two-sided mean test'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>t</span>
                          <strong>{formatValue(session.oneSampleT.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Degrees of freedom</span>
                          <strong>{session.oneSampleT.degreesOfFreedom}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.oneSampleT.pValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>H₀ mean</span>
                          <strong>{formatValue(session.oneSampleT.hypothesizedMean)}</strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {100 * (1 - session.oneSampleT.alpha)}% confidence interval: [
                        {formatValue(session.oneSampleT.confidenceInterval[0])},{' '}
                        {formatValue(session.oneSampleT.confidenceInterval[1])}]
                      </p>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `Vid α = ${formatValue(session.oneSampleT.alpha)} ${session.oneSampleT.pValue < session.oneSampleT.alpha ? 'förkastas H₀; resultatet är statistiskt signifikant.' : 'kan H₀ inte förkastas; resultatet är inte statistiskt signifikant.'}`
                          : `At α = ${formatValue(session.oneSampleT.alpha)} ${session.oneSampleT.pValue < session.oneSampleT.alpha ? 'reject H₀; the result is statistically significant.' : 'do not reject H₀; the result is not statistically significant.'}`}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Antaganden: oberoende observationer och ungefär normal population vid små urval; antagandena har inte testats.'
                          : 'Assumptions: independent observations and an approximately normal population for small samples; assumptions were not tested.'}
                      </p>
                    </section>
                  )}
                  {session.oneSampleZ && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? '1-urvals Z-testresultat' : 'One-sample Z-test result'
                      }
                    >
                      <h4>
                        {language === 'sv'
                          ? 'Tvåsidigt 1-urvals Z-test'
                          : 'Two-sided one-sample Z-test'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>z</span>
                          <strong>{formatValue(session.oneSampleZ.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>n</span>
                          <strong>{session.oneSampleZ.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.oneSampleZ.pValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Known σ</span>
                          <strong>{formatValue(session.oneSampleZ.knownStandardDeviation)}</strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {100 * (1 - session.oneSampleZ.alpha)}% confidence interval: [
                        {formatValue(session.oneSampleZ.confidenceInterval[0])},{' '}
                        {formatValue(session.oneSampleZ.confidenceInterval[1])}]
                      </p>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `Vid α = ${formatValue(session.oneSampleZ.alpha)} ${session.oneSampleZ.pValue < session.oneSampleZ.alpha ? 'förkastas H₀; resultatet är statistiskt signifikant.' : 'kan H₀ inte förkastas; resultatet är inte statistiskt signifikant.'}`
                          : `At α = ${formatValue(session.oneSampleZ.alpha)} ${session.oneSampleZ.pValue < session.oneSampleZ.alpha ? 'reject H₀; the result is statistically significant.' : 'do not reject H₀; the result is not statistically significant.'}`}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Populationsstandardavvikelsen anges som känd. Oberoende och normalitet har inte testats.'
                          : 'The population standard deviation is supplied as known. Independence and normality were not tested.'}
                      </p>
                    </section>
                  )}
                  {session.twoSampleZ && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? '2-urvals Z-testresultat' : 'Two-sample Z-test result'
                      }
                    >
                      <h4>
                        {language === 'sv'
                          ? 'Tvåsidigt 2-urvals Z-test'
                          : 'Two-sided two-sample Z-test'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>n₁ / n₂</span>
                          <strong>
                            {session.twoSampleZ.count1} / {session.twoSampleZ.count2}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>Mean difference</span>
                          <strong>{formatValue(session.twoSampleZ.difference)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>z</span>
                          <strong>{formatValue(session.twoSampleZ.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.twoSampleZ.pValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Known σ₁ / σ₂</span>
                          <strong>
                            {formatValue(session.twoSampleZ.knownStandardDeviation1)} /{' '}
                            {formatValue(session.twoSampleZ.knownStandardDeviation2)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>H₀ difference</span>
                          <strong>{formatValue(session.twoSampleZ.hypothesizedDifference)}</strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {100 * (1 - session.twoSampleZ.alpha)}% confidence interval for μ₁ − μ₂: [
                        {formatValue(session.twoSampleZ.confidenceInterval[0])},{' '}
                        {formatValue(session.twoSampleZ.confidenceInterval[1])}]
                      </p>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `Vid α = ${formatValue(session.twoSampleZ.alpha)} ${session.twoSampleZ.pValue < session.twoSampleZ.alpha ? 'förkastas H₀; medelskillnaden är statistiskt signifikant.' : 'kan H₀ inte förkastas; medelskillnaden är inte statistiskt signifikant.'}`
                          : `At α = ${formatValue(session.twoSampleZ.alpha)} ${session.twoSampleZ.pValue < session.twoSampleZ.alpha ? 'reject H₀; the mean difference is statistically significant.' : 'do not reject H₀; the mean difference is not statistically significant.'}`}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Kända populationsstandardavvikelser används. Oberoende och normalitet har inte testats.'
                          : 'Known population standard deviations are used. Independence and normality were not tested.'}
                      </p>
                    </section>
                  )}
                  {session.twoSampleT && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Welch t-testresultat' : 'Welch t-test result'
                      }
                    >
                      <h4>{language === 'sv' ? 'Welch tvåsidigt test' : 'Welch two-sided test'}</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>n₁ / n₂</span>
                          <strong>
                            {session.twoSampleT.count1} / {session.twoSampleT.count2}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>Mean difference</span>
                          <strong>{formatValue(session.twoSampleT.difference)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>t</span>
                          <strong>{formatValue(session.twoSampleT.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Degrees of freedom</span>
                          <strong>{formatValue(session.twoSampleT.degreesOfFreedom)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.twoSampleT.pValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>H₀ difference</span>
                          <strong>{formatValue(session.twoSampleT.hypothesizedDifference)}</strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {100 * (1 - session.twoSampleT.alpha)}% confidence interval for μ₁ − μ₂: [
                        {formatValue(session.twoSampleT.confidenceInterval[0])},{' '}
                        {formatValue(session.twoSampleT.confidenceInterval[1])}]
                      </p>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `Vid α = ${formatValue(session.twoSampleT.alpha)} ${session.twoSampleT.pValue < session.twoSampleT.alpha ? 'förkastas H₀; skillnaden är statistiskt signifikant.' : 'kan H₀ inte förkastas; skillnaden är inte statistiskt signifikant.'}`
                          : `At α = ${formatValue(session.twoSampleT.alpha)} ${session.twoSampleT.pValue < session.twoSampleT.alpha ? 'reject H₀; the difference is statistically significant.' : 'do not reject H₀; the difference is not statistically significant.'}`}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Welch-metoden kräver inte lika varianser. Oberoende och normalitetsantaganden har inte testats.'
                          : 'Welch does not assume equal variances. Independence and normality assumptions were not tested.'}
                      </p>
                    </section>
                  )}
                  {session.pairedT && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Parat t-testresultat' : 'Paired t-test result'
                      }
                    >
                      <h4>
                        {language === 'sv' ? 'Parat tvåsidigt test' : 'Paired two-sided test'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>Pair count</span>
                          <strong>{session.pairedT.pairCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Mean difference</span>
                          <strong>{formatValue(session.pairedT.meanDifference)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>t</span>
                          <strong>{formatValue(session.pairedT.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Degrees of freedom</span>
                          <strong>{session.pairedT.degreesOfFreedom}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.pairedT.pValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>H₀ difference</span>
                          <strong>{formatValue(session.pairedT.hypothesizedDifference)}</strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {100 * (1 - session.pairedT.alpha)}% confidence interval for paired
                        differences: [{formatValue(session.pairedT.confidenceInterval[0])},{' '}
                        {formatValue(session.pairedT.confidenceInterval[1])}]
                      </p>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `Vid α = ${formatValue(session.pairedT.alpha)} ${session.pairedT.pValue < session.pairedT.alpha ? 'förkastas H₀; medelskillnaden är statistiskt signifikant.' : 'kan H₀ inte förkastas; medelskillnaden är inte statistiskt signifikant.'}`
                          : `At α = ${formatValue(session.pairedT.alpha)} ${session.pairedT.pValue < session.pairedT.alpha ? 'reject H₀; the mean difference is statistically significant.' : 'do not reject H₀; the mean difference is not statistically significant.'}`}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Antaganden: oberoende par och ungefär normalfördelade differenser vid små urval; antagandena har inte testats.'
                          : 'Assumptions: independent pairs and approximately normal differences for small samples; assumptions were not tested.'}
                      </p>
                    </section>
                  )}
                  {session.oneProportion && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv'
                          ? '1-proportionstestresultat'
                          : 'One-proportion test result'
                      }
                    >
                      <h4>
                        {language === 'sv'
                          ? 'Tvåsidigt 1-proportion Z-test'
                          : 'Two-sided one-proportion Z-test'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>n</span>
                          <strong>{session.oneProportion.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Successes</span>
                          <strong>{session.oneProportion.successes}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Observed proportion</span>
                          <strong>{formatValue(session.oneProportion.observedProportion)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>z</span>
                          <strong>{formatValue(session.oneProportion.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.oneProportion.pValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>H₀ proportion</span>
                          <strong>
                            {formatValue(session.oneProportion.hypothesizedProportion)}
                          </strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {100 * (1 - session.oneProportion.alpha)}% Wilson confidence interval: [
                        {formatValue(session.oneProportion.confidenceInterval[0])},{' '}
                        {formatValue(session.oneProportion.confidenceInterval[1])}]
                      </p>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `Vid α = ${formatValue(session.oneProportion.alpha)} ${session.oneProportion.pValue < session.oneProportion.alpha ? 'förkastas H₀; andelen skiljer sig statistiskt signifikant från p₀.' : 'kan H₀ inte förkastas; ingen statistiskt signifikant skillnad från p₀ visas.'}`
                          : `At α = ${formatValue(session.oneProportion.alpha)} ${session.oneProportion.pValue < session.oneProportion.alpha ? 'reject H₀; the proportion differs significantly from p₀.' : 'do not reject H₀; no significant difference from p₀ is shown.'}`}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? `Normalapproximation; Expected under H₀: ${formatValue(session.oneProportion.expectedSuccesses)} framgångar och ${formatValue(session.oneProportion.expectedFailures)} failures. Små förväntade antal kan försämra approximationen.`
                          : `Normal approximation; expected under H₀: ${formatValue(session.oneProportion.expectedSuccesses)} successes and ${formatValue(session.oneProportion.expectedFailures)} failures. Small expected counts can reduce accuracy.`}
                      </p>
                    </section>
                  )}
                  {session.twoProportions && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv'
                          ? '2-proportionstestresultat'
                          : 'Two-proportion test result'
                      }
                    >
                      <h4>
                        {language === 'sv'
                          ? 'Tvåsidigt 2-proportion Z-test'
                          : 'Two-sided two-proportion Z-test'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>n₁ / n₂</span>
                          <strong>
                            {session.twoProportions.count1} / {session.twoProportions.count2}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>Proportion p₁</span>
                          <strong>{formatValue(session.twoProportions.proportion1)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Proportion p₂</span>
                          <strong>{formatValue(session.twoProportions.proportion2)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Difference in proportions</span>
                          <strong>{formatValue(session.twoProportions.difference)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>z</span>
                          <strong>{formatValue(session.twoProportions.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.twoProportions.pValue, language)}</strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {100 * (1 - session.twoProportions.alpha)}% Newcombe-Wilson confidence
                        interval for p₁ − p₂: [
                        {formatValue(session.twoProportions.confidenceInterval[0])},{' '}
                        {formatValue(session.twoProportions.confidenceInterval[1])}]
                      </p>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `Vid α = ${formatValue(session.twoProportions.alpha)} ${session.twoProportions.pValue < session.twoProportions.alpha ? 'förkastas H₀; andelarna skiljer sig statistiskt signifikant.' : 'kan H₀ inte förkastas; ingen statistiskt signifikant skillnad visas.'}`
                          : `At α = ${formatValue(session.twoProportions.alpha)} ${session.twoProportions.pValue < session.twoProportions.alpha ? 'reject H₀; the proportions differ significantly.' : 'do not reject H₀; no significant difference is shown.'}`}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? `Oberoende grupper antas. Poolat under H₀: Expected antal framgångar/failures ${formatValue(session.twoProportions.expectedSuccesses1)}/${formatValue(session.twoProportions.expectedFailures1)} och ${formatValue(session.twoProportions.expectedSuccesses2)}/${formatValue(session.twoProportions.expectedFailures2)}. Små förväntade antal kan försämra normalapproximationen.`
                          : `Independent groups are assumed. Pooled under H₀: expected successes/failures ${formatValue(session.twoProportions.expectedSuccesses1)}/${formatValue(session.twoProportions.expectedFailures1)} and ${formatValue(session.twoProportions.expectedSuccesses2)}/${formatValue(session.twoProportions.expectedFailures2)}. Small expected counts can reduce normal-approximation accuracy.`}
                      </p>
                    </section>
                  )}
                  {session.correlation && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Korrelationsresultat' : 'Correlation results'
                      }
                    >
                      <h4>{language === 'sv' ? 'Pearsons korrelation' : 'Pearson correlation'}</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>Complete pairs</span>
                          <strong>{session.correlation.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Pearsons r</span>
                          <strong>{formatValue(session.correlation.correlation)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Covariance</span>
                          <strong>{formatValue(session.correlation.covariance)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>t</span>
                          <strong>{formatValue(session.correlation.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Degrees of freedom</span>
                          <strong>{session.correlation.degreesOfFreedom}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.correlation.pValue, language)}</strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {100 * (1 - session.correlation.alpha)}% Fisher-z confidence interval for r:
                        [{formatValue(session.correlation.confidenceInterval[0])},{' '}
                        {formatValue(session.correlation.confidenceInterval[1])}]
                      </p>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `Vid α = ${formatValue(session.correlation.alpha)} ${session.correlation.pValue < session.correlation.alpha ? 'förkastas H₀: ρ = 0; korrelationen är statistiskt signifikant.' : 'kan H₀: ρ = 0 inte förkastas.'}`
                          : `At α = ${formatValue(session.correlation.alpha)} ${session.correlation.pValue < session.correlation.alpha ? 'reject H₀: ρ = 0; the correlation is statistically significant.' : 'do not reject H₀: ρ = 0.'}`}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Pearson mäter linjärt samband. Oberoende par, linearitet och avsaknad av starka avvikare har inte testats.'
                          : 'Pearson measures linear association. Independent pairs, linearity, and absence of strong outliers were not tested.'}
                      </p>
                    </section>
                  )}
                  {session.oneSamplePoissonRate && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Poisson-hastighetsresultat' : 'Poisson rate result'
                      }
                    >
                      <h4>
                        {language === 'sv'
                          ? 'Tvåsidigt Poisson-hastighetstest'
                          : 'Two-sided Poisson rate test'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>Observations</span>
                          <strong>{session.oneSamplePoissonRate.observationCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Events</span>
                          <strong>{session.oneSamplePoissonRate.eventCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Total exposure</span>
                          <strong>{formatValue(session.oneSamplePoissonRate.totalExposure)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Observed rate</span>
                          <strong>{formatValue(session.oneSamplePoissonRate.observedRate)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>z</span>
                          <strong>{formatValue(session.oneSamplePoissonRate.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>
                            {formatPValue(session.oneSamplePoissonRate.pValue, language)}
                          </strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {100 * (1 - session.oneSamplePoissonRate.alpha)}% Garwood confidence
                        interval: [{formatValue(session.oneSamplePoissonRate.confidenceInterval[0])}
                        , {formatValue(session.oneSamplePoissonRate.confidenceInterval[1])}]
                      </p>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `Vid α = ${formatValue(session.oneSamplePoissonRate.alpha)} ${session.oneSamplePoissonRate.pValue < session.oneSamplePoissonRate.alpha ? 'förkastas H₀; hastigheten skiljer sig statistiskt signifikant från λ₀.' : 'kan H₀ inte förkastas; ingen statistiskt signifikant skillnad från λ₀ visas.'}`
                          : `At α = ${formatValue(session.oneSamplePoissonRate.alpha)} ${session.oneSamplePoissonRate.pValue < session.oneSamplePoissonRate.alpha ? 'reject H₀; the rate differs significantly from λ₀.' : 'do not reject H₀; no significant difference from λ₀ is shown.'}`}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? `Poisson-scoretest med normalapproximation. Förväntade händelser under H₀: ${formatValue(session.oneSamplePoissonRate.expectedEvents)}. Oberoende och konstant hastighet har inte testats.`
                          : `Poisson score test with normal approximation. Expected events under H₀: ${formatValue(session.oneSamplePoissonRate.expectedEvents)}. Independence and constant-rate assumptions were not tested.`}
                      </p>
                    </section>
                  )}
                  {session.twoSamplePoissonRate && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Två Poisson-hastigheter' : 'Two Poisson rates'
                      }
                    >
                      <h4>
                        {language === 'sv'
                          ? 'Tvåsidigt 2-urvals Poisson-test'
                          : 'Two-sample Poisson rate test'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>Events 1 / 2</span>
                          <strong>
                            {session.twoSamplePoissonRate.eventCount1} /{' '}
                            {session.twoSamplePoissonRate.eventCount2}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>Exposure 1 / 2</span>
                          <strong>
                            {formatValue(session.twoSamplePoissonRate.totalExposure1)} /{' '}
                            {formatValue(session.twoSamplePoissonRate.totalExposure2)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>Rate 1 / 2</span>
                          <strong>
                            {formatValue(session.twoSamplePoissonRate.rate1)} /{' '}
                            {formatValue(session.twoSamplePoissonRate.rate2)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>Difference</span>
                          <strong>{formatValue(session.twoSamplePoissonRate.difference)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>z</span>
                          <strong>{formatValue(session.twoSamplePoissonRate.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>
                            {formatPValue(session.twoSamplePoissonRate.pValue, language)}
                          </strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {100 * (1 - session.twoSamplePoissonRate.alpha)}% confidence interval for
                        rate difference: [
                        {formatValue(session.twoSamplePoissonRate.confidenceInterval[0])},{' '}
                        {formatValue(session.twoSamplePoissonRate.confidenceInterval[1])}]
                      </p>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `Vid α = ${formatValue(session.twoSamplePoissonRate.alpha)} ${session.twoSamplePoissonRate.pValue < session.twoSamplePoissonRate.alpha ? 'förkastas H₀; hastigheterna skiljer sig statistiskt signifikant.' : 'kan H₀ inte förkastas; ingen statistiskt signifikant skillnad visas.'}`
                          : `At α = ${formatValue(session.twoSamplePoissonRate.alpha)} ${session.twoSamplePoissonRate.pValue < session.twoSamplePoissonRate.alpha ? 'reject H₀; the rates differ significantly.' : 'do not reject H₀; no significant difference is shown.'}`}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? `Oberoende grupper antas. Poolat under H₀: Expected ${formatValue(session.twoSamplePoissonRate.expectedEvents1)} respektive ${formatValue(session.twoSamplePoissonRate.expectedEvents2)} händelser. Normalapproximationens precision beror på antal händelser.`
                          : `Independent groups are assumed. Pooled under H₀: expected ${formatValue(session.twoSamplePoissonRate.expectedEvents1)} and ${formatValue(session.twoSamplePoissonRate.expectedEvents2)} events. Normal-approximation accuracy depends on event counts.`}
                      </p>
                    </section>
                  )}
                  {session.varianceComparison && (
                    <section
                      className="t-test-result"
                      aria-label={language === 'sv' ? 'Variansjämförelser' : 'Variance comparisons'}
                    >
                      <h4>{language === 'sv' ? 'Jämförelse av varianser' : 'Compare variances'}</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>s₁² / s₂²</span>
                          <strong>
                            {formatValue(session.varianceComparison.variance1)} /{' '}
                            {formatValue(session.varianceComparison.variance2)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>F ({session.varianceComparison.fDegreesOfFreedom.join(', ')})</span>
                          <strong>{formatValue(session.varianceComparison.fStatistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>F p-value</span>
                          <strong>
                            {formatPValue(session.varianceComparison.fPValue, language)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>Bartlett χ²</span>
                          <strong>
                            {formatValue(session.varianceComparison.bartlettStatistic)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>Bartlett p</span>
                          <strong>
                            {formatPValue(session.varianceComparison.bartlettPValue, language)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>Levene F</span>
                          <strong>{formatValue(session.varianceComparison.leveneStatistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Levene p</span>
                          <strong>
                            {formatPValue(session.varianceComparison.levenePValue, language)}
                          </strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {language === 'sv'
                          ? `F- och Bartlett-test förutsätter normalfördelning; median-Levene är robustare. p-valuen jämförs med α = ${formatValue(session.varianceComparison.alpha)}. Normalitet har inte testats.`
                          : `F and Bartlett tests assume normality; median-centered Levene is more robust. p-values are compared with α = ${formatValue(session.varianceComparison.alpha)}. Normality was not tested.`}
                      </p>
                    </section>
                  )}
                  {session.oneWayAnova && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Envägs-ANOVA-resultat' : 'One-way ANOVA result'
                      }
                    >
                      <h4>{language === 'sv' ? 'Envägs-ANOVA' : 'One-way ANOVA'}</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Grupper' : 'Groups'}</span>
                          <strong>{session.oneWayAnova.groupCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            F ({session.oneWayAnova.betweenGroupDegreesOfFreedom},{' '}
                            {session.oneWayAnova.withinGroupDegreesOfFreedom})
                          </span>
                          <strong>{formatValue(session.oneWayAnova.fStatistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.oneWayAnova.pValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>η²</span>
                          <strong>{formatValue(session.oneWayAnova.etaSquared)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>ω²</span>
                          <strong>{formatValue(session.oneWayAnova.omegaSquared)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>α</span>
                          <strong>{formatValue(session.oneWayAnova.alpha)}</strong>
                        </div>
                      </div>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">
                                {language === 'sv' ? 'Variationskälla' : 'Source'}
                              </th>
                              <th scope="col">SS</th>
                              <th scope="col">df</th>
                              <th scope="col">MS</th>
                              <th scope="col">F</th>
                              <th scope="col">p</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <th scope="row">
                                {language === 'sv' ? 'Mellan grupper' : 'Between groups'}
                              </th>
                              <td>{formatValue(session.oneWayAnova.betweenGroupSumSquares)}</td>
                              <td>{session.oneWayAnova.betweenGroupDegreesOfFreedom}</td>
                              <td>{formatValue(session.oneWayAnova.betweenGroupMeanSquare)}</td>
                              <td>{formatValue(session.oneWayAnova.fStatistic)}</td>
                              <td>{formatPValue(session.oneWayAnova.pValue, language)}</td>
                            </tr>
                            <tr>
                              <th scope="row">
                                {language === 'sv' ? 'Inom grupper' : 'Within groups'}
                              </th>
                              <td>{formatValue(session.oneWayAnova.withinGroupSumSquares)}</td>
                              <td>{session.oneWayAnova.withinGroupDegreesOfFreedom}</td>
                              <td>{formatValue(session.oneWayAnova.withinGroupMeanSquare)}</td>
                              <td />
                              <td />
                            </tr>
                            <tr>
                              <th scope="row">{language === 'sv' ? 'Totalt' : 'Total'}</th>
                              <td>{formatValue(session.oneWayAnova.totalSumSquares)}</td>
                              <td>{session.oneWayAnova.count - 1}</td>
                              <td />
                              <td />
                              <td />
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">{language === 'sv' ? 'Grupp' : 'Group'}</th>
                              <th scope="col">n</th>
                              <th scope="col">{language === 'sv' ? 'Medel' : 'Mean'}</th>
                              <th scope="col">s</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.oneWayAnova.groups.map((group) => (
                              <tr key={group.group}>
                                <th scope="row">{group.group}</th>
                                <td>{group.count}</td>
                                <td>{formatValue(group.mean)}</td>
                                <td>{formatValue(group.standardDeviation)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <h4>
                        {language === 'sv'
                          ? 'Tukey-Kramer parjämförelser'
                          : 'Tukey-Kramer pairwise comparisons'}
                      </h4>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">{language === 'sv' ? 'Jämförelse' : 'Comparison'}</th>
                              <th scope="col">
                                {language === 'sv' ? 'Mean difference' : 'Mean difference'}
                              </th>
                              <th scope="col">q</th>
                              <th scope="col">{language === 'sv' ? 'Justerat p' : 'Adjusted p'}</th>
                              <th scope="col">{language === 'sv' ? 'KI' : 'CI'}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.oneWayAnova.pairwise.map((pair) => (
                              <tr key={`${pair.group1}-${pair.group2}`}>
                                <th scope="row">
                                  {pair.group1} − {pair.group2}
                                </th>
                                <td>{formatValue(pair.meanDifference)}</td>
                                <td>{formatValue(pair.qStatistic)}</td>
                                <td>{formatPValue(pair.adjustedPValue, language)}</td>
                                <td>
                                  {formatValue(pair.confidenceInterval[0])} to{' '}
                                  {formatValue(pair.confidenceInterval[1])}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Tukey-Kramer använder numerisk integrering av studentized-range-fördelningen. Normalitet, oberoende och lika varians har inte testats; kontrollera särskilt små grupper och extrema residualer.'
                          : 'Tukey-Kramer uses numerical integration of the studentized-range distribution. Normality, independence, and equal variance were not tested; inspect small groups and extreme residuals.'}
                      </p>
                    </section>
                  )}
                  {session.twoLevelFactorial && (
                    <section
                      className="t-test-result"
                      aria-label={language === 'sv' ? 'DOE-resultat' : 'DOE result'}
                    >
                      <h4>
                        {language === 'sv' ? '2-nivåers faktorförsök' : 'Two-level factorial DOE'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Körningar' : 'Runs'}</span>
                          <strong>{session.twoLevelFactorial.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Faktorer' : 'Factors'}</span>
                          <strong>{session.twoLevelFactorial.factorCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>R²</span>
                          <strong>{formatValue(session.twoLevelFactorial.rSquared)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Fel-df' : 'Error df'}</span>
                          <strong>{session.twoLevelFactorial.errorDegreesOfFreedom}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>α</span>
                          <strong>{formatValue(session.twoLevelFactorial.alpha)}</strong>
                        </div>
                      </div>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">Term</th>
                              <th scope="col">
                                {language === 'sv' ? 'Koefficient' : 'Coefficient'}
                              </th>
                              <th scope="col">{language === 'sv' ? 'Effekt' : 'Effect'}</th>
                              <th scope="col">SS</th>
                              <th scope="col">F</th>
                              <th scope="col">p</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.twoLevelFactorial.effects.map((effect) => (
                              <tr key={effect.term}>
                                <th scope="row">{effect.term}</th>
                                <td>{formatValue(effect.coefficient)}</td>
                                <td>{formatValue(effect.effect)}</td>
                                <td>{formatValue(effect.sumSquares)}</td>
                                <td>{formatValue(effect.fStatistic)}</td>
                                <td>{formatPValue(effect.pValue, language)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="session-caption">
                        {language === 'sv'
                          ? `Fullfaktoriell ortogonal modell; fel-MS ${formatValue(session.twoLevelFactorial.errorMeanSquare)}. Resultaten är inte oberoende referensverifierade.`
                          : `Orthogonal full-factorial model; error MS ${formatValue(session.twoLevelFactorial.errorMeanSquare)}. Results are not independently reference-verified.`}
                      </p>
                    </section>
                  )}
                  {session.fractionalDoeAnalysis && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Fraktionella DOE-resultat' : 'Fractional DOE results'
                      }
                    >
                      <h4>
                        {language === 'sv'
                          ? 'Fraktionell DOE-effektscreening'
                          : 'Fractional DOE effect screening'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Körningar' : 'Runs'}</span>
                          <strong>{session.fractionalDoeAnalysis.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Faktorer' : 'Factors'}</span>
                          <strong>{session.fractionalDoeAnalysis.factorCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Fraktion' : 'Fraction'}</span>
                          <strong>
                            1/{2 ** (session.fractionalDoeAnalysis.fractionLevel - 1)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Upplösning' : 'Resolution'}</span>
                          <strong>
                            {
                              ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][
                                session.fractionalDoeAnalysis.resolution
                              ]
                            }
                          </strong>
                        </div>
                      </div>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">{language === 'sv' ? 'Faktor' : 'Factor'}</th>
                              <th scope="col">
                                {language === 'sv' ? 'Aliaskontrast' : 'Aliased contrast'}
                              </th>
                              <th scope="col">
                                {language === 'sv' ? 'Koefficient' : 'Coefficient'}
                              </th>
                              <th scope="col">{language === 'sv' ? 'Effekt' : 'Effect'}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.fractionalDoeAnalysis.mainEffects.map((effect) => (
                              <tr key={effect.factor}>
                                <th scope="row">{effect.factor}</th>
                                <td>{effect.aliasEquation}</td>
                                <td>{formatValue(effect.coefficient)}</td>
                                <td>{formatValue(effect.effect)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="session-caption">
                        {language === 'sv'
                          ? `Huvudeffekter sammanblandade enligt aliasstrukturen: ${session.fractionalDoeAnalysis.definingRelation.join('; ')}. Kontrasterna är deskriptiva; inga p-värden beräknas och metoden är inte oberoende referensverifierad.`
                          : `Main effects are confounded according to the alias structure: ${session.fractionalDoeAnalysis.definingRelation.join('; ')}. Contrasts are descriptive; no p-values are computed and the method is not independently reference-verified.`}
                      </p>
                    </section>
                  )}
                  {session.twoWayAnova && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Tvåvägs-ANOVA-resultat' : 'Two-way ANOVA result'
                      }
                    >
                      <h4>{language === 'sv' ? 'Tvåvägs-ANOVA' : 'Two-way ANOVA'}</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Observationer' : 'Observations'}</span>
                          <strong>{session.twoWayAnova.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{session.twoWayAnova.factor1Name}</span>
                          <strong>{session.twoWayAnova.factor1Levels.length}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{session.twoWayAnova.factor2Name}</span>
                          <strong>{session.twoWayAnova.factor2Levels.length}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Replikat/cell' : 'Replicates/cell'}</span>
                          <strong>{session.twoWayAnova.replicateCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Fel-MS' : 'Error MS'}</span>
                          <strong>{formatValue(session.twoWayAnova.errorMeanSquare)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>α</span>
                          <strong>{formatValue(session.twoWayAnova.alpha)}</strong>
                        </div>
                      </div>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">
                                {language === 'sv' ? 'Variationskälla' : 'Source'}
                              </th>
                              <th scope="col">SS</th>
                              <th scope="col">df</th>
                              <th scope="col">MS</th>
                              <th scope="col">F</th>
                              <th scope="col">p</th>
                              <th scope="col">
                                {language === 'sv' ? 'η² partiell' : 'Partial η²'}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.twoWayAnova.table.map((row) => {
                              const source = {
                                factor1: session.twoWayAnova!.factor1Name,
                                factor2: session.twoWayAnova!.factor2Name,
                                interaction: `${session.twoWayAnova!.factor1Name} × ${session.twoWayAnova!.factor2Name}`,
                                error: language === 'sv' ? 'Fel' : 'Error',
                                total: language === 'sv' ? 'Totalt' : 'Total',
                              }[row.source]
                              return (
                                <tr key={row.source}>
                                  <th scope="row">{source}</th>
                                  <td>{formatValue(row.sumSquares)}</td>
                                  <td>{row.degreesOfFreedom}</td>
                                  <td>
                                    {row.meanSquare === null ? '' : formatValue(row.meanSquare)}
                                  </td>
                                  <td>
                                    {row.fStatistic === null ? '' : formatValue(row.fStatistic)}
                                  </td>
                                  <td>
                                    {row.pValue === null ? '' : formatPValue(row.pValue, language)}
                                  </td>
                                  <td>
                                    {row.partialEtaSquared === null
                                      ? ''
                                      : formatValue(row.partialEtaSquared)}
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">{session.twoWayAnova.factor1Name}</th>
                              <th scope="col">{session.twoWayAnova.factor2Name}</th>
                              <th scope="col">n</th>
                              <th scope="col">{language === 'sv' ? 'Medel' : 'Mean'}</th>
                              <th scope="col">s</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.twoWayAnova.cellMeans.map((cell) => (
                              <tr key={`${cell.factor1}-${cell.factor2}`}>
                                <th scope="row">{cell.factor1}</th>
                                <td>{cell.factor2}</td>
                                <td>{cell.count}</td>
                                <td>{formatValue(cell.mean)}</td>
                                <td>{formatValue(cell.standardDeviation)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Balanserad modell med interaktion. Normalitet, oberoende och homogen varians har inte testats; obalanserade data stöds inte.'
                          : 'Balanced model with interaction. Normality, independence, and equal variance were not tested; unbalanced data are not supported.'}
                      </p>
                    </section>
                  )}
                  {session.generalLinearModel && (
                    <section className="t-test-result" aria-label="General linear model result">
                      <h4>General linear model</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>n</span>
                          <strong>{session.generalLinearModel.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Borttagna' : 'Excluded'}</span>
                          <strong>{session.generalLinearModel.droppedCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>R²</span>
                          <strong>{formatValue(session.generalLinearModel.rSquared)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Adjusted R²</span>
                          <strong>
                            {formatValue(session.generalLinearModel.adjustedRSquared)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Residual-MS' : 'Residual MS'}</span>
                          <strong>
                            {formatValue(session.generalLinearModel.residualMeanSquare)}
                          </strong>
                        </div>
                      </div>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th>Term</th>
                              <th>SS</th>
                              <th>df</th>
                              <th>MS</th>
                              <th>F</th>
                              <th>p</th>
                              <th>Partial η²</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.generalLinearModel.table.map((row) => (
                              <tr key={row.source}>
                                <th scope="row">{row.source}</th>
                                <td>{formatValue(row.sumSquares)}</td>
                                <td>{row.degreesOfFreedom}</td>
                                <td>
                                  {row.meanSquare === null ? '' : formatValue(row.meanSquare)}
                                </td>
                                <td>
                                  {row.fStatistic === null ? '' : formatValue(row.fStatistic)}
                                </td>
                                <td>
                                  {row.pValue === null ? '' : formatPValue(row.pValue, language)}
                                </td>
                                <td>
                                  {row.partialEtaSquared === null
                                    ? ''
                                    : formatValue(row.partialEtaSquared)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}
                  {session.linearRegression && (
                    <section
                      className="t-test-result"
                      aria-label={language === 'sv' ? 'Regressionsresultat' : 'Regression result'}
                    >
                      <h4>
                        {language === 'sv'
                          ? 'Multipel linjär regression'
                          : 'Multiple linear regression'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>n</span>
                          <strong>{session.linearRegression.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Borttagna rader' : 'Rows excluded'}</span>
                          <strong>{session.linearRegression.droppedCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>R²</span>
                          <strong>{formatValue(session.linearRegression.rSquared)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Justerat R²' : 'Adjusted R²'}</span>
                          <strong>{formatValue(session.linearRegression.adjustedRSquared)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            F ({session.linearRegression.predictorNames.length},
                            {session.linearRegression.degreesOfFreedom})
                          </span>
                          <strong>{formatValue(session.linearRegression.fStatistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Modell-p' : 'Model p'}</span>
                          <strong>
                            {formatPValue(session.linearRegression.modelPValue, language)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Durbin–Watson' : 'Durbin–Watson'}</span>
                          <strong>{formatValue(session.linearRegression.durbinWatson)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>α</span>
                          <strong>{formatValue(session.linearRegression.alpha)}</strong>
                        </div>
                      </div>
                      <h4>{language === 'sv' ? 'Koefficienter' : 'Coefficients'}</h4>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">{language === 'sv' ? 'Term' : 'Term'}</th>
                              <th scope="col">{language === 'sv' ? 'Skattning' : 'Estimate'}</th>
                              <th scope="col">SE</th>
                              <th scope="col">t</th>
                              <th scope="col">p</th>
                              <th scope="col">{language === 'sv' ? 'KI' : 'CI'}</th>
                              <th scope="col">VIF</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.linearRegression.coefficients.map((coefficient) => (
                              <tr key={coefficient.term}>
                                <th scope="row">{coefficient.term}</th>
                                <td>{formatValue(coefficient.estimate)}</td>
                                <td>{formatValue(coefficient.standardError)}</td>
                                <td>{formatValue(coefficient.tStatistic)}</td>
                                <td>{formatPValue(coefficient.pValue, language)}</td>
                                <td>
                                  {formatValue(coefficient.confidenceInterval[0])} to{' '}
                                  {formatValue(coefficient.confidenceInterval[1])}
                                </td>
                                <td>
                                  {coefficient.vif === null ? '' : formatValue(coefficient.vif)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <h4>{language === 'sv' ? 'Variansanalys' : 'Analysis of variance'}</h4>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">{language === 'sv' ? 'Källa' : 'Source'}</th>
                              <th scope="col">SS</th>
                              <th scope="col">df</th>
                              <th scope="col">MS</th>
                              <th scope="col">F</th>
                              <th scope="col">p</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.linearRegression.anova.map((row) => (
                              <tr key={row.source}>
                                <th scope="row">
                                  {row.source === 'regression'
                                    ? language === 'sv'
                                      ? 'Regression'
                                      : 'Regression'
                                    : row.source === 'error'
                                      ? language === 'sv'
                                        ? 'Fel'
                                        : 'Error'
                                      : language === 'sv'
                                        ? 'Totalt'
                                        : 'Total'}
                                </th>
                                <td>{formatValue(row.sumSquares)}</td>
                                <td>{row.degreesOfFreedom}</td>
                                <td>
                                  {row.meanSquare === null ? '' : formatValue(row.meanSquare)}
                                </td>
                                <td>
                                  {row.fStatistic === null ? '' : formatValue(row.fStatistic)}
                                </td>
                                <td>
                                  {row.pValue === null ? '' : formatPValue(row.pValue, language)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="regression-diagnostics-heading">
                        <h4>{language === 'sv' ? 'Residualdiagnostik' : 'Residual diagnostics'}</h4>
                        <button
                          className="toolbar-button"
                          type="button"
                          onClick={exportLinearRegressionDiagnostics}
                        >
                          <Download size={14} />
                          {language === 'sv' ? 'Exportera alla' : 'Export all'}
                        </button>
                      </div>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">{language === 'sv' ? 'Rad' : 'Row'}</th>
                              <th scope="col">{language === 'sv' ? 'Observerat' : 'Observed'}</th>
                              <th scope="col">{language === 'sv' ? 'Skattat' : 'Fitted'}</th>
                              <th scope="col">{language === 'sv' ? 'Residual' : 'Residual'}</th>
                              <th scope="col">{language === 'sv' ? 'Hävstång' : 'Leverage'}</th>
                              <th scope="col">Studentized residual</th>
                              <th scope="col">DFITS</th>
                              <th scope="col">Cook's D</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.linearRegression.observations
                              .slice(0, 50)
                              .map((observation) => (
                                <tr key={observation.sourceRow}>
                                  <th scope="row">{observation.sourceRow}</th>
                                  <td>{formatValue(observation.observed)}</td>
                                  <td>{formatValue(observation.fitted)}</td>
                                  <td>{formatValue(observation.residual)}</td>
                                  <td>{formatValue(observation.leverage)}</td>
                                  <td>{formatValue(observation.studentizedResidual)}</td>
                                  <td>{formatValue(observation.dfits)}</td>
                                  <td>{formatValue(observation.cooksDistance)}</td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                      {session.regressionDiagnostics && (
                        <div className="regression-diagnostics-grid">
                          <GraphPlot
                            graph={{
                              kind: 'scatter',
                              title:
                                language === 'sv'
                                  ? 'Residual mot skattat värde'
                                  : 'Residual versus fitted',
                              xTitle: language === 'sv' ? 'Skattat' : 'Fitted',
                              yTitle: 'Residual',
                              sampleCount: session.regressionDiagnostics.residualVsFitted.length,
                              cumulativeAxis: false,
                              data: [
                                {
                                  type: 'scatter',
                                  mode: 'markers',
                                  name: 'Residual',
                                  x: session.regressionDiagnostics.residualVsFitted.map(
                                    (point) => point.x,
                                  ),
                                  y: session.regressionDiagnostics.residualVsFitted.map(
                                    (point) => point.y,
                                  ),
                                },
                              ],
                            }}
                            language={language}
                            theme={theme}
                          />
                          <GraphPlot
                            graph={{
                              kind: 'scatter',
                              title:
                                language === 'sv'
                                  ? 'Normal sannolikhetsplot'
                                  : 'Normal probability plot',
                              xTitle: 'Theoretical quantile',
                              yTitle: 'Standardized residual',
                              sampleCount: session.regressionDiagnostics.normalProbability.length,
                              cumulativeAxis: false,
                              data: [
                                {
                                  type: 'scatter',
                                  mode: 'markers',
                                  name: 'Residual',
                                  x: session.regressionDiagnostics.normalProbability.map(
                                    (point) => point.x,
                                  ),
                                  y: session.regressionDiagnostics.normalProbability.map(
                                    (point) => point.y,
                                  ),
                                },
                              ],
                            }}
                            language={language}
                            theme={theme}
                          />
                          <GraphPlot
                            graph={{
                              kind: 'histogram',
                              title: language === 'sv' ? 'Residualhistogram' : 'Residual histogram',
                              xTitle: 'Residual',
                              yTitle: 'Frequency',
                              sampleCount: session.regressionDiagnostics.residualHistogram.reduce(
                                (sum, bin) => sum + bin.count,
                                0,
                              ),
                              cumulativeAxis: false,
                              data: [
                                {
                                  type: 'bar',
                                  name: 'Count',
                                  x: session.regressionDiagnostics.residualHistogram.map(
                                    (bin) => (bin.binStart + bin.binEnd) / 2,
                                  ),
                                  y: session.regressionDiagnostics.residualHistogram.map(
                                    (bin) => bin.count,
                                  ),
                                },
                              ],
                            }}
                            language={language}
                            theme={theme}
                          />
                          <GraphPlot
                            graph={{
                              kind: 'scatter',
                              title:
                                language === 'sv'
                                  ? 'Residual mot observationsordning'
                                  : 'Residual versus order',
                              xTitle: 'Observation',
                              yTitle: 'Residual',
                              sampleCount: session.regressionDiagnostics.residualVsOrder.length,
                              cumulativeAxis: false,
                              data: [
                                {
                                  type: 'scatter',
                                  mode: 'lines+markers',
                                  name: 'Residual',
                                  x: session.regressionDiagnostics.residualVsOrder.map(
                                    (point) => point.x,
                                  ),
                                  y: session.regressionDiagnostics.residualVsOrder.map(
                                    (point) => point.y,
                                  ),
                                },
                              ],
                            }}
                            language={language}
                            theme={theme}
                          />
                        </div>
                      )}
                      {session.regressionCandidates && (
                        <section className="t-test-result" aria-label="Best subset regression">
                          <h4>{language === 'sv' ? 'Bästa delmängder' : 'Best subsets'}</h4>
                          <div className="contingency-scroll">
                            <table className="contingency-table">
                              <thead>
                                <tr>
                                  <th>{language === 'sv' ? 'Prediktorer' : 'Predictors'}</th>
                                  <th>R²</th>
                                  <th>Adjusted R²</th>
                                </tr>
                              </thead>
                              <tbody>
                                {session.regressionCandidates.slice(0, 12).map((candidate) => (
                                  <tr key={candidate.predictorNames.join('|')}>
                                    <td>{candidate.predictorNames.join(', ')}</td>
                                    <td>{formatValue(candidate.rSquared)}</td>
                                    <td>{formatValue(candidate.adjustedRSquared)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </section>
                      )}
                      <p className="session-caption">
                        {language === 'sv'
                          ? `QR-regression med intercept; visar högst 50 av ${session.linearRegression.count} residualrader. Inkompletta rader har uteslutits. Normalitet, oberoende och konstant varians har inte testats.`
                          : `QR regression with intercept; showing up to 50 of ${session.linearRegression.count} residual rows. Incomplete rows were excluded. Normality, independence, and constant variance were not tested.`}
                      </p>
                    </section>
                  )}
                  {session.nonparametric && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv'
                          ? 'Icke-parametriskt testresultat'
                          : 'Nonparametric test result'
                      }
                    >
                      <h4>
                        {session.nonparametric.kind === 'mannWhitney'
                          ? 'Mann–Whitney'
                          : session.nonparametric.kind === 'kruskalWallis'
                            ? 'Kruskal–Wallis'
                            : session.nonparametric.kind === 'sign'
                              ? language === 'sv'
                                ? 'Teckentest'
                                : 'Sign test'
                              : session.nonparametric.kind === 'runs'
                                ? language === 'sv'
                                  ? 'Runs-test'
                                  : 'Runs test'
                                : session.nonparametric.kind === 'wilcoxon'
                                  ? 'Wilcoxon signed-rank'
                                  : session.nonparametric.kind === 'moodMedian'
                                    ? 'Mood-median'
                                    : 'Friedman'}
                      </h4>
                      {session.nonparametric.kind === 'mannWhitney' && (
                        <div className="stat-grid t-test-grid">
                          <div className="stat-cell">
                            <span>U</span>
                            <strong>{formatValue(session.nonparametric.result.uStatistic)}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>Z</span>
                            <strong>{formatValue(session.nonparametric.result.zStatistic)}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>p-value</span>
                            <strong>
                              {formatPValue(session.nonparametric.result.pValue, language)}
                            </strong>
                          </div>
                          <div className="stat-cell">
                            <span>n₁ / n₂</span>
                            <strong>
                              {session.nonparametric.result.count1} /{' '}
                              {session.nonparametric.result.count2}
                            </strong>
                          </div>
                          <div className="stat-cell">
                            <span>Rank-biserial r</span>
                            <strong>
                              {formatValue(session.nonparametric.result.rankBiserialCorrelation)}
                            </strong>
                          </div>
                        </div>
                      )}
                      {session.nonparametric.kind === 'kruskalWallis' && (
                        <>
                          <div className="stat-grid t-test-grid">
                            <div className="stat-cell">
                              <span>H</span>
                              <strong>{formatValue(session.nonparametric.result.statistic)}</strong>
                            </div>
                            <div className="stat-cell">
                              <span>df</span>
                              <strong>{session.nonparametric.result.degreesOfFreedom}</strong>
                            </div>
                            <div className="stat-cell">
                              <span>p-value</span>
                              <strong>
                                {formatPValue(session.nonparametric.result.pValue, language)}
                              </strong>
                            </div>
                            <div className="stat-cell">
                              <span>
                                {language === 'sv' ? 'Tie-korrigering' : 'Tie correction'}
                              </span>
                              <strong>
                                {formatValue(session.nonparametric.result.tieCorrection)}
                              </strong>
                            </div>
                          </div>
                          <div className="contingency-scroll">
                            <table className="contingency-table">
                              <thead>
                                <tr>
                                  <th>{language === 'sv' ? 'Grupp' : 'Group'}</th>
                                  <th>n</th>
                                  <th>{language === 'sv' ? 'Median' : 'Median'}</th>
                                  <th>{language === 'sv' ? 'Medelrang' : 'Mean rank'}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {session.nonparametric.result.groups.map((group) => (
                                  <tr key={group.group}>
                                    <th scope="row">{group.group}</th>
                                    <td>{group.count}</td>
                                    <td>{formatValue(group.median)}</td>
                                    <td>{formatValue(group.meanRank)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </>
                      )}
                      {session.nonparametric.kind === 'sign' && (
                        <div className="stat-grid t-test-grid">
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Median under H₀' : 'Median under H₀'}</span>
                            <strong>
                              {formatValue(session.nonparametric.result.hypothesizedMedian)}
                            </strong>
                          </div>
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Positiva' : 'Positive'}</span>
                            <strong>{session.nonparametric.result.positive}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Negativa' : 'Negative'}</span>
                            <strong>{session.nonparametric.result.negative}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Ties exkluderade' : 'Ties excluded'}</span>
                            <strong>{session.nonparametric.result.ties}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>p-value</span>
                            <strong>
                              {formatPValue(session.nonparametric.result.pValue, language)}
                            </strong>
                          </div>
                        </div>
                      )}
                      {session.nonparametric.kind === 'runs' && (
                        <div className="stat-grid t-test-grid">
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Median' : 'Median'}</span>
                            <strong>{formatValue(session.nonparametric.result.median)}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Observerade runs' : 'Observed runs'}</span>
                            <strong>{session.nonparametric.result.runs}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Förväntade runs' : 'Expected runs'}</span>
                            <strong>
                              {formatValue(session.nonparametric.result.expectedRuns)}
                            </strong>
                          </div>
                          <div className="stat-cell">
                            <span>Z</span>
                            <strong>{formatValue(session.nonparametric.result.zStatistic)}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>p-value</span>
                            <strong>
                              {formatPValue(session.nonparametric.result.pValue, language)}
                            </strong>
                          </div>
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Ties exkluderade' : 'Ties excluded'}</span>
                            <strong>{session.nonparametric.result.ties}</strong>
                          </div>
                        </div>
                      )}
                      {session.nonparametric.kind === 'wilcoxon' && (
                        <div className="stat-grid t-test-grid">
                          <div className="stat-cell">
                            <span>W</span>
                            <strong>{formatValue(session.nonparametric.result.statistic)}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>Z</span>
                            <strong>{formatValue(session.nonparametric.result.zStatistic)}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>p-value</span>
                            <strong>
                              {formatPValue(session.nonparametric.result.pValue, language)}
                            </strong>
                          </div>
                          <div className="stat-cell">
                            <span>Hodges–Lehmann</span>
                            <strong>
                              {formatValue(session.nonparametric.result.hodgesLehmannEstimate)}
                            </strong>
                          </div>
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Nollskillnader' : 'Zero differences'}</span>
                            <strong>{session.nonparametric.result.zeroDifferences}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>n</span>
                            <strong>{session.nonparametric.result.count}</strong>
                          </div>
                        </div>
                      )}
                      {session.nonparametric.kind === 'moodMedian' && (
                        <>
                          <div className="stat-grid t-test-grid">
                            <div className="stat-cell">
                              <span>{language === 'sv' ? 'Poolad median' : 'Pooled median'}</span>
                              <strong>{formatValue(session.nonparametric.result.median)}</strong>
                            </div>
                            <div className="stat-cell">
                              <span>χ²</span>
                              <strong>{formatValue(session.nonparametric.result.statistic)}</strong>
                            </div>
                            <div className="stat-cell">
                              <span>df</span>
                              <strong>{session.nonparametric.result.degreesOfFreedom}</strong>
                            </div>
                            <div className="stat-cell">
                              <span>p-value</span>
                              <strong>
                                {formatPValue(session.nonparametric.result.pValue, language)}
                              </strong>
                            </div>
                            <div className="stat-cell">
                              <span>
                                {language === 'sv' ? 'Ties exkluderade' : 'Ties excluded'}
                              </span>
                              <strong>{session.nonparametric.result.tiesExcluded}</strong>
                            </div>
                          </div>
                          <div className="contingency-scroll">
                            <table className="contingency-table">
                              <thead>
                                <tr>
                                  <th>{language === 'sv' ? 'Grupp' : 'Group'}</th>
                                  <th>{language === 'sv' ? 'Under median' : 'Below median'}</th>
                                  <th>{language === 'sv' ? 'Över median' : 'Above median'}</th>
                                  <th>{language === 'sv' ? 'Ties' : 'Ties'}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {session.nonparametric.result.groups.map((group) => (
                                  <tr key={group.group}>
                                    <th scope="row">{group.group}</th>
                                    <td>{group.below}</td>
                                    <td>{group.above}</td>
                                    <td>{group.ties}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </>
                      )}
                      {session.nonparametric.kind === 'friedman' && (
                        <>
                          <div className="stat-grid t-test-grid">
                            <div className="stat-cell">
                              <span>Q</span>
                              <strong>{formatValue(session.nonparametric.result.statistic)}</strong>
                            </div>
                            <div className="stat-cell">
                              <span>df</span>
                              <strong>{session.nonparametric.result.degreesOfFreedom}</strong>
                            </div>
                            <div className="stat-cell">
                              <span>p-value</span>
                              <strong>
                                {formatPValue(session.nonparametric.result.pValue, language)}
                              </strong>
                            </div>
                            <div className="stat-cell">
                              <span>
                                {language === 'sv' ? 'Kompletta block' : 'Complete blocks'}
                              </span>
                              <strong>{session.nonparametric.result.blocks}</strong>
                            </div>
                            <div className="stat-cell">
                              <span>
                                {language === 'sv' ? 'Tie-korrigering' : 'Tie correction'}
                              </span>
                              <strong>
                                {formatValue(session.nonparametric.result.tieCorrection)}
                              </strong>
                            </div>
                          </div>
                          <div className="contingency-scroll">
                            <table className="contingency-table">
                              <thead>
                                <tr>
                                  <th>{language === 'sv' ? 'Behandling' : 'Treatment'}</th>
                                  <th>{language === 'sv' ? 'Medelrang' : 'Mean rank'}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {session.nonparametric.result.treatments.map((treatment) => (
                                  <tr key={treatment.treatment}>
                                    <th scope="row">{treatment.treatment}</th>
                                    <td>{formatValue(treatment.meanRank)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </>
                      )}
                      <p className="session-caption">
                        {session.nonparametric.kind === 'sign'
                          ? language === 'sv'
                            ? `Exakt binomialtest; ties uteslutna. Beslut jämförs med α = ${formatValue(session.nonparametric.result.alpha)}.`
                            : `Exact binomial test; ties excluded. Decision uses α = ${formatValue(session.nonparametric.result.alpha)}.`
                          : session.nonparametric.kind === 'wilcoxon'
                            ? language === 'sv'
                              ? `Wilcoxon signed-rank använder normalapproximation med tie- och nollskillnadshantering; Walsh-medelvärden ger Hodges–Lehmann-skattningen. α = ${formatValue(session.nonparametric.result.alpha)}.`
                              : `Wilcoxon signed-rank uses a normal approximation with tie and zero handling; Walsh averages provide the Hodges–Lehmann estimate. α = ${formatValue(session.nonparametric.result.alpha)}.`
                            : session.nonparametric.kind === 'moodMedian'
                              ? language === 'sv'
                                ? `Mood-median använder chi-tvåapproximation för antal under/över poolad median; median-ties utesluts. α = ${formatValue(session.nonparametric.result.alpha)}.`
                                : `Mood median uses a chi-square approximation for counts below/above the pooled median; median ties are excluded. α = ${formatValue(session.nonparametric.result.alpha)}.`
                              : session.nonparametric.kind === 'friedman'
                                ? language === 'sv'
                                  ? `Friedman rangordnar behandlingar inom block och använder tie-korrigerad chi-tvåapproximation. Post-hoc-jämförelser ingår inte. α = ${formatValue(session.nonparametric.result.alpha)}.`
                                  : `Friedman ranks treatments within blocks and uses a tie-corrected chi-square approximation. Post-hoc comparisons are not included. α = ${formatValue(session.nonparametric.result.alpha)}.`
                                : session.nonparametric.kind === 'mannWhitney'
                                  ? language === 'sv'
                                    ? `Normalapproximation med tie- och kontinuitetskorrigering. α = ${formatValue(session.nonparametric.result.alpha)}; formskillnad testas inte separat.`
                                    : `Normal approximation with tie and continuity corrections. α = ${formatValue(session.nonparametric.result.alpha)}; distribution shape is not tested separately.`
                                  : session.nonparametric.kind === 'kruskalWallis'
                                    ? language === 'sv'
                                      ? `Chi-tvåapproximation med tie-korrigering; signifikant H anger att minst en grupp skiljer sig. Post-hoc-jämförelser ingår inte. α = ${formatValue(session.nonparametric.result.alpha)}.`
                                      : `Tie-corrected chi-square approximation; significant H indicates at least one group differs. Post-hoc comparisons are not included. α = ${formatValue(session.nonparametric.result.alpha)}.`
                                    : language === 'sv'
                                      ? `Runs-test med normalapproximation runt stickprovsmedianen; ties uteslutna och oberoende antas. α = ${formatValue(session.nonparametric.result.alpha)}.`
                                      : `Runs test uses a normal approximation around the sample median; ties excluded and independence assumed. α = ${formatValue(session.nonparametric.result.alpha)}.`}
                      </p>
                    </section>
                  )}
                  {session.resampling && (
                    <section
                      className="t-test-result"
                      aria-label={language === 'sv' ? 'Resamplingresultat' : 'Resampling result'}
                    >
                      <h4>
                        {session.resampling.kind === 'bootstrap'
                          ? language === 'sv'
                            ? `Bootstrap · ${
                                session.resampling.result.statistic === 'mean'
                                  ? 'medelvärde'
                                  : session.resampling.result.statistic === 'median'
                                    ? 'median'
                                    : session.resampling.result.statistic === 'standardDeviation'
                                      ? 'standardavvikelse'
                                      : 'varians'
                              }`
                            : `Bootstrap · ${
                                session.resampling.result.statistic === 'standardDeviation'
                                  ? 'standard deviation'
                                  : session.resampling.result.statistic
                              }`
                          : language === 'sv'
                            ? `Permutationstest · ${session.resampling.result.statistic === 'mean' ? 'medelskillnad' : 'medianskillnad'}`
                            : `Permutation test · ${session.resampling.result.statistic} difference`}
                      </h4>
                      {session.resampling.kind === 'bootstrap' ? (
                        <div className="stat-grid t-test-grid">
                          <div className="stat-cell">
                            <span>
                              {language === 'sv' ? 'Kompletta värden' : 'Complete values'}
                            </span>
                            <strong>{session.resampling.result.count}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Skattning' : 'Estimate'}</span>
                            <strong>{formatValue(session.resampling.result.estimate)}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Percentil-KI' : 'Percentile CI'}</span>
                            <strong>
                              {formatValue(session.resampling.result.confidenceInterval[0])} to{' '}
                              {formatValue(session.resampling.result.confidenceInterval[1])}
                            </strong>
                          </div>
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Resamplings' : 'Resamples'}</span>
                            <strong>{session.resampling.result.resamples}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>Seed</span>
                            <strong>{session.resampling.result.seed}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>α</span>
                            <strong>{formatValue(session.resampling.result.alpha)}</strong>
                          </div>
                        </div>
                      ) : (
                        <div className="stat-grid t-test-grid">
                          <div className="stat-cell">
                            <span>
                              Δ{' '}
                              {session.resampling.result.statistic === 'mean'
                                ? language === 'sv'
                                  ? 'medel'
                                  : 'mean'
                                : language === 'sv'
                                  ? 'median'
                                  : 'median'}
                            </span>
                            <strong>
                              {formatValue(session.resampling.result.observedDifference)}
                            </strong>
                          </div>
                          <div className="stat-cell">
                            <span>p-value</span>
                            <strong>
                              {formatPValue(session.resampling.result.pValue, language)}
                            </strong>
                          </div>
                          <div className="stat-cell">
                            <span>n₁ / n₂</span>
                            <strong>
                              {session.resampling.result.count1} /{' '}
                              {session.resampling.result.count2}
                            </strong>
                          </div>
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Permutationer' : 'Permutations'}</span>
                            <strong>{session.resampling.result.permutations}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>Seed</span>
                            <strong>{session.resampling.result.seed}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>α</span>
                            <strong>{formatValue(session.resampling.result.alpha)}</strong>
                          </div>
                        </div>
                      )}
                      <p className="session-caption">
                        {session.resampling.kind === 'bootstrap'
                          ? language === 'sv'
                            ? 'Percentilintervall från empirisk bootstrapfördelning med återläggning. Monte Carlo-osäkerhet beror på antal resamplings och seed.'
                            : 'Percentile interval from the empirical bootstrap distribution with replacement. Monte Carlo uncertainty depends on resample count and seed.'
                          : language === 'sv'
                            ? 'Tvåsidigt Monte Carlo-permutationstest under utbytbarhet mellan grupper; p-valuet använder plus-ett-korrigering.'
                            : 'Two-sided Monte Carlo permutation test under exchangeability between groups; p-value uses the plus-one correction.'}
                      </p>
                    </section>
                  )}
                  {session.normalKS && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv'
                          ? 'Kolmogorov-Smirnov-resultat'
                          : 'Kolmogorov-Smirnov result'
                      }
                    >
                      <h4>
                        {language === 'sv'
                          ? 'Kolmogorov-Smirnov mot N(μ, σ)'
                          : 'Kolmogorov-Smirnov vs N(μ, σ)'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>Complete values</span>
                          <strong>{session.normalKS.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>D</span>
                          <strong>{formatValue(session.normalKS.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>D+</span>
                          <strong>{formatValue(session.normalKS.dPlus)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>D−</span>
                          <strong>{formatValue(session.normalKS.dMinus)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.normalKS.pValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Specified μ / σ</span>
                          <strong>
                            {formatValue(session.normalKS.hypothesizedMean)} /{' '}
                            {formatValue(session.normalKS.hypothesizedStandardDeviation)}
                          </strong>
                        </div>
                      </div>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `${session.normalKS.pValue < 0.05 ? 'Förkasta' : 'Förkasta inte'} H₀ att data följer den specificerade normalfördelningen (α = 0,05).`
                          : `${session.normalKS.pValue < 0.05 ? 'Reject' : 'Do not reject'} H₀ that data follow the specified normal distribution (α = 0.05).`}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'P-värdet gäller fullt specificerade μ och σ. Parametrar skattade från samma urval kräver Lilliefors-korrigering och stöds inte här.'
                          : 'The p-value assumes fully specified μ and σ. Parameters estimated from this sample require a Lilliefors correction, which is not used here.'}
                      </p>
                    </section>
                  )}
                  {session.ryanJoiner && (
                    <section className="t-test-result" aria-label="Ryan-Joiner normality result">
                      <h4>Ryan-Joiner normality test</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>Count</span>
                          <strong>{session.ryanJoiner.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Correlation statistic</span>
                          <strong>{formatValue(session.ryanJoiner.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Critical value</span>
                          <strong>{formatValue(session.ryanJoiner.criticalValue)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Alpha</span>
                          <strong>{formatValue(session.ryanJoiner.alpha)}</strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {session.ryanJoiner.rejectNormality
                          ? 'Reject normality at the selected alpha level.'
                          : 'Do not reject normality at the selected alpha level.'}
                      </p>
                    </section>
                  )}
                  {session.normalAD && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Anderson-Darling-resultat' : 'Anderson-Darling result'
                      }
                    >
                      <h4>
                        {language === 'sv'
                          ? 'Anderson-Darling för normalitet'
                          : 'Anderson-Darling normality test'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Kompletta värden' : 'Complete values'}</span>
                          <strong>{session.normalAD.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>A²</span>
                          <strong>{formatValue(session.normalAD.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Justerad A²' : 'Adjusted A²'}</span>
                          <strong>{formatValue(session.normalAD.adjustedStatistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.normalAD.pValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>α</span>
                          <strong>{formatValue(session.normalAD.alpha)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            {language === 'sv' ? 'Skattat medel / s' : 'Estimated mean / s'}
                          </span>
                          <strong>
                            {formatValue(session.normalAD.mean)} /{' '}
                            {formatValue(session.normalAD.standardDeviation)}
                          </strong>
                        </div>
                      </div>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `${session.normalAD.rejectNormality ? 'Förkasta' : 'Förkasta inte'} H₀ om normalfördelning vid α = ${formatValue(session.normalAD.alpha)}.`
                          : `${session.normalAD.rejectNormality ? 'Reject' : 'Do not reject'} H₀ of normality at α = ${formatValue(session.normalAD.alpha)}.`}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'P-värdet är Stephens approximation med medelvärde och standardavvikelse skattade från urvalet. Minst 8 observationer krävs. Resultatet är inte oberoende referensverifierat.'
                          : 'The p-value uses the Stephens approximation with mean and standard deviation estimated from the sample. At least 8 observations are required. This result is not independently reference-verified.'}
                      </p>
                    </section>
                  )}
                  {session.contingencyTable && (
                    <section className="t-test-result" aria-label="Contingency table result">
                      <h4>{language === 'sv' ? 'Korstabell' : 'Contingency table'}</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>n</span>
                          <strong>{session.contingencyTable.grandTotal}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>χ²</span>
                          <strong>{formatValue(session.contingencyTable.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>df</span>
                          <strong>{session.contingencyTable.degreesOfFreedom}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.contingencyTable.pValue, language)}</strong>
                        </div>
                      </div>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th>Row</th>
                              <th>Column</th>
                              <th>Observed</th>
                              <th>Expected</th>
                              <th>Row %</th>
                              <th>Column %</th>
                              <th>Std residual</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.contingencyTable.cells.map((cell) => (
                              <tr key={`${cell.row}-${cell.column}`}>
                                <td>{cell.row}</td>
                                <td>{cell.column}</td>
                                <td>{formatValue(cell.observed)}</td>
                                <td>{formatValue(cell.expected)}</td>
                                <td>{formatValue(cell.rowPercent)}</td>
                                <td>{formatValue(cell.columnPercent)}</td>
                                <td>{formatValue(cell.standardizedResidual)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}
                  {session.chiSquare && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv'
                          ? 'Korstabell och chi-två'
                          : 'Contingency table and chi-square'
                      }
                    >
                      <h4>
                        {language === 'sv'
                          ? 'Chi-två-test för samband'
                          : 'Chi-square test of independence'}
                      </h4>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">{session.columnName.split(' · ')[0]}</th>
                              {session.chiSquare.columnLabels.map((label) => (
                                <th scope="col" key={label}>
                                  {label}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {session.chiSquare.rowLabels.map((label, rowIndex) => (
                              <tr key={label}>
                                <th scope="row">{label}</th>
                                {session.chiSquare.columnLabels.map((columnLabel, columnIndex) => {
                                  const expected =
                                    session.chiSquare!.expected[rowIndex][columnIndex]
                                  return (
                                    <td key={columnLabel}>
                                      <strong>
                                        {session.chiSquare!.observed[rowIndex][columnIndex]}
                                      </strong>
                                      <small className={expected < 5 ? 'expected-small' : ''}>
                                        {language === 'sv' ? 'förv.' : 'exp.'}{' '}
                                        {formatValue(expected)}
                                      </small>
                                    </td>
                                  )
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>χ²</span>
                          <strong>{formatValue(session.chiSquare.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Degrees of freedom</span>
                          <strong>{session.chiSquare.degreesOfFreedom}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.chiSquare.pValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Cramérs V</span>
                          <strong>{formatValue(session.chiSquare.cramersV)}</strong>
                        </div>
                      </div>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `Vid α = ${formatValue(session.chiSquare.alpha)} ${session.chiSquare.pValue < session.chiSquare.alpha ? 'förkastas H₀ om oberoende.' : 'kan H₀ om oberoende inte förkastas.'}`
                          : `At α = ${formatValue(session.chiSquare.alpha)} ${session.chiSquare.pValue < session.chiSquare.alpha ? 'reject the independence null hypothesis.' : 'do not reject the independence null hypothesis.'}`}
                      </p>
                      <p className="session-caption">
                        {session.chiSquare.cellsBelowFive > 0
                          ? language === 'sv'
                            ? `${session.chiSquare.cellsBelowFive} celler har Expected antal under 5; chi-två-approximationen kan vara osäker.`
                            : `${session.chiSquare.cellsBelowFive} cells have expected counts below 5; the chi-square approximation may be unreliable.`
                          : language === 'sv'
                            ? 'Alla förväntade cellantal är minst 5. Oberoende mellan observationer har inte testats.'
                            : 'All expected cell counts are at least 5. Independence of observations was not tested.'}
                      </p>
                    </section>
                  )}
                  {session.chiSquareGoodnessOfFit && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Goodness-of-fit-resultat' : 'Goodness-of-fit result'
                      }
                    >
                      <h4>
                        {language === 'sv'
                          ? session.chiSquareGoodnessOfFit.probabilitySource === 'equal'
                            ? 'Chi-två goodness-of-fit · lika andelar'
                            : 'Chi-två goodness-of-fit · angivna sannolikheter'
                          : session.chiSquareGoodnessOfFit.probabilitySource === 'equal'
                            ? 'Chi-square goodness-of-fit · equal proportions'
                            : 'Chi-square goodness-of-fit · specified probabilities'}
                      </h4>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">{language === 'sv' ? 'Kategori' : 'Category'}</th>
                              <th scope="col">
                                {language === 'sv' ? 'Sannolikhet' : 'Probability'}
                              </th>
                              <th scope="col">{language === 'sv' ? 'Observerad' : 'Observed'}</th>
                              <th scope="col">{language === 'sv' ? 'Förväntad' : 'Expected'}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.chiSquareGoodnessOfFit.categories.map((category, index) => (
                              <tr key={category}>
                                <th scope="row">{category}</th>
                                <td>
                                  {formatValue(
                                    session.chiSquareGoodnessOfFit!.probabilities[index],
                                  )}
                                </td>
                                <td>{session.chiSquareGoodnessOfFit!.observed[index]}</td>
                                <td
                                  className={
                                    session.chiSquareGoodnessOfFit.expected[index] < 5
                                      ? 'expected-small'
                                      : ''
                                  }
                                >
                                  {formatValue(session.chiSquareGoodnessOfFit.expected[index])}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>χ²</span>
                          <strong>{formatValue(session.chiSquareGoodnessOfFit.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Degrees of freedom</span>
                          <strong>{session.chiSquareGoodnessOfFit.degreesOfFreedom}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>
                            {formatPValue(session.chiSquareGoodnessOfFit.pValue, language)}
                          </strong>
                        </div>
                      </div>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `${session.chiSquareGoodnessOfFit.pValue < session.chiSquareGoodnessOfFit.alpha ? 'Förkasta' : 'Förkasta inte'} H₀ om ${session.chiSquareGoodnessOfFit.probabilitySource === 'equal' ? 'lika kategorisannolikheter' : 'angivna kategorisannolikheter'} (α = ${formatValue(session.chiSquareGoodnessOfFit.alpha)}).`
                          : `${session.chiSquareGoodnessOfFit.pValue < session.chiSquareGoodnessOfFit.alpha ? 'Reject' : 'Do not reject'} H₀ of ${session.chiSquareGoodnessOfFit.probabilitySource === 'equal' ? 'equal category probabilities' : 'specified category probabilities'} (α = ${formatValue(session.chiSquareGoodnessOfFit.alpha)}).`}
                      </p>
                      <p className="session-caption">
                        {session.chiSquareGoodnessOfFit.cellsBelowFive > 0
                          ? language === 'sv'
                            ? `${session.chiSquareGoodnessOfFit.cellsBelowFive} kategorier har Expected antal under 5; chi-två-approximationen kan vara osäker.`
                            : `${session.chiSquareGoodnessOfFit.cellsBelowFive} categories have expected counts below 5; the chi-square approximation may be unreliable.`
                          : language === 'sv'
                            ? 'Alla förväntade kategorital är minst 5.'
                            : 'All expected category counts are at least 5.'}
                      </p>
                    </section>
                  )}
                  {session.poissonGoodnessOfFit && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv'
                          ? 'Poisson goodness-of-fit-resultat'
                          : 'Poisson goodness-of-fit result'
                      }
                    >
                      <h4>Poisson goodness-of-fit</h4>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">
                                {language === 'sv' ? 'Räkningsklass' : 'Count class'}
                              </th>
                              <th scope="col">{language === 'sv' ? 'Observerad' : 'Observed'}</th>
                              <th scope="col">{language === 'sv' ? 'Förväntad' : 'Expected'}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.poissonGoodnessOfFit.categories.map((category, index) => (
                              <tr key={category}>
                                <th scope="row">{category}</th>
                                <td>{session.poissonGoodnessOfFit!.observed[index]}</td>
                                <td>{formatValue(session.poissonGoodnessOfFit.expected[index])}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>
                            λ (
                            {session.poissonGoodnessOfFit.rateSource === 'estimated'
                              ? language === 'sv'
                                ? 'skattad'
                                : 'estimated'
                              : language === 'sv'
                                ? 'specificerad'
                                : 'specified'}
                            )
                          </span>
                          <strong>{formatValue(session.poissonGoodnessOfFit.rate)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>χ²</span>
                          <strong>{formatValue(session.poissonGoodnessOfFit.statistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Frihetsgrader' : 'Degrees of freedom'}</span>
                          <strong>{session.poissonGoodnessOfFit.degreesOfFreedom}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>
                            {formatPValue(session.poissonGoodnessOfFit.pValue, language)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>α</span>
                          <strong>{formatValue(session.poissonGoodnessOfFit.alpha)}</strong>
                        </div>
                      </div>
                      <p className="session-conclusion">
                        {language === 'sv'
                          ? `${session.poissonGoodnessOfFit.pValue < session.poissonGoodnessOfFit.alpha ? 'Förkasta' : 'Förkasta inte'} H₀ att räknedata följer en Poissonfördelning.`
                          : `${session.poissonGoodnessOfFit.pValue < session.poissonGoodnessOfFit.alpha ? 'Reject' : 'Do not reject'} H₀ that the counts follow a Poisson distribution.`}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? `${session.poissonGoodnessOfFit.rateSource === 'estimated' ? 'λ skattas från medelvärdet och en frihetsgrad dras av.' : 'λ anges under nollhypotesen och inga parametrar skattas.'} Klasser har slagits samman intill varandra till Expected antal ≥ 5; χ²-approximationens giltighet och referensvärden är inte externt verifierade.`
                          : `${session.poissonGoodnessOfFit.rateSource === 'estimated' ? 'λ is estimated by the mean and one degree of freedom is subtracted.' : 'λ is specified under the null hypothesis; no parameter is estimated.'} Adjacent classes are pooled to expected counts ≥ 5; the chi-square approximation and reference values are not independently verified.`}
                      </p>
                    </section>
                  )}
                  {session.fisherExact && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv'
                          ? 'Fishers exakta testresultat'
                          : "Fisher's exact test result"
                      }
                    >
                      <h4>
                        {language === 'sv' ? 'Fishers exakta 2×2-test' : "Fisher's exact 2x2 test"}
                      </h4>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">{session.columnName.split(' · ')[0]}</th>
                              {session.fisherExact.columnLabels.map((label) => (
                                <th scope="col" key={label}>
                                  {label}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {session.fisherExact.rowLabels.map((label, rowIndex) => (
                              <tr key={label}>
                                <th scope="row">{label}</th>
                                {session.fisherExact!.observed[rowIndex].map(
                                  (count, columnIndex) => (
                                    <td key={session.fisherExact!.columnLabels[columnIndex]}>
                                      {count}
                                    </td>
                                  ),
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>n</span>
                          <strong>{session.fisherExact.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Exact p-value</span>
                          <strong>{formatPValue(session.fisherExact.pValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Odds ratio</span>
                          <strong>
                            {session.fisherExact.oddsRatio === null
                              ? 'undefined'
                              : session.fisherExact.oddsRatio === Number.POSITIVE_INFINITY
                                ? '∞'
                                : formatValue(session.fisherExact.oddsRatio)}
                          </strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Tvåsidigt exakt hypergeometriskt p-value med fasta marginaler; ingen chi-två-approximation används.'
                          : 'Two-sided exact hypergeometric p-value with fixed margins; no chi-square approximation is used.'}
                      </p>
                    </section>
                  )}
                  {session.advancedDoe && (
                    <section className="t-test-result" aria-label="Advanced DOE result">
                      <h4>Advanced DOE</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>Design</span>
                          <strong>{session.advancedDoe.name}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Factors</span>
                          <strong>{session.advancedDoe.factorCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Runs</span>
                          <strong>{session.advancedDoe.runCount}</strong>
                        </div>
                      </div>
                    </section>
                  )}
                  {session.fractionalDoe && (
                    <section
                      className="t-test-result"
                      aria-label="Fractional factorial design result"
                    >
                      <h4>Fractional factorial design</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>Factors</span>
                          <strong>{session.fractionalDoe.factorCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Runs</span>
                          <strong>{session.fractionalDoe.standardRuns}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Fraction</span>
                          <strong>1/{2 ** (session.fractionalDoe.fractionLevel - 1)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Resolution</span>
                          <strong>{session.fractionalDoe.resolution}</strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        <strong>Generators:</strong> {session.fractionalDoe.generators.join('; ')}
                      </p>
                      <p className="session-caption">
                        <strong>Defining relation:</strong>{' '}
                        {session.fractionalDoe.definingRelation.join('; ')}
                      </p>
                      <p className="session-caption">
                        <strong>Main-effect aliases:</strong>{' '}
                        {session.fractionalDoe.aliases.join('; ')}
                      </p>
                      <p className="session-caption">
                        Aliased effects cannot be separated using this design alone.
                      </p>
                    </section>
                  )}
                  {session.processCapability && (
                    <section className="t-test-result" aria-label="Process capability result">
                      <h4>
                        {'model' in session.processCapability
                          ? `Process capability (${session.processCapability.model})`
                          : 'distribution' in session.processCapability
                            ? `Process capability (${session.processCapability.distribution})`
                            : 'Process capability'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>n</span>
                          <strong>
                            {'model' in session.processCapability
                              ? session.processCapability.units
                              : session.processCapability.count}
                          </strong>
                        </div>
                        {'model' in session.processCapability ? (
                          session.processCapability.model === 'binomial' ? (
                            <>
                              <div className="stat-cell">
                                <span>Defect rate</span>
                                <strong>{formatValue(session.processCapability.defectRate)}</strong>
                              </div>
                              <div className="stat-cell">
                                <span>PPM</span>
                                <strong>{formatValue(session.processCapability.ppm)}</strong>
                              </div>
                              <div className="stat-cell">
                                <span>Z-bench</span>
                                <strong>{formatValue(session.processCapability.zBench)}</strong>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="stat-cell">
                                <span>DPU</span>
                                <strong>{formatValue(session.processCapability.dpu)}</strong>
                              </div>
                              <div className="stat-cell">
                                <span>PPM</span>
                                <strong>{formatValue(session.processCapability.ppm)}</strong>
                              </div>
                              <div className="stat-cell">
                                <span>Z-bench</span>
                                <strong>{formatValue(session.processCapability.zBench)}</strong>
                              </div>
                            </>
                          )
                        ) : 'distribution' in session.processCapability ? (
                          <>
                            <div className="stat-cell">
                              <span>Mean</span>
                              <strong>{formatValue(session.processCapability.mean)}</strong>
                            </div>
                            <div className="stat-cell">
                              <span>Ppk</span>
                              <strong>{formatValue(session.processCapability.ppk)}</strong>
                            </div>
                            <div className="stat-cell">
                              <span>Observed PPM</span>
                              <strong>{formatValue(session.processCapability.observedPpm)}</strong>
                            </div>
                            <div className="stat-cell">
                              <span>Expected PPM</span>
                              <strong>{formatValue(session.processCapability.expectedPpm)}</strong>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="stat-cell">
                              <span>Mean</span>
                              <strong>{formatValue(session.processCapability.mean)}</strong>
                            </div>
                            <div className="stat-cell">
                              <span>Cp/Cpk</span>
                              <strong>
                                {formatValue(session.processCapability.cp)} /{' '}
                                {formatValue(session.processCapability.cpk)}
                              </strong>
                            </div>
                            <div className="stat-cell">
                              <span>Pp/Ppk</span>
                              <strong>
                                {formatValue(session.processCapability.pp)} /{' '}
                                {formatValue(session.processCapability.ppk)}
                              </strong>
                            </div>
                            <div className="stat-cell">
                              <span>Observed PPM</span>
                              <strong>{formatValue(session.processCapability.observedPpm)}</strong>
                            </div>
                          </>
                        )}
                      </div>
                      <p className="session-caption">
                        Attribute and non-normal capability results remain subject to documented
                        model assumptions and independent reference verification.
                      </p>
                    </section>
                  )}
                  {session.imrControlChart && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'I-MR-styrdiagramresultat' : 'I-MR control chart result'
                      }
                    >
                      <h4>{language === 'sv' ? 'I-MR-styrdiagram' : 'I-MR control chart'}</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>n</span>
                          <strong>{session.imrControlChart.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'I-centrum' : 'I center'}</span>
                          <strong>
                            {formatValue(session.imrControlChart.individuals.centerLine)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>MR̄</span>
                          <strong>{formatValue(session.imrControlChart.averageMovingRange)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Within-s' : 'Within s'}</span>
                          <strong>
                            {formatValue(session.imrControlChart.withinStandardDeviation)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>I-LCL / UCL</span>
                          <strong>
                            {formatValue(session.imrControlChart.individuals.lowerControlLimit)} /{' '}
                            {formatValue(session.imrControlChart.individuals.upperControlLimit)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>MR-UCL</span>
                          <strong>
                            {formatValue(session.imrControlChart.movingRange.upperControlLimit)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Regelsignaler' : 'Rule signals'}</span>
                          <strong>{session.imrControlChart.signals.length}</strong>
                        </div>
                      </div>
                      <ImrControlCharts
                        result={session.imrControlChart}
                        language={language}
                        theme={theme}
                      />
                      {session.imrControlChart.signals.length > 0 ? (
                        <ul
                          className="imr-signal-list"
                          aria-label={language === 'sv' ? 'Regelsignaler' : 'Rule signals'}
                        >
                          {session.imrControlChart.signals.map((signal) => (
                            <li key={`${signal.chart}-${signal.rule}-${signal.observations[0]}`}>
                              <strong>{signal.chart}</strong>{' '}
                              {imrSignalDescription(signal.rule, language)}:{' '}
                              {signal.observations.join(', ')}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="session-caption">
                          {language === 'sv'
                            ? 'Inga signaler enligt dessa regler. Det bevisar inte att processen är stabil.'
                            : 'No signals under these rules. This does not prove process stability.'}
                        </p>
                      )}
                      <p className="session-caption">
                        {session.imrControlChart.ruleSet === 'basic'
                          ? language === 'sv'
                            ? 'Individgränser: medelvärde ± 3 × MR̄/1,128. MR-gräns: 3,267 × MR̄. Endast grundreglerna 3σ och åtta på samma sida har kontrollerats.'
                            : 'Individuals limits: mean ± 3 × MR̄/1.128. MR limit: 3.267 × MR̄. Only the basic 3σ and eight-on-one-side rules were checked.'
                          : language === 'sv'
                            ? 'Individgränser: medelvärde ± 3 × MR̄/1,128. MR-gräns: 3,267 × MR̄. Nelson-regler 2–8 kontrollerades på individdiagrammet; saknade observationer bryter regel-fönster.'
                            : 'Individuals limits: mean ± 3 × MR̄/1.128. MR limit: 3.267 × MR̄. Nelson rules 2–8 were checked on the individuals chart; missing observations break rule windows.'}
                      </p>
                    </section>
                  )}
                  {session.timeSeries && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv'
                          ? 'Tidsserieanalysresultat'
                          : 'Time-series analysis result'
                      }
                    >
                      <h4>{sessionTitle(session)}</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>n</span>
                          <strong>{session.timeSeries.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Saknade' : 'Omitted'}</span>
                          <strong>{session.timeSeries.omittedCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Medel' : 'Mean'}</span>
                          <strong>{formatValue(session.timeSeries.mean)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>s</span>
                          <strong>{formatValue(session.timeSeries.standardDeviation)}</strong>
                        </div>
                        {session.timeSeries.rSquared !== null && (
                          <div className="stat-cell">
                            <span>R²</span>
                            <strong>{formatValue(session.timeSeries.rSquared)}</strong>
                          </div>
                        )}
                        {session.timeSeries.rootMeanSquareError !== null && (
                          <div className="stat-cell">
                            <span>RMSE</span>
                            <strong>{formatValue(session.timeSeries.rootMeanSquareError)}</strong>
                          </div>
                        )}
                      </div>
                      {session.timeSeries.trendCoefficients && (
                        <div className="contingency-scroll">
                          <table className="contingency-table">
                            <thead>
                              <tr>
                                <th scope="col">
                                  {language === 'sv' ? 'Trendterm' : 'Trend term'}
                                </th>
                                <th scope="col">{language === 'sv' ? 'Skattning' : 'Estimate'}</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <th scope="row">{language === 'sv' ? 'Intercept' : 'Intercept'}</th>
                                <td>
                                  {formatValue(session.timeSeries.trendCoefficients.intercept)}
                                </td>
                              </tr>
                              <tr>
                                <th scope="row">{language === 'sv' ? 'Lutning' : 'Slope'}</th>
                                <td>{formatValue(session.timeSeries.trendCoefficients.slope)}</td>
                              </tr>
                              {session.timeSeries.trendCoefficients.quadratic !== null && (
                                <tr>
                                  <th scope="row">
                                    {language === 'sv' ? 'Kvadratisk term' : 'Quadratic term'}
                                  </th>
                                  <td>
                                    {formatValue(session.timeSeries.trendCoefficients.quadratic)}
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      )}
                      {session.timeSeries.forecasts.length > 0 && (
                        <>
                          <h4>{language === 'sv' ? 'Prognoser' : 'Forecasts'}</h4>
                          <div className="contingency-scroll">
                            <table className="contingency-table">
                              <thead>
                                <tr>
                                  <th scope="col">
                                    {language === 'sv' ? 'Observation' : 'Observation'}
                                  </th>
                                  <th scope="col">{language === 'sv' ? 'Prognos' : 'Forecast'}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {session.timeSeries.forecasts.map((forecast) => (
                                  <tr key={forecast.observation}>
                                    <th scope="row">{forecast.observation}</th>
                                    <td>{formatValue(forecast.value)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </>
                      )}
                      {session.timeSeries.lagCorrelations.length > 0 && (
                        <div className="contingency-scroll">
                          <table className="contingency-table">
                            <thead>
                              <tr>
                                <th scope="col">{language === 'sv' ? 'Lagg' : 'Lag'}</th>
                                <th scope="col">ACF</th>
                                <th scope="col">PACF</th>
                              </tr>
                            </thead>
                            <tbody>
                              {session.timeSeries.lagCorrelations.map((lag) => (
                                <tr key={lag.lag}>
                                  <th scope="row">{lag.lag}</th>
                                  <td>{formatValue(lag.acf)}</td>
                                  <td>{lag.pacf === null ? '' : formatValue(lag.pacf)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      <GraphPlot
                        graph={{
                          stableKey: session.timeSeries,
                          kind:
                            session.timeSeries.method === 'acf' ? 'autocorrelation' : 'timeSeries',
                          title:
                            session.timeSeries.method === 'acf'
                              ? language === 'sv'
                                ? 'ACF / PACF'
                                : 'ACF / PACF'
                              : sessionTitle(session),
                          xTitle:
                            session.timeSeries.method === 'acf'
                              ? language === 'sv'
                                ? 'Lagg'
                                : 'Lag'
                              : language === 'sv'
                                ? 'Observation'
                                : 'Observation',
                          yTitle:
                            session.timeSeries.method === 'acf'
                              ? 'Correlation'
                              : language === 'sv'
                                ? 'Mätvärde'
                                : 'Value',
                          sampleCount: session.timeSeries.count,
                          cumulativeAxis: false,
                          data:
                            session.timeSeries.method === 'acf'
                              ? [
                                  {
                                    type: 'scatter',
                                    mode: 'lines+markers',
                                    name: 'ACF',
                                    x: session.timeSeries.lagCorrelations.map((lag) => lag.lag),
                                    y: session.timeSeries.lagCorrelations.map((lag) => lag.acf),
                                  },
                                  {
                                    type: 'scatter',
                                    mode: 'lines+markers',
                                    name: 'PACF',
                                    x: session.timeSeries.lagCorrelations.flatMap((lag) =>
                                      lag.pacf === null ? [] : [lag.lag],
                                    ),
                                    y: session.timeSeries.lagCorrelations.flatMap((lag) =>
                                      lag.pacf === null ? [] : [lag.pacf],
                                    ),
                                  },
                                ]
                              : [
                                  {
                                    type: 'scatter',
                                    mode: 'lines+markers',
                                    name: language === 'sv' ? 'Observerat' : 'Observed',
                                    x: session.timeSeries.points.map((point) => point.observation),
                                    y: session.timeSeries.points.map((point) => point.value),
                                  },
                                  {
                                    type: 'scatter',
                                    mode: 'lines',
                                    name: language === 'sv' ? 'Anpassat' : 'Fitted',
                                    x: session.timeSeries.points.flatMap((point) =>
                                      point.fitted === null ? [] : [point.observation],
                                    ),
                                    y: session.timeSeries.points.flatMap((point) =>
                                      point.fitted === null ? [] : [point.fitted],
                                    ),
                                  },
                                  {
                                    type: 'scatter',
                                    mode: 'lines+markers',
                                    lineDash: 'dash',
                                    name: language === 'sv' ? 'Prognos' : 'Forecast',
                                    x: session.timeSeries.forecasts.map(
                                      (point) => point.observation,
                                    ),
                                    y: session.timeSeries.forecasts.map((point) => point.value),
                                  },
                                ],
                        }}
                        language={language}
                        theme={theme}
                        onRendered={revealSessionGraph}
                      />
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Tidsseriemodellerna är ej oberoende referensverifierade; prognosintervall, säsongsmodeller och periodiska komponenter återstår.'
                          : 'Time-series models are not independently reference-verified; prediction intervals, seasonal models, and periodic components remain outstanding.'}
                      </p>
                    </section>
                  )}
                  {session.power && (
                    <section
                      className="t-test-result"
                      aria-label={language === 'sv' ? 'Powerresultat' : 'Power result'}
                    >
                      <h4>
                        {language === 'sv'
                          ? 'Power och stickprovsstorlek'
                          : 'Power and sample size'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Test' : 'Test'}</span>
                          <strong>{powerTestLabel(session.power.test, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            {powerUsesTwoGroups(session.power.test)
                              ? language === 'sv'
                                ? 'n / grupp'
                                : 'n / group'
                              : 'n'}
                          </span>
                          <strong>{session.power.sampleSizePerGroup}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Totalt N' : 'Total N'}</span>
                          <strong>{session.power.totalSampleSize}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Uppnådd power' : 'Achieved power'}</span>
                          <strong>{formatValue(session.power.achievedPower * 100)}%</strong>
                        </div>
                        {session.power.targetPower !== null && (
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Mål-power' : 'Target power'}</span>
                            <strong>{formatValue(session.power.targetPower * 100)}%</strong>
                          </div>
                        )}
                        <div className="stat-cell">
                          <span>α</span>
                          <strong>{formatValue(session.power.alpha)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Effekt' : 'Effect'}</span>
                          <strong>{formatValue(session.power.effect)}</strong>
                        </div>
                      </div>
                      <GraphPlot
                        graph={{
                          stableKey: session.power,
                          kind: 'powerCurve',
                          title: language === 'sv' ? 'Powerkurva' : 'Power curve',
                          xTitle:
                            language === 'sv'
                              ? 'Stickprovsstorlek per grupp'
                              : 'Sample size per group',
                          yTitle: 'Power',
                          sampleCount: session.power.curve.length,
                          cumulativeAxis: false,
                          data: [
                            {
                              type: 'scatter',
                              mode: 'lines',
                              name: language === 'sv' ? 'Uppnådd power' : 'Achieved power',
                              x: session.power.curve.map((point) => point.sampleSize),
                              y: session.power.curve.map((point) => point.power),
                            },
                          ],
                        }}
                        language={language}
                        theme={theme}
                        onRendered={revealSessionGraph}
                      />
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Tvåsidig normal-/t-/F-approximation. Tvågruppsberäkningar antar lika stora grupper. Exakta icke-central t/F och extern referensverifiering återstår.'
                          : 'Two-sided normal approximation. Two-group calculations assume equal group sizes; noncentral-t power and ANOVA power remain outstanding. Results are not independently reference-verified.'}
                      </p>
                    </section>
                  )}
                  {session.coxRegression && (
                    <section className="t-test-result" aria-label="Cox proportional hazards result">
                      <h4>Cox proportional hazards</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>Complete rows</span>
                          <strong>{session.coxRegression.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Events</span>
                          <strong>{session.coxRegression.eventCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Concordance</span>
                          <strong>{formatValue(session.coxRegression.concordance)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Converged</span>
                          <strong>{session.coxRegression.converged ? 'Yes' : 'No'}</strong>
                        </div>
                      </div>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">Predictor</th>
                              <th scope="col">Coefficient</th>
                              <th scope="col">Hazard ratio</th>
                              <th scope="col">SE</th>
                              <th scope="col">z</th>
                              <th scope="col">p-value</th>
                              <th scope="col">95% CI</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.coxRegression.coefficients.map((coefficient) => (
                              <tr key={coefficient.term}>
                                <th scope="row">{coefficient.term}</th>
                                <td>{formatValue(coefficient.estimate)}</td>
                                <td>{formatValue(coefficient.hazardRatio)}</td>
                                <td>{formatValue(coefficient.standardError)}</td>
                                <td>{formatValue(coefficient.zStatistic)}</td>
                                <td>{formatPValue(coefficient.pValue, language)}</td>
                                <td>
                                  {formatValue(coefficient.confidenceInterval[0])}–
                                  {formatValue(coefficient.confidenceInterval[1])}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="session-caption">
                        Cox regression uses partial likelihood and assumes proportional hazards;
                        independent reference verification remains outstanding.
                      </p>
                    </section>
                  )}
                  {session.manova && (
                    <section className="t-test-result" aria-label="MANOVA result">
                      <h4>MANOVA</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>Complete rows</span>
                          <strong>{session.manova.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Responses</span>
                          <strong>{session.manova.responseCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Groups</span>
                          <strong>{session.manova.groupCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Wilks lambda</span>
                          <strong>{formatValue(session.manova.wilksLambda)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Approx. F</span>
                          <strong>{formatValue(session.manova.approximateF)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p-value</span>
                          <strong>{formatPValue(session.manova.pValue, language)}</strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        Independent reference verification remains outstanding for this MANOVA
                        approximation.
                      </p>
                    </section>
                  )}
                  {session.ancova && (
                    <section className="t-test-result" aria-label="ANCOVA result">
                      <h4>ANCOVA</h4>
                      <div className="summary-grid">
                        <div className="stat-cell">
                          <span>Complete rows</span>
                          <strong>{session.ancova.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Groups</span>
                          <strong>{session.ancova.groupCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Covariate F</span>
                          <strong>{formatValue(session.ancova.covariateFStatistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Covariate p-value</span>
                          <strong>{formatPValue(session.ancova.covariatePValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Group F</span>
                          <strong>{formatValue(session.ancova.groupFStatistic)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Group p-value</span>
                          <strong>{formatPValue(session.ancova.groupPValue, language)}</strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        Adjusted group means:{' '}
                        {session.ancova.adjustedGroupMeans
                          .map((item) => `${item.group} = ${formatValue(item.mean)}`)
                          .join(', ')}
                        .
                      </p>
                    </section>
                  )}
                  {session.survival && (
                    <section
                      className="t-test-result"
                      aria-label={language === 'sv' ? 'Överlevnadsresultat' : 'Survival result'}
                    >
                      <div className="regression-diagnostics-heading">
                        <h4>
                          {language === 'sv' ? 'Kaplan–Meier-analys' : 'Kaplan-Meier analysis'}
                        </h4>
                        <button
                          className="toolbar-button"
                          type="button"
                          onClick={exportSurvivalEstimates}
                        >
                          <Download size={14} />
                          {language === 'sv' ? 'Exportera alla' : 'Export all'}
                        </button>
                      </div>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Kompletta rader' : 'Complete rows'}</span>
                          <strong>{session.survival.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Events' : 'Events'}</span>
                          <strong>{session.survival.eventCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Censurerade' : 'Censored'}</span>
                          <strong>{session.survival.censoredCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Uteslutna rader' : 'Rows excluded'}</span>
                          <strong>{session.survival.droppedCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Grupper' : 'Groups'}</span>
                          <strong>{session.survival.curves.length}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>α</span>
                          <strong>{formatValue(session.survival.alpha)}</strong>
                        </div>
                      </div>
                      <div className="contingency-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">{language === 'sv' ? 'Grupp' : 'Group'}</th>
                              <th scope="col">n</th>
                              <th scope="col">{language === 'sv' ? 'Events' : 'Events'}</th>
                              <th scope="col">{language === 'sv' ? 'Censurerade' : 'Censored'}</th>
                              <th scope="col">{language === 'sv' ? 'Median' : 'Median'}</th>
                              <th scope="col">{language === 'sv' ? 'Median-KI' : 'Median CI'}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.survival.curves.map((curve) => (
                              <tr key={curve.group}>
                                <th scope="row">{curve.group}</th>
                                <td>{curve.count}</td>
                                <td>{curve.eventCount}</td>
                                <td>{curve.censoredCount}</td>
                                <td>
                                  {curve.median === null
                                    ? language === 'sv'
                                      ? 'Ej uppnådd'
                                      : 'Not reached'
                                    : formatValue(curve.median)}
                                </td>
                                <td>
                                  {curve.medianConfidenceInterval[0] === null
                                    ? '–'
                                    : formatValue(curve.medianConfidenceInterval[0])}
                                  {language === 'sv' ? ' till ' : ' to '}
                                  {curve.medianConfidenceInterval[1] === null
                                    ? '–'
                                    : formatValue(curve.medianConfidenceInterval[1])}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <h4>
                        {language === 'sv'
                          ? 'Riskmängd och överlevnadsskattningar'
                          : 'At-risk counts and survival estimates'}
                      </h4>
                      <div className="contingency-scroll survival-risk-scroll">
                        <table className="contingency-table">
                          <thead>
                            <tr>
                              <th scope="col">{language === 'sv' ? 'Grupp' : 'Group'}</th>
                              <th scope="col">{language === 'sv' ? 'Tid' : 'Time'}</th>
                              <th scope="col">{language === 'sv' ? 'I risk' : 'At risk'}</th>
                              <th scope="col">{language === 'sv' ? 'Events' : 'Events'}</th>
                              <th scope="col">{language === 'sv' ? 'Censurerade' : 'Censored'}</th>
                              <th scope="col">S(t)</th>
                              <th scope="col">{language === 'sv' ? 'KI nedre' : 'CI lower'}</th>
                              <th scope="col">{language === 'sv' ? 'KI övre' : 'CI upper'}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.survival.curves
                              .flatMap((curve) => curve.points.map((point) => ({ curve, point })))
                              .slice(0, 100)
                              .map(({ curve, point }, index) => (
                                <tr key={`${curve.group}-${index}`}>
                                  <th scope="row">{curve.group}</th>
                                  <td>{formatValue(point.time)}</td>
                                  <td>{point.atRisk}</td>
                                  <td>{point.events}</td>
                                  <td>{point.censored}</td>
                                  <td>{formatValue(point.survival)}</td>
                                  <td>{formatValue(point.lowerConfidenceLimit)}</td>
                                  <td>{formatValue(point.upperConfidenceLimit)}</td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                      {session.parametricSurvival && (
                        <>
                          <h4>
                            {language === 'sv'
                              ? 'Parametriska livslängdsmodeller'
                              : 'Parametric lifetime models'}
                          </h4>
                          {session.parametricSurvival.groups.map((group) => {
                            const bestAic =
                              group.fits.length > 0
                                ? Math.min(...group.fits.map((fit) => fit.aic))
                                : null
                            return (
                              <div key={group.group}>
                                <h5>{group.group}</h5>
                                {group.fits.length > 0 ? (
                                  <div className="contingency-scroll">
                                    <table className="contingency-table">
                                      <thead>
                                        <tr>
                                          <th scope="col">
                                            {language === 'sv' ? 'Fördelning' : 'Distribution'}
                                          </th>
                                          <th scope="col">
                                            {language === 'sv' ? 'Form' : 'Shape'}
                                          </th>
                                          <th scope="col">
                                            {language === 'sv' ? 'Skala' : 'Scale'}
                                          </th>
                                          <th scope="col">
                                            {language === 'sv' ? 'Median' : 'Median'}
                                          </th>
                                          <th scope="col">
                                            {language === 'sv'
                                              ? 'Log-likelihood'
                                              : 'Log-likelihood'}
                                          </th>
                                          <th scope="col">AIC</th>
                                          <th scope="col">BIC</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {group.fits.map((fit) => (
                                          <tr key={fit.distribution}>
                                            <th scope="row">
                                              {fit.distribution === 'weibull'
                                                ? 'Weibull'
                                                : 'Exponential'}
                                              {fit.aic === bestAic && (
                                                <small>
                                                  {language === 'sv'
                                                    ? ' · lägst AIC'
                                                    : ' · best AIC'}
                                                </small>
                                              )}
                                            </th>
                                            <td>
                                              {fit.shape === null ? '—' : formatValue(fit.shape)}
                                            </td>
                                            <td>{formatValue(fit.scale)}</td>
                                            <td>{formatValue(fit.median)}</td>
                                            <td>{formatValue(fit.logLikelihood)}</td>
                                            <td>{formatValue(fit.aic)}</td>
                                            <td>{formatValue(fit.bic)}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                ) : (
                                  <p className="session-caption">{group.unavailableReason}</p>
                                )}
                              </div>
                            )
                          })}
                        </>
                      )}
                      {session.survival.logRank && (
                        <div className="stat-grid t-test-grid">
                          <div className="stat-cell">
                            <span>χ² (1)</span>
                            <strong>{formatValue(session.survival.logRank.chiSquare)}</strong>
                          </div>
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Log-rank p' : 'Log-rank p'}</span>
                            <strong>
                              {formatPValue(session.survival.logRank.pValue, language)}
                            </strong>
                          </div>
                        </div>
                      )}
                      {session.survival.curves.length === 2 && !session.survival.logRank && (
                        <p className="session-caption">
                          {language === 'sv'
                            ? 'Log-rank kunde inte skattas eftersom det saknades informativ variation i riskmängderna.'
                            : 'The log-rank test was not estimable because the risk sets had no informative variation.'}
                        </p>
                      )}
                      <GraphPlot
                        graph={{
                          stableKey: session.survival,
                          kind: 'survival',
                          title:
                            language === 'sv' ? 'Kaplan–Meier-överlevnad' : 'Kaplan-Meier survival',
                          xTitle: language === 'sv' ? 'Tid' : 'Time',
                          yTitle:
                            language === 'sv' ? 'Överlevnadssannolikhet' : 'Survival probability',
                          sampleCount: session.survival.count,
                          cumulativeAxis: false,
                          data: [
                            ...session.survival.curves.flatMap((curve, curveIndex) => {
                              const color = curveIndex === 0 ? '#2f7861' : '#e16d4c'
                              const censoredPoints = curve.points.filter(
                                (point) => point.censored > 0,
                              )
                              const time = curve.points.map((point) => point.time)
                              return [
                                {
                                  type: 'scatter' as const,
                                  mode: 'lines' as const,
                                  lineShape: 'hv' as const,
                                  name: `${curve.group} upper CI`,
                                  x: time,
                                  y: curve.points.map((point) => point.upperConfidenceLimit),
                                  color,
                                  showLegend: false,
                                },
                                {
                                  type: 'scatter' as const,
                                  mode: 'lines' as const,
                                  lineShape: 'hv' as const,
                                  name: `${curve.group} confidence interval`,
                                  x: time,
                                  y: curve.points.map((point) => point.lowerConfidenceLimit),
                                  color,
                                  fill: 'tonexty' as const,
                                  fillColor:
                                    curveIndex === 0
                                      ? 'rgba(47, 120, 97, 0.16)'
                                      : 'rgba(225, 109, 76, 0.16)',
                                  showLegend: false,
                                },
                                {
                                  type: 'scatter' as const,
                                  mode: 'lines' as const,
                                  lineShape: 'hv' as const,
                                  name: curve.group,
                                  x: time,
                                  y: curve.points.map((point) => point.survival),
                                  color,
                                },
                                {
                                  type: 'scatter' as const,
                                  mode: 'markers' as const,
                                  name:
                                    language === 'sv'
                                      ? `Censurerad · ${curve.group}`
                                      : `Censored · ${curve.group}`,
                                  x: censoredPoints.map((point) => point.time),
                                  y: censoredPoints.map((point) => point.survival),
                                  color,
                                  showLegend: false,
                                },
                              ]
                            }),
                            ...(session.parametricSurvival?.curves ?? []).map((curve) => {
                              const groupIndex = session.survival!.curves.findIndex(
                                (survivalCurve) => survivalCurve.group === curve.group,
                              )
                              return {
                                type: 'scatter' as const,
                                mode: 'lines' as const,
                                lineDash: 'dash' as const,
                                name: `${curve.group} ${curve.distribution === 'weibull' ? 'Weibull' : 'Exponential'}`,
                                x: curve.times,
                                y: curve.survival,
                                color: groupIndex === 0 ? '#2f7861' : '#e16d4c',
                              }
                            }),
                          ],
                        }}
                        language={language}
                        theme={theme}
                        onRendered={revealSessionGraph}
                      />
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Produkt-limit-skattning med Greenwood log–log-konfidensband. Standardflödet visar tvågrupps log-rank; flergrupps log-rank finns som separat extended survival-läge. Oberoende referensverifiering återstår.'
                          : 'Product-limit estimate with Greenwood log-log confidence bands. Log-rank compares at most two groups. Independent reference validation remains outstanding.'}
                      </p>
                    </section>
                  )}
                  {session.advancedControlChart && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv'
                          ? 'Utökat styrdiagramresultat'
                          : 'Advanced control chart result'
                      }
                    >
                      <h4>
                        {session.advancedControlChart.kind === 'attribute'
                          ? (
                              {
                                p: 'P',
                                pPrime: 'P′',
                                np: 'NP',
                                c: 'C',
                                u: 'U',
                                uPrime: 'U′',
                              } as const
                            )[session.advancedControlChart.result.kind]
                          : session.advancedControlChart.kind === 'zmr'
                            ? 'Z-MR'
                            : session.advancedControlChart.kind.toUpperCase()}{' '}
                        {language === 'sv' ? 'styrdiagram' : 'control chart'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Subgrupper' : 'Subgroups'}</span>
                          <strong>{session.advancedControlChart.result.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            {language === 'sv' ? 'Signaler utanför gräns' : 'Signals beyond limits'}
                          </span>
                          <strong>{session.advancedControlChart.result.signals.length}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Centrum / mål' : 'Center / target'}</span>
                          <strong>
                            {formatValue(
                              session.advancedControlChart.kind === 'attribute'
                                ? session.advancedControlChart.result.centerLine
                                : session.advancedControlChart.kind === 'zone'
                                  ? session.advancedControlChart.result.centerLine
                                  : session.advancedControlChart.result.target,
                            )}
                          </strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {session.advancedControlChart.kind === 'cusum'
                          ? `Standardized two-sided CUSUM; k = ${formatValue(session.advancedControlChart.result.referenceValue)}, h = ${formatValue(session.advancedControlChart.result.decisionInterval)}, σ = ${formatValue(session.advancedControlChart.result.sigma)}. σ and target are user-specified.`
                          : session.advancedControlChart.kind === 'ewma'
                            ? `EWMA λ = ${formatValue(session.advancedControlChart.result.lambda)}, L = ${formatValue(session.advancedControlChart.result.width)}, σ = ${formatValue(session.advancedControlChart.result.sigma)}. Limits vary over time; σ and target are user-specified.`
                            : session.advancedControlChart.kind === 'zone'
                              ? `Zone chart: 2 of 3 in Zone A, 4 of 5 beyond 1σ, and 8 points on one side. Center = ${formatValue(session.advancedControlChart.result.centerLine)}, σ = ${formatValue(session.advancedControlChart.result.sigma)}.`
                              : session.advancedControlChart.kind === 'zmr'
                                ? language === 'sv'
                                  ? `Z-MR: z = (x − mål) / σ; Z-gränser är ±3, MR-Z UCL = 3,267 × MR̄z. Mål och σ anges av användaren.`
                                  : `Z-MR: z = (x − target) / σ; Z limits are ±3, MR-Z UCL = 3.267 × MR̄z. Target and σ are user-specified.`
                                : session.advancedControlChart.result.kind === 'pPrime' ||
                                    session.advancedControlChart.result.kind === 'uPrime'
                                  ? `Laney adjustment with σz = ${formatValue(session.advancedControlChart.result.dispersionMultiplier ?? 1)} (MR̄/1.128).`
                                  : session.advancedControlChart.result.kind === 'p' ||
                                      session.advancedControlChart.result.kind === 'u'
                                    ? language === 'sv'
                                      ? 'Subgruppsspecifika 3σ-gränser använder respektive nämnare.'
                                      : 'Subgroup-specific 3σ limits use each denominator.'
                                    : language === 'sv'
                                      ? '3σ-gränser; variationens tidsstabilitet och modellantaganden har inte testats.'
                                      : '3σ limits; process stability over time and model assumptions were not tested.'}
                      </p>
                    </section>
                  )}
                  {session.graph && (
                    <GraphPlot
                      graph={session.graph}
                      language={language}
                      theme={theme}
                      onRendered={revealSessionGraph}
                    />
                  )}
                  {session.additionalGraphs?.map((graph, index) => (
                    <GraphPlot
                      graph={graph}
                      language={language}
                      theme={theme}
                      onRendered={revealSessionGraph}
                      key={`${graph.title}-${index}`}
                    />
                  ))}
                  {session.subgroupControlChart && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv'
                          ? 'Subgroupstyrdiagramresultat'
                          : 'Subgroup control chart result'
                      }
                    >
                      <h4>
                        {session.subgroupControlChart.kind === 'xbar-r' ? 'Xbar-R' : 'Xbar-S'}{' '}
                        {language === 'sv' ? 'styrdiagram' : 'control chart'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Subgrupper' : 'Subgroups'}</span>
                          <strong>{session.subgroupControlChart.subgroupCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'n / subgrupp' : 'n / subgroup'}</span>
                          <strong>{session.subgroupControlChart.subgroupSize}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Xbar center</span>
                          <strong>
                            {formatValue(session.subgroupControlChart.xbar.centerLine)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>Xbar LCL / UCL</span>
                          <strong>
                            {formatValue(session.subgroupControlChart.xbar.lowerControlLimit)} /{' '}
                            {formatValue(session.subgroupControlChart.xbar.upperControlLimit)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            {session.subgroupControlChart.variabilityChart.toUpperCase()} center
                          </span>
                          <strong>
                            {formatValue(session.subgroupControlChart.variability.centerLine)}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            {session.subgroupControlChart.variabilityChart.toUpperCase()} LCL / UCL
                          </span>
                          <strong>
                            {formatValue(
                              session.subgroupControlChart.variability.lowerControlLimit,
                            )}{' '}
                            /{' '}
                            {formatValue(
                              session.subgroupControlChart.variability.upperControlLimit,
                            )}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Signaler' : 'Signals'}</span>
                          <strong>{session.subgroupControlChart.signals.length}</strong>
                        </div>
                      </div>
                      <SubgroupControlCharts
                        result={session.subgroupControlChart}
                        language={language}
                        theme={theme}
                      />
                      {session.subgroupControlChart.signals.length > 0 && (
                        <ul
                          className="imr-signal-list"
                          aria-label={language === 'sv' ? 'Styrsignaler' : 'Control signals'}
                        >
                          {session.subgroupControlChart.signals.map((signal) => (
                            <li key={`${signal.chart}-${signal.index}`}>
                              <strong>{signal.chart.toUpperCase()}</strong>{' '}
                              {language === 'sv'
                                ? 'utanför styrgräns i subgrupp'
                                : 'beyond control limit in subgroup'}{' '}
                              {signal.subgroup} ({formatValue(signal.value)})
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Standardgränser för balanserade subgrupper, storlek 2–10. Normalitet, oberoende och tidsstabilitet kontrolleras inte.'
                          : 'Standard limits for balanced subgroups, size 2–10. Normality, independence, and time stability are not checked.'}
                      </p>
                    </section>
                  )}
                  {session.type1Gage && (
                    <section
                      className="t-test-result"
                      aria-label={language === 'sv' ? 'Type 1 Gage-resultat' : 'Type 1 Gage result'}
                    >
                      <h4>Type 1 Gage Study</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>n</span>
                          <strong>{session.type1Gage.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Referens' : 'Reference'}</span>
                          <strong>{formatValue(session.type1Gage.referenceValue)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Mean' : 'Mean'}</span>
                          <strong>{formatValue(session.type1Gage.mean)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Repeterbarhet s' : 'Repeatability s'}</span>
                          <strong>{formatValue(session.type1Gage.standardDeviation)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Bias' : 'Bias'}</span>
                          <strong>{formatValue(session.type1Gage.bias)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>p (bias = 0)</span>
                          <strong>{formatPValue(session.type1Gage.biasPValue, language)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Cg</span>
                          <strong>{formatValue(session.type1Gage.cg)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>Cgk</span>
                          <strong>{formatValue(session.type1Gage.cgk)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>% tolerance (6s)</span>
                          <strong>{formatValue(session.type1Gage.percentTolerance)}%</strong>
                        </div>
                      </div>
                      <p className="session-caption">
                        {100 * (1 - session.type1Gage.alpha)}% confidence interval for bias: [
                        {formatValue(session.type1Gage.biasConfidenceInterval[0])},{' '}
                        {formatValue(session.type1Gage.biasConfidenceInterval[1])}]. Cg uses 20% and
                        Cgk 10% of tolerance; limits depend on customer standards and usage.
                        Normality and stability have not been tested.
                      </p>
                    </section>
                  )}
                  {session.gageLinearity && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Bias/Linearity-resultat' : 'Bias/Linearity result'
                      }
                    >
                      <h4>Bias / Linearity</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Kompletta par' : 'Complete pairs'}</span>
                          <strong>{session.gageLinearity.count}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Referensnivåer' : 'Reference levels'}</span>
                          <strong>{session.gageLinearity.levelCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Medelbias' : 'Mean bias'}</span>
                          <strong>{formatValue(session.gageLinearity.meanBias)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            {language === 'sv' ? 'Bias vid referens 0' : 'Bias at reference 0'}
                          </span>
                          <strong>{formatValue(session.gageLinearity.intercept)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Lutning' : 'Slope'}</span>
                          <strong>{formatValue(session.gageLinearity.slope)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>R²</span>
                          <strong>{formatValue(session.gageLinearity.rSquared)}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Lutning p-value' : 'Slope p-value'}</span>
                          <strong>
                            {formatPValue(session.gageLinearity.slopePValue, language)}
                          </strong>
                        </div>
                      </div>
                      <GraphPlot
                        graph={{
                          stableKey: session.gageLinearity,
                          kind: 'scatter',
                          title:
                            language === 'sv' ? 'Bias mot referensnivå' : 'Bias versus reference',
                          xTitle: language === 'sv' ? 'Referensnivå' : 'Reference level',
                          yTitle:
                            language === 'sv'
                              ? 'Bias (mätning − referens)'
                              : 'Bias (measurement − reference)',
                          sampleCount: session.gageLinearity.count,
                          cumulativeAxis: false,
                          data: [
                            {
                              type: 'scatter',
                              mode: 'markers',
                              name: language === 'sv' ? 'Observerad bias' : 'Observed bias',
                              x: session.gageLinearity.points.map((point) => point.reference),
                              y: session.gageLinearity.points.map((point) => point.bias),
                            },
                            {
                              type: 'scatter',
                              mode: 'lines',
                              name: language === 'sv' ? 'Anpassad linje' : 'Fitted line',
                              x: [
                                session.gageLinearity.minimumReference,
                                session.gageLinearity.maximumReference,
                              ],
                              y: [
                                session.gageLinearity.fittedBiasAtMinimum,
                                session.gageLinearity.fittedBiasAtMaximum,
                              ],
                            },
                            {
                              type: 'scatter',
                              mode: 'lines',
                              name: language === 'sv' ? 'Nollbias' : 'Zero bias',
                              x: [
                                session.gageLinearity.minimumReference,
                                session.gageLinearity.maximumReference,
                              ],
                              y: [0, 0],
                              lineDash: 'dash',
                              color: '#78837d',
                            },
                          ],
                        }}
                        language={language}
                        theme={theme}
                        onRendered={revealSessionGraph}
                      />
                      <p className="session-caption">
                        {100 * (1 - session.gageLinearity.alpha)}% confidence interval for slope: [
                        {formatValue(session.gageLinearity.slopeConfidenceInterval[0])},{' '}
                        {formatValue(session.gageLinearity.slopeConfidenceInterval[1])}]. Reference
                        interval: [{formatValue(session.gageLinearity.minimumReference)},{' '}
                        {formatValue(session.gageLinearity.maximumReference)}]. Bias = measurement −
                        reference. The OLS slope tests linearity; normality and stability have not
                        been tested.
                      </p>
                    </section>
                  )}
                  {session.nestedGageRr && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Nested Gage R&R-resultat' : 'Nested Gage R&R result'
                      }
                    >
                      <h4>Nested Gage R&amp;R</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Operatörer' : 'Operators'}</span>
                          <strong>{session.nestedGageRr.operatorCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Delar / operatör' : 'Parts / operator'}</span>
                          <strong>{session.nestedGageRr.partsPerOperator}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Replikat / del' : 'Replicates / part'}</span>
                          <strong>{session.nestedGageRr.replicatesPerPart}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            % Gage R&amp;R{' '}
                            {language === 'sv' ? 'studievariation' : 'study variation'}
                          </span>
                          <strong>
                            {formatValue(session.nestedGageRr.percentStudyVariation.gageRr)}%
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>% contribution</span>
                          <strong>
                            {formatValue(session.nestedGageRr.percentContribution.gageRr)}%
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>ndc</span>
                          <strong>
                            {session.nestedGageRr.numberOfDistinctCategories ===
                            Number.POSITIVE_INFINITY
                              ? '∞'
                              : session.nestedGageRr.numberOfDistinctCategories}
                          </strong>
                        </div>
                        {session.nestedGageRr.percentTolerance !== null && (
                          <div className="stat-cell">
                            <span>% tolerance</span>
                            <strong>{formatValue(session.nestedGageRr.percentTolerance)}%</strong>
                          </div>
                        )}
                      </div>
                      <div className="quality-table-wrap">
                        <table className="quality-table gage-table">
                          <thead>
                            <tr>
                              <th>{language === 'sv' ? 'Källa' : 'Source'}</th>
                              <th>DF</th>
                              <th>SS</th>
                              <th>MS</th>
                              <th>F</th>
                              <th>p</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.nestedGageRr.anova.map((row) => (
                              <tr key={row.source}>
                                <th scope="row">
                                  {row.source === 'operator'
                                    ? language === 'sv'
                                      ? 'Operatör'
                                      : 'Operator'
                                    : row.source === 'partWithinOperator'
                                      ? language === 'sv'
                                        ? 'Del (operatör)'
                                        : 'Part (operator)'
                                      : language === 'sv'
                                        ? 'Repeterbarhet'
                                        : 'Repeatability'}
                                </th>
                                <td>{row.degreesOfFreedom}</td>
                                <td>{formatValue(row.sumSquares)}</td>
                                <td>{formatValue(row.meanSquare)}</td>
                                <td>
                                  {row.fStatistic === null ? '—' : formatValue(row.fStatistic)}
                                </td>
                                <td>
                                  {row.pValue === null ? '—' : formatPValue(row.pValue, language)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Delar är nestade inom operatör och kan inte separeras från operatör. Balanserad design antas; normalitet och oberoende har inte testats. Resultatet är inte oberoende referensverifierat.'
                          : 'Parts are nested within operators and cannot be separated from operator. A balanced design is assumed; normality and independence were not tested. Results are not independently reference-verified.'}
                      </p>
                    </section>
                  )}
                  {session.gageRunChart && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Gage Run Chart-resultat' : 'Gage Run Chart result'
                      }
                    >
                      <h4>Gage Run Chart</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Delar' : 'Parts'}</span>
                          <strong>{session.gageRunChart.partCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Operatörer' : 'Operators'}</span>
                          <strong>{session.gageRunChart.operatorCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Replikat / cell' : 'Replicates / cell'}</span>
                          <strong>{session.gageRunChart.replicatesPerCell}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Mätningar' : 'Measurements'}</span>
                          <strong>{session.gageRunChart.measurementCount}</strong>
                        </div>
                      </div>
                    </section>
                  )}
                  {session.attributeAgreement && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv' ? 'Attributöverensstämmelse' : 'Attribute agreement'
                      }
                    >
                      <h4>
                        {language === 'sv'
                          ? 'Attributöverensstämmelse'
                          : 'Attribute Agreement Analysis'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Items' : 'Items'}</span>
                          <strong>{session.attributeAgreement.itemCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Försök / rader' : 'Trials / rows'}</span>
                          <strong>{session.attributeAgreement.trialCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            {language === 'sv' ? 'Kompletta bedömningar' : 'Complete rows'}
                          </span>
                          <strong>{session.attributeAgreement.completeRows}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            {language === 'sv'
                              ? 'Total parvis överensstämmelse'
                              : 'Overall pairwise agreement'}
                          </span>
                          <strong>
                            {session.attributeAgreement.overallAgreementPercent === null
                              ? '—'
                              : `${formatValue(session.attributeAgreement.overallAgreementPercent)}%`}
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>Fleiss kappa</span>
                          <strong>
                            {session.attributeAgreement.fleissKappa === null
                              ? '—'
                              : formatValue(session.attributeAgreement.fleissKappa)}
                          </strong>
                        </div>
                        {session.attributeAgreement.referenceAgreementPercent !== null && (
                          <div className="stat-cell">
                            <span>{language === 'sv' ? 'Mot standard' : 'Against standard'}</span>
                            <strong>
                              {formatValue(session.attributeAgreement.referenceAgreementPercent)}%
                            </strong>
                          </div>
                        )}
                        {session.attributeAgreement.raterResults.some(
                          (rater) => rater.referenceWeightedKappa !== null,
                        ) && (
                          <div className="stat-cell">
                            <span>
                              {language === 'sv'
                                ? 'Viktad κ mot standard'
                                : 'Weighted κ vs standard'}
                            </span>
                            <strong>
                              {formatValue(
                                session.attributeAgreement.raterResults.reduce(
                                  (sum, rater) => sum + (rater.referenceWeightedKappa ?? 0),
                                  0,
                                ) /
                                  session.attributeAgreement.raterResults.filter(
                                    (rater) => rater.referenceWeightedKappa !== null,
                                  ).length,
                              )}
                            </strong>
                          </div>
                        )}
                      </div>
                      <h5 className="quality-table-title">
                        {language === 'sv' ? 'Bedömare' : 'Appraisers'}
                      </h5>
                      <div className="quality-table-wrap">
                        <table className="quality-table gage-table">
                          <thead>
                            <tr>
                              <th>{language === 'sv' ? 'Bedömare' : 'Appraiser'}</th>
                              <th>{language === 'sv' ? 'Repeterbarhet' : 'Repeatability'}</th>
                              <th>{language === 'sv' ? 'Mot standard' : 'Against standard'}</th>
                              {session.attributeAgreement.weighting !== 'none' && (
                                <th>
                                  {language === 'sv'
                                    ? 'Viktad κ mot standard'
                                    : 'Weighted κ vs standard'}
                                </th>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {session.attributeAgreement.raterResults.map((rater) => (
                              <tr key={rater.name}>
                                <th scope="row">{rater.name}</th>
                                <td>
                                  {rater.repeatabilityPercent === null
                                    ? '—'
                                    : `${formatValue(rater.repeatabilityPercent)}%`}
                                </td>
                                <td>
                                  {rater.referenceAgreementPercent === null
                                    ? '—'
                                    : `${formatValue(rater.referenceAgreementPercent)}%`}
                                </td>
                                {session.attributeAgreement.weighting !== 'none' && (
                                  <td>
                                    {rater.referenceWeightedKappa === null
                                      ? '—'
                                      : formatValue(rater.referenceWeightedKappa)}
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <h5 className="quality-table-title">
                        {language === 'sv' ? 'Par mellan bedömare' : 'Between-appraiser pairs'}
                      </h5>
                      <div className="quality-table-wrap">
                        <table className="quality-table gage-table">
                          <thead>
                            <tr>
                              <th>{language === 'sv' ? 'Bedömarpar' : 'Appraiser pair'}</th>
                              <th>{language === 'sv' ? 'Överensstämmelse' : 'Agreement'}</th>
                              <th>Cohen kappa</th>
                              {session.attributeAgreement.weighting !== 'none' && (
                                <th>
                                  {language === 'sv' ? 'Viktad kappa' : 'Weighted kappa'} (
                                  {session.attributeAgreement.weighting})
                                </th>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {session.attributeAgreement.pairResults.map((pair) => (
                              <tr key={`${pair.rater1}-${pair.rater2}`}>
                                <th scope="row">
                                  {pair.rater1} · {pair.rater2}
                                </th>
                                <td>
                                  {pair.agreementPercent === null
                                    ? '—'
                                    : `${formatValue(pair.agreementPercent)}%`}
                                </td>
                                <td>{pair.kappa === null ? '—' : formatValue(pair.kappa)}</td>
                                {session.attributeAgreement.weighting !== 'none' && (
                                  <td>
                                    {pair.weightedKappa === null
                                      ? '—'
                                      : formatValue(pair.weightedKappa)}
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {session.attributeAgreement.referenceCategoryResults.length > 0 && (
                        <>
                          <h5 className="quality-table-title">
                            {language === 'sv'
                              ? 'Överensstämmelse per standardkategori'
                              : 'Agreement by reference category'}
                          </h5>
                          <div className="quality-table-wrap">
                            <table className="quality-table gage-table">
                              <thead>
                                <tr>
                                  <th>
                                    {language === 'sv' ? 'Standardkategori' : 'Reference category'}
                                  </th>
                                  <th>{language === 'sv' ? 'Jämförelser' : 'Comparisons'}</th>
                                  <th>{language === 'sv' ? 'Korrekta' : 'Correct'}</th>
                                  <th>{language === 'sv' ? 'Överensstämmelse' : 'Agreement'}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {session.attributeAgreement.referenceCategoryResults.map((row) => (
                                  <tr key={row.category}>
                                    <th scope="row">{row.category}</th>
                                    <td>{row.comparisonCount}</td>
                                    <td>{row.correctCount}</td>
                                    <td>
                                      {row.agreementPercent === null
                                        ? '—'
                                        : `${formatValue(row.agreementPercent)}%`}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </>
                      )}
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Rader paras i aktuell ordning inom varje item-ID. Kappa kräver kategorivariation; upprepade försök behövs för repeterbarhet. Detta kompletterar, men ersätter inte, en full MSA-design och standarder kan kräva andra mått.'
                          : 'Rows are paired in current order within each item ID. Kappa requires category variation; repeated trials are needed for repeatability. This supplements but does not replace a full MSA design, and standards may require other metrics.'}
                      </p>
                    </section>
                  )}
                  {session.gageRr && (
                    <section
                      className="t-test-result"
                      aria-label={language === 'sv' ? 'Gage R&R-resultat' : 'Gage R&R result'}
                    >
                      <h4>
                        {session.gageRrDesign === 'destructive'
                          ? 'Gage R&R (destructive ANOVA)'
                          : 'Gage R&R (crossed ANOVA)'}
                      </h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>
                            {session.gageRrDesign === 'destructive'
                              ? language === 'sv'
                                ? 'Batcher'
                                : 'Batches'
                              : language === 'sv'
                                ? 'Delar'
                                : 'Parts'}
                          </span>
                          <strong>{session.gageRr.partCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Operatörer' : 'Operators'}</span>
                          <strong>{session.gageRr.operatorCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            {session.gageRrDesign === 'destructive'
                              ? language === 'sv'
                                ? 'Prov/cell'
                                : 'Specimens/cell'
                              : language === 'sv'
                                ? 'Replikat/cell'
                                : 'Replicates/cell'}
                          </span>
                          <strong>{session.gageRr.replicatesPerCell}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            {language === 'sv'
                              ? '% Gage R&R study variation'
                              : '% Gage R&R study variation'}
                          </span>
                          <strong>
                            {formatValue(session.gageRr.percentStudyVariation.gageRr)}%
                          </strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            {language === 'sv' ? '% Gage R&R bidrag' : '% Gage R&R contribution'}
                          </span>
                          <strong>{formatValue(session.gageRr.percentContribution.gageRr)}%</strong>
                        </div>
                        <div className="stat-cell">
                          <span>ndc</span>
                          <strong>
                            {session.gageRr.numberOfDistinctCategories === Number.POSITIVE_INFINITY
                              ? '∞'
                              : session.gageRr.numberOfDistinctCategories}
                          </strong>
                        </div>
                        {session.gageRr.percentTolerance !== null && (
                          <div className="stat-cell">
                            <span>% tolerance</span>
                            <strong>{formatValue(session.gageRr.percentTolerance)}%</strong>
                          </div>
                        )}
                      </div>
                      <h5 className="quality-table-title">
                        {isSwedish ? 'ANOVA-tabell' : 'ANOVA table'}
                      </h5>
                      <div className="quality-table-wrap">
                        <table className="quality-table gage-table">
                          <thead>
                            <tr>
                              <th>{isSwedish ? 'Källa' : 'Source'}</th>
                              <th>DF</th>
                              <th>SS</th>
                              <th>MS</th>
                              <th>F</th>
                              <th>p</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.gageRr.anova.map((row) => (
                              <tr key={row.source}>
                                <th scope="row">
                                  {gageAnovaLabel(row.source, isSwedish, session.gageRrDesign)}
                                </th>
                                <td>{row.degreesOfFreedom}</td>
                                <td>{formatValue(row.sumSquares)}</td>
                                <td>{formatValue(row.meanSquare)}</td>
                                <td>
                                  {row.fStatistic === null ? '—' : formatValue(row.fStatistic)}
                                </td>
                                <td>
                                  {row.pValue === null ? '—' : formatPValue(row.pValue, language)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <h5 className="quality-table-title">
                        {isSwedish ? 'Varianskomponenter' : 'Variance components'}
                      </h5>
                      <div className="quality-table-wrap">
                        <table className="quality-table gage-table">
                          <thead>
                            <tr>
                              <th>{isSwedish ? 'Komponent' : 'Component'}</th>
                              <th>{isSwedish ? 'Varians' : 'Variance'}</th>
                              <th>% contribution</th>
                              <th>% study variation</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(
                              [
                                [
                                  'repeatability',
                                  session.gageRr.varianceComponents.repeatability,
                                  session.gageRr.percentContribution.repeatability,
                                  session.gageRr.percentStudyVariation.repeatability,
                                ],
                                [
                                  'reproducibility',
                                  session.gageRr.varianceComponents.reproducibility,
                                  session.gageRr.percentContribution.reproducibility,
                                  session.gageRr.percentStudyVariation.reproducibility,
                                ],
                                [
                                  'gageRr',
                                  session.gageRr.varianceComponents.gageRr,
                                  session.gageRr.percentContribution.gageRr,
                                  session.gageRr.percentStudyVariation.gageRr,
                                ],
                                [
                                  'partToPart',
                                  session.gageRr.varianceComponents.partToPart,
                                  session.gageRr.percentContribution.partToPart,
                                  session.gageRr.percentStudyVariation.partToPart,
                                ],
                                ['total', session.gageRr.varianceComponents.total, 100, 100],
                              ] as const
                            ).map(([component, variance, contribution, studyVariation]) => (
                              <tr key={component}>
                                <th scope="row">
                                  {gageComponentLabel(component, isSwedish, session.gageRrDesign)}
                                </th>
                                <td>{formatValue(variance)}</td>
                                <td>{formatValue(contribution)}%</td>
                                <td>{formatValue(studyVariation)}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="session-caption">
                        {session.gageRrDesign === 'destructive'
                          ? isSwedish
                            ? 'Destruktiv design: varje fysisk provdel mäts en gång. Inom-cell-residualen innehåller både provvariation och mätfel och kan inte tolkas som ren repeterbarhet. Negativa komponenter sätts till 0; modellantaganden är inte testade.'
                            : 'Destructive design: each physical specimen is measured once. The within-cell residual contains both specimen variation and measurement error and cannot be interpreted as pure repeatability. Negative components are set to 0; model assumptions were not tested.'
                          : isSwedish
                            ? 'Crossed, balanserad slumpmodell med interaktion kvar i modellen; negativa skattade varianskomponenter sätts till 0. Normalitet, oberoende och stabilitet har inte testats. Tolkningströsklar är vägledande och kontextberoende.'
                            : 'Crossed, balanced random-effects model with interaction retained; negative variance component estimates are set to 0. Normality, independence, and stability were not tested. Interpretation thresholds are guidance and context-dependent.'}
                      </p>
                    </section>
                  )}
                  {session.expandedGageRr && (
                    <section
                      className="t-test-result"
                      aria-label={
                        language === 'sv'
                          ? 'Expanded Gage R&R-resultat'
                          : 'Expanded Gage R&R result'
                      }
                    >
                      <h4>Gage R&amp;R (expanded)</h4>
                      <div className="stat-grid t-test-grid">
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Delar' : 'Parts'}</span>
                          <strong>{session.expandedGageRr.partCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Operatörer' : 'Operators'}</span>
                          <strong>{session.expandedGageRr.operatorCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>
                            {language === 'sv' ? 'Extra faktornivåer' : 'Additional factor levels'}
                          </span>
                          <strong>{session.expandedGageRr.conditionCount}</strong>
                        </div>
                        <div className="stat-cell">
                          <span>{language === 'sv' ? 'Replikat/cell' : 'Replicates/cell'}</span>
                          <strong>{session.expandedGageRr.replicatesPerCell}</strong>
                        </div>
                        {session.expandedGageRr.percentTolerance !== null && (
                          <div className="stat-cell">
                            <span>% {language === 'sv' ? 'tolerans' : 'tolerance'}</span>
                            <strong>{formatValue(session.expandedGageRr.percentTolerance)}%</strong>
                          </div>
                        )}
                      </div>
                      <div className="quality-table-wrap">
                        <table className="quality-table gage-table">
                          <thead>
                            <tr>
                              <th>{language === 'sv' ? 'ANOVA-källa' : 'ANOVA source'}</th>
                              <th>DF</th>
                              <th>SS</th>
                              <th>MS</th>
                              <th>
                                {language === 'sv' ? 'Varianskomponent' : 'Variance component'}
                              </th>
                              <th>% contribution</th>
                            </tr>
                          </thead>
                          <tbody>
                            {session.expandedGageRr.anova.map((row) => (
                              <tr key={row.source}>
                                <th scope="row">{row.source}</th>
                                <td>{row.degreesOfFreedom}</td>
                                <td>{formatValue(row.sumSquares)}</td>
                                <td>{formatValue(row.meanSquare)}</td>
                                <td>
                                  {formatValue(
                                    session.expandedGageRr!.varianceComponents[row.source],
                                  )}
                                </td>
                                <td>
                                  {formatValue(
                                    session.expandedGageRr!.percentContribution[row.source],
                                  )}
                                  %
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Balanserad tre-faktors slumpmodell med alla interaktioner. Varianskomponenter klipps vid 0. Extra faktornivån och interaktionerna ingår i mätvariationen; oberoende referensverifiering återstår.'
                          : 'Balanced three-factor random-effects model with all interactions. Variance components are truncated at 0. The additional factor and interactions are included in measurement variation; independent reference validation remains outstanding.'}
                      </p>
                    </section>
                  )}
                  {session.summary && (
                    <>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Stickprovsstandardavvikelse med Welford. Kvartiler med R-7-interpolation. Saknade värden uteslöts.'
                          : 'Sample standard deviation uses Welford. Quartiles use R-7 interpolation. Missing values were omitted.'}
                      </p>
                      <p className="session-caption">
                        {language === 'sv'
                          ? 'Den deskriptiva sammanfattningen visas som stöd till analysresultatet.'
                          : 'The descriptive summary is shown as supporting context for the analysis result.'}
                      </p>
                    </>
                  )}
                </article>
              ) : (
                comparisonEntries.map((entry) => (
                  <article className="session-entry session-entry-compare" key={entry.id}>
                    <div className="session-time">
                      {new Date(entry.createdAt).toLocaleTimeString(
                        language === 'sv' ? 'sv-SE' : 'en-US',
                      )}
                    </div>
                    <h3>{entry.title}</h3>
                    <small>{entry.columnName}</small>
                    <div className="stat-grid">
                      {Object.entries(comparisonMetrics(entry.result as SessionResult)).map(
                        ([label, value]) => (
                          <div className="stat-cell" key={label}>
                            <span>{label}</span>
                            <strong>{value || '—'}</strong>
                          </div>
                        ),
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>
          ) : (
            <div className="session-empty-state">
              <span className="session-empty-mark">
                <BarChart3 size={20} />
              </span>
              <h3>Start with a result</h3>
              <p>
                Run an analysis or create a graph. Your latest work remains available in this panel.
              </p>
              <div className="session-empty-actions">
                <button type="button" onClick={() => setDecisionGuideOpen(true)}>
                  <CircleHelp size={14} /> Help me choose an analysis
                </button>
                <button type="button" onClick={() => setCommandPaletteOpen(true)}>
                  <Search size={14} /> Search tools
                </button>
                <button type="button" onClick={() => setGraphDialogOpen(true)}>
                  <BarChart3 size={14} /> Create graph
                </button>
                <button type="button" onClick={() => setDashboardOpen(true)}>
                  <LayoutDashboard size={14} /> Open dashboard
                </button>
              </div>
            </div>
          )}
          <div className="session-actions">
            <button className="session-action" type="button" onClick={() => setDashboardOpen(true)}>
              <LayoutDashboard size={13} />
              Dashboard
            </button>
            <button
              className="session-action"
              type="button"
              onClick={() => {
                setReportBuilderRequested(true)
                setReportBuilderOpen(true)
              }}
              disabled={!session}
            >
              <FileText size={13} />
              Report
            </button>
            <button
              className="session-action"
              type="button"
              onClick={() => void copySession()}
              disabled={!session}
            >
              <Clipboard size={13} />
              Copy
            </button>
            <button
              className="session-action"
              type="button"
              onClick={() =>
                sessionHistory.length > 0 &&
                downloadFile(
                  JSON.stringify(
                    sessionHistory.map((entry) => ({
                      id: entry.id,
                      createdAt: entry.result.createdAt,
                      result: entry.result,
                      source: entry.source,
                    })),
                    null,
                    2,
                  ),
                  'meanstat-session-history.json',
                  'application/json',
                )
              }
              disabled={sessionHistory.length === 0}
            >
              <Download size={13} />
              Export all
            </button>
            <button
              className="session-action"
              type="button"
              onClick={() =>
                session &&
                downloadFile(
                  `${sessionTitle(session)} · ${session.columnName}\n${JSON.stringify(session.summary, null, 2)}\n${verificationDescription(session)}`,
                  'meanstat-session.txt',
                  'text/plain',
                )
              }
              disabled={!session}
            >
              <Download size={13} />
              Export
            </button>
          </div>
        </aside>
      </div>

      <footer className="statusbar">
        <OfflineStatus />
        <span className="status-item">
          {saveError ? <CircleHelp size={11} /> : <Check size={11} />}
          {saveError ??
            (hasDraft
              ? 'Editing, not yet saved'
              : workbookSaveState === 'saved'
                ? 'Workbook saved locally'
                : 'Saving workbook…')}
        </span>
        {Object.keys(storageErrors).length > 0 && (
          <button
            className="status-storage-warning"
            type="button"
            aria-live="polite"
            onClick={() => setAppDialog('settings')}
          >
            Some local data could not be saved. Open Settings for details.
          </button>
        )}
        <span className="status-spacer" />
        <span className="status-message">
          {activeColumn ? `${activeColumn.id} · ${activeColumn.name}` : 'Cell'} {activeCell.row + 1}
        </span>
        <span>{language === 'sv' ? 'Redo' : 'Ready'}</span>
      </footer>

      <input
        ref={fileInputRef}
        className="hidden-input"
        type="file"
        accept=".csv,.tsv,.xlsx,.xls,text/csv"
        onChange={(event) => {
          void handleDataFile(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <input
        ref={projectInputRef}
        className="hidden-input"
        type="file"
        accept=".meanstat,.statlab,.json,application/json"
        onChange={(event) => {
          void openProject(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <Dialog.Root open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay command-palette-overlay" />
          <Dialog.Content
            className="command-palette"
            aria-describedby="command-palette-description"
          >
            <Dialog.Title className="sr-only">
              {language === 'sv' ? 'Sök kommando' : 'Search commands'}
            </Dialog.Title>
            <Dialog.Description id="command-palette-description" className="sr-only">
              {language === 'sv'
                ? 'Sök bland analyser, verktyg och arbetsboksåtgärder.'
                : 'Search analyses, tools, and worksheet actions.'}
            </Dialog.Description>
            <label className="command-palette-search">
              <Search size={18} aria-hidden="true" />
              <input
                autoFocus
                type="search"
                value={commandQuery}
                onChange={(event) => setCommandQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault()
                    setCommandIndex((index) => Math.min(index + 1, filteredCommands.length - 1))
                  } else if (event.key === 'ArrowUp') {
                    event.preventDefault()
                    setCommandIndex((index) => Math.max(index - 1, 0))
                  } else if (event.key === 'Enter') {
                    const command = filteredCommands[commandIndex]
                    if (command && !command.disabled) {
                      event.preventDefault()
                      runCommand(command.action)
                    }
                  }
                }}
                placeholder={
                  language === 'sv'
                    ? 'Sök analys, verktyg eller åtgärd…'
                    : 'Search analyses, tools, or actions…'
                }
                aria-label={language === 'sv' ? 'Sök kommandon' : 'Search commands'}
              />
              <kbd>ESC</kbd>
            </label>
            <div
              className="command-topics"
              aria-label={language === 'sv' ? 'Populära ämnen' : 'Popular topics'}
            >
              <span className="command-topics-label">
                {language === 'sv' ? 'Populära ämnen' : 'Popular topics'}
              </span>
              <div className="command-topics-list">
                {commandTopics.map((topic) => (
                  <button
                    type="button"
                    key={topic.query}
                    onClick={() => {
                      setCommandQuery(topic.query)
                      setCommandIndex(0)
                    }}
                  >
                    {topic.labels[language === 'sv' ? 0 : 1]}
                  </button>
                ))}
              </div>
            </div>
            <div
              className="command-palette-results"
              role="listbox"
              aria-label={language === 'sv' ? 'Kommandon' : 'Commands'}
            >
              {groupedFilteredCommands.map(({ group, commands: groupCommands }) => (
                <div className="command-result-group" role="presentation" key={group}>
                  <h3>{group}</h3>
                  {groupCommands.map((command) => {
                    const index = filteredCommands.indexOf(command)
                    return (
                      <button
                        type="button"
                        role="option"
                        aria-selected={index === commandIndex}
                        key={`${command.group}:${command.action}`}
                        disabled={command.disabled}
                        onMouseEnter={() => setCommandIndex(index)}
                        onClick={() => runCommand(command.action)}
                      >
                        <span>{command.label}</span>
                        <small>{command.group}</small>
                      </button>
                    )
                  })}
                </div>
              ))}
              {filteredCommands.length === 0 && (
                <p className="command-palette-empty">
                  {language === 'sv'
                    ? 'Inga kommandon matchar sökningen.'
                    : 'No commands match your search.'}
                </p>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Fragment key={analysisDialogKey}>
        <OneSampleTDialog
          open={oneSampleTDialogOpen}
          initialColumn={targetColumn}
          columns={numericColumns}
          language={language}
          onOpenChange={setOneSampleTDialogOpen}
          onSubmit={(columnId, hypothesizedMean, alpha) => {
            void runOneSampleTAnalysis(columnId, hypothesizedMean, alpha)
          }}
        />
        <OneSampleZDialog
          open={oneSampleZDialogOpen}
          initialColumn={targetColumn}
          columns={numericColumns}
          language={language}
          onOpenChange={setOneSampleZDialogOpen}
          onSubmit={(columnId, mean, standardDeviation, alpha) => {
            void runOneSampleZAnalysis(columnId, mean, standardDeviation, alpha)
          }}
        />
        <TwoSampleZDialog
          open={twoSampleZDialogOpen}
          initialColumn1={numericColumns[0]?.id ?? ''}
          initialColumn2={numericColumns[1]?.id ?? numericColumns[0]?.id ?? ''}
          columns={numericColumns}
          language={language}
          onOpenChange={setTwoSampleZDialogOpen}
          onSubmit={(columnId1, columnId2, sigma1, sigma2, difference, alpha) => {
            void runTwoSampleZAnalysis(columnId1, columnId2, sigma1, sigma2, difference, alpha)
          }}
        />
        <TwoSampleTDialog
          open={twoSampleTDialogOpen}
          initialColumn1={numericColumns[0]?.id ?? ''}
          initialColumn2={numericColumns[1]?.id ?? numericColumns[0]?.id ?? ''}
          columns={numericColumns}
          language={language}
          onOpenChange={setTwoSampleTDialogOpen}
          onSubmit={(columnId1, columnId2, difference, alpha) => {
            void runTwoSampleTAnalysis(columnId1, columnId2, difference, alpha)
          }}
        />
        <PairedTDialog
          open={pairedTDialogOpen}
          initialColumn1={numericColumns[0]?.id ?? ''}
          initialColumn2={numericColumns[1]?.id ?? numericColumns[0]?.id ?? ''}
          columns={numericColumns}
          language={language}
          onOpenChange={setPairedTDialogOpen}
          onSubmit={(columnId1, columnId2, difference, alpha) => {
            void runPairedTAnalysis(columnId1, columnId2, difference, alpha)
          }}
        />
        <OneProportionDialog
          open={oneProportionDialogOpen}
          initialColumn={targetColumn}
          columns={numericColumns}
          language={language}
          onOpenChange={setOneProportionDialogOpen}
          onSubmit={(columnId, hypothesizedProportion, alpha) => {
            void runOneProportionAnalysis(columnId, hypothesizedProportion, alpha)
          }}
        />
        <TwoProportionsDialog
          open={twoProportionsDialogOpen}
          initialColumn1={numericColumns[0]?.id ?? ''}
          initialColumn2={numericColumns[1]?.id ?? numericColumns[0]?.id ?? ''}
          columns={numericColumns}
          language={language}
          onOpenChange={setTwoProportionsDialogOpen}
          onSubmit={(columnId1, columnId2, alpha) => {
            void runTwoProportionsAnalysis(columnId1, columnId2, alpha)
          }}
        />
        <CorrelationDialog
          open={correlationDialogOpen}
          initialColumn1={numericColumns[0]?.id ?? ''}
          initialColumn2={numericColumns[1]?.id ?? numericColumns[0]?.id ?? ''}
          columns={numericColumns}
          language={language}
          onOpenChange={setCorrelationDialogOpen}
          onSubmit={(columnId1, columnId2, alpha) => {
            void runCorrelationAnalysis(columnId1, columnId2, alpha)
          }}
        />
        <NormalKSDialog
          open={normalKSDialogOpen}
          initialColumn={targetColumn}
          columns={numericColumns}
          language={language}
          onOpenChange={setNormalKSDialogOpen}
          onSubmit={(columnId, mean, standardDeviation) => {
            void runNormalKSAnalysis(columnId, mean, standardDeviation)
          }}
        />
        <AndersonDarlingDialog
          open={normalADDialogOpen}
          initialColumn={targetColumn}
          columns={numericColumns}
          language={language}
          onOpenChange={setNormalADDialogOpen}
          onSubmit={(columnId, alpha) => {
            void runNormalADAnalysis(columnId, alpha)
          }}
        />
        <PoissonGoodnessOfFitDialog
          open={poissonGoodnessOfFitDialogOpen}
          initialColumn={targetColumn}
          columns={numericColumns}
          language={language}
          onOpenChange={setPoissonGoodnessOfFitDialogOpen}
          onSubmit={(columnId, alpha, specifiedRate) => {
            void runPoissonGoodnessOfFitAnalysis(columnId, alpha, specifiedRate)
          }}
        />
        <ChiSquareDialog
          open={chiSquareDialogOpen}
          initialColumn1={columns[0]?.id ?? ''}
          initialColumn2={columns[1]?.id ?? columns[0]?.id ?? ''}
          columns={columns}
          rows={rows}
          language={language}
          onOpenChange={setChiSquareDialogOpen}
          onSubmit={(columnId1, columnId2, alpha, mode) => {
            void runChiSquareAnalysis(columnId1, columnId2, alpha, mode)
          }}
        />
        <FisherExactDialog
          open={fisherExactDialogOpen}
          initialColumn1={columns[0]?.id ?? ''}
          initialColumn2={columns[1]?.id ?? columns[0]?.id ?? ''}
          columns={columns}
          language={language}
          onOpenChange={setFisherExactDialogOpen}
          onSubmit={(columnId1, columnId2) => {
            void runFisherExact(columnId1, columnId2)
          }}
        />
        <EquivalenceDialog
          open={equivalenceDialogOpen}
          initialColumn1={targetColumn}
          initialColumn2={columns.find((column) => column.id !== targetColumn)?.id ?? ''}
          columns={numericColumns}
          onOpenChange={setEquivalenceDialogOpen}
          onSubmit={(mode, columnId1, columnId2, referenceMean, lowerBound, upperBound, alpha) => {
            void runEquivalenceTest(
              mode,
              columnId1,
              columnId2,
              referenceMean,
              lowerBound,
              upperBound,
              alpha,
            )
          }}
        />
        <NestedAnovaDialog
          open={nestedAnovaDialogOpen}
          columns={columns}
          onOpenChange={setNestedAnovaDialogOpen}
          onSubmit={(responseId, outerId, nestedId) =>
            void runNestedAnova(responseId, outerId, nestedId)
          }
        />
        <ManovaDialog
          open={manovaDialogOpen}
          columns={columns}
          onOpenChange={setManovaDialogOpen}
          onSubmit={(groupId, responseIds) => void runManova(groupId, responseIds)}
        />
        <AncovaDialog
          open={ancovaDialogOpen}
          columns={columns}
          onOpenChange={setAncovaDialogOpen}
          onSubmit={(responseId, groupId, covariateId) =>
            void runAncova(responseId, groupId, covariateId)
          }
        />
        <OrdinalRegressionDialog
          open={ordinalRegressionDialogOpen}
          columns={columns}
          initialResponse={columns.find((column) => column.type === 'text')?.id ?? ''}
          initialPredictor={numericColumns[0]?.id ?? ''}
          onOpenChange={setOrdinalRegressionDialogOpen}
          onSubmit={(predictorId, outcomeId) => void runOrdinalRegression(predictorId, outcomeId)}
        />
        <GeneralizedRegressionDialog
          open={generalizedRegressionDialogOpen}
          columns={numericColumns}
          initialResponse={targetColumn}
          onOpenChange={setGeneralizedRegressionDialogOpen}
          onSubmit={(mode, responseId, predictorIds, exposureId, alpha) => {
            void runGeneralizedRegressionAnalysis(mode, responseId, predictorIds, exposureId, alpha)
          }}
        />
        <MultivariateDialog
          open={multivariateDialogOpen}
          columns={numericColumns}
          onOpenChange={setMultivariateDialogOpen}
          onSubmit={(mode, selectedIds, componentCount, clusterCount) => {
            void runMultivariateAnalysis(mode, selectedIds, componentCount, clusterCount)
          }}
        />
        <RyanJoinerDialog
          open={ryanJoinerDialogOpen}
          initialColumn={targetColumn}
          columns={numericColumns}
          onOpenChange={setRyanJoinerDialogOpen}
          onSubmit={(columnId, alpha) => {
            void runRyanJoinerAnalysis(columnId, alpha)
          }}
        />
        <ProcessCapabilityDialog
          open={processCapabilityDialogOpen}
          initialColumn={targetColumn}
          columns={numericColumns}
          language={language}
          onOpenChange={setProcessCapabilityDialogOpen}
          onSubmit={(
            columnId,
            lowerSpecLimit,
            upperSpecLimit,
            target,
            subgroupSize,
            distribution,
          ) => {
            void runProcessCapability(
              columnId,
              lowerSpecLimit,
              upperSpecLimit,
              target,
              subgroupSize,
              distribution,
            )
          }}
        />
        <ImrControlChartDialog
          open={imrControlChartDialogOpen}
          initialColumn={targetColumn}
          columns={numericColumns}
          language={language}
          onOpenChange={setImrControlChartDialogOpen}
          onSubmit={(columnId, ruleSet) => {
            void runImrControlChartAnalysis(columnId, ruleSet)
          }}
        />
        <GraphDialog
          open={graphDialogOpen}
          initialColumn={targetColumn}
          numericColumns={numericColumns}
          categoryColumns={categoryColumns}
          language={language}
          onOpenChange={setGraphDialogOpen}
          onSubmit={(selection, addToDashboard) => {
            void runGraphAnalysis(selection, addToDashboard)
          }}
        />
        <SampleDataDialog
          open={sampleDataDialogOpen}
          datasets={sampleDatasets()}
          language={language}
          onOpenChange={setSampleDataDialogOpen}
          onLoad={(dataset) => {
            if (!confirmDiscardAnalysis()) return
            replaceData(dataset.columns, dataset.rows)
            setProjectName(dataset.name)
            setSession(null)
            setToast(`Loaded sample dataset: ${dataset.name}`)
          }}
        />
        <DecisionGuideDialog open={decisionGuideOpen} onOpenChange={setDecisionGuideOpen} />
        <MacroDialog
          open={macroDialogOpen}
          recording={isRecordingMacro}
          pending={macroPending}
          actionCount={macroRecording.length}
          macros={macros}
          onOpenChange={setMacroDialogOpen}
          onStart={startMacro}
          onStop={() => void stopMacro()}
          onRun={runMacro}
          onDelete={async (id) => {
            setMacroPending(true)
            try {
              setMacros(await deleteMacro(id))
            } catch {
              setToast('Could not delete the macro locally. Reload and try again.')
            } finally {
              setMacroPending(false)
            }
          }}
          onExportRecording={() => {
            const draft: MacroRecording = {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              name: macroName,
              createdAt: new Date().toISOString(),
              actions: macroRecording,
            }
            downloadFile(
              JSON.stringify(draft, null, 2),
              'meanstat-macro-recovery.json',
              'application/json',
            )
          }}
          onImport={async (file) => {
            setMacroPending(true)
            try {
              const parsed: unknown = JSON.parse(await file.text())
              if (!isMacroRecording(parsed)) throw new Error('Invalid macro recording.')
              const imported = {
                ...parsed,
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              }
              setMacros(await addMacro(imported))
              setToast(`Macro imported: ${imported.name}`)
            } catch {
              setToast('Could not import the macro. Check the file and local storage.')
            } finally {
              setMacroPending(false)
            }
          }}
        />
        {reportBuilderRequested && (
          <DialogChunkBoundary language={language}>
            <LazyReportBuilderDialog
              open={reportBuilderOpen}
              appName="MeanStat"
              sections={reportSections}
              activeSectionId={activeSessionId}
              settings={reportSettings}
              onSettingsChange={setReportSettings}
              onOpenChange={setReportBuilderOpen}
            />
          </DialogChunkBoundary>
        )}
        <DashboardDialog
          open={dashboardOpen}
          graphs={dashboardGraphSources}
          blocks={dashboardBlocks}
          language={language}
          theme={theme}
          onBlocksChange={setDashboardBlocks}
          onOpenChange={setDashboardOpen}
          onCreateGraph={() => setGraphDialogOpen(true)}
          columns={columns}
          rows={rows}
        />
        {qualityStudioRequested && (
          <DialogChunkBoundary language={language}>
            <LazyQualityStudioDialog
              open={qualityStudioOpen}
              language={language}
              theme={theme}
              onOpenChange={setQualityStudioOpen}
            />
          </DialogChunkBoundary>
        )}
        <AcceptanceSamplingDialog
          open={acceptanceSamplingDialogOpen}
          language={language}
          theme={theme}
          onOpenChange={setAcceptanceSamplingDialogOpen}
        />
        <GageRrDialog
          open={gageRrDialogOpen}
          initialPartColumn={categoryColumns[0]?.id ?? ''}
          initialOperatorColumn={categoryColumns[1]?.id ?? categoryColumns[0]?.id ?? ''}
          initialSpecimenColumn={categoryColumns[2]?.id ?? ''}
          numericColumns={numericColumns}
          categoryColumns={categoryColumns}
          language={language}
          onOpenChange={setGageRrDialogOpen}
          onSubmit={(request) => void runGageRrAnalysis(request)}
        />
        <GageStudyDialog
          open={gageStudyDialogOpen}
          numericColumns={numericColumns}
          categoryColumns={categoryColumns}
          language={language}
          onOpenChange={setGageStudyDialogOpen}
          onSubmit={(request) => void runGageStudy(request)}
        />
        <SubgroupControlChartDialog
          open={subgroupControlChartDialogOpen}
          initialGroupColumn={categoryColumns[0]?.id ?? ''}
          initialMeasurementColumn={numericColumns[0]?.id ?? ''}
          categoryColumns={categoryColumns}
          numericColumns={numericColumns}
          language={language}
          onOpenChange={setSubgroupControlChartDialogOpen}
          onSubmit={(kind, groupColumnId, measurementColumnId) => {
            void runSubgroupControlChartAnalysis(kind, groupColumnId, measurementColumnId)
          }}
        />
        <AdvancedControlChartDialog
          open={advancedControlChartDialogOpen}
          columns={numericColumns}
          initialColumn={targetColumn}
          language={language}
          onOpenChange={setAdvancedControlChartDialogOpen}
          onSubmit={(request) => void runAdvancedControlChart(request)}
        />
        <AttributeAgreementDialog
          open={attributeAgreementDialogOpen}
          columns={columns}
          language={language}
          onOpenChange={setAttributeAgreementDialogOpen}
          onSubmit={(request) => void runAttributeAgreement(request)}
        />
        <ChiSquareGoodnessOfFitDialog
          open={chiSquareGoodnessOfFitDialogOpen}
          initialColumn={categoryColumns[0]?.id ?? columns[0]?.id ?? ''}
          columns={columns}
          rows={rows}
          language={language}
          onOpenChange={setChiSquareGoodnessOfFitDialogOpen}
          onSubmit={(columnId, alpha, probabilities) => {
            void runChiSquareGoodnessOfFit(columnId, alpha, probabilities)
          }}
        />
        <CompareVariancesDialog
          open={varianceDialogOpen}
          initialColumn1={numericColumns[0]?.id ?? ''}
          initialColumn2={numericColumns[1]?.id ?? numericColumns[0]?.id ?? ''}
          columns={numericColumns}
          language={language}
          onOpenChange={setVarianceDialogOpen}
          onSubmit={(columnId1, columnId2, alpha) => {
            void runVarianceComparison(columnId1, columnId2, alpha)
          }}
        />
        <OneWayAnovaDialog
          open={oneWayAnovaDialogOpen}
          initialMeasurementColumn={numericColumns[0]?.id ?? ''}
          initialGroupColumn={
            categoryColumns[0]?.id ?? columns.find((column) => column.type !== 'numeric')?.id ?? ''
          }
          numericColumns={numericColumns}
          categoryColumns={columns.filter((column) => column.type !== 'numeric')}
          language={language}
          onOpenChange={setOneWayAnovaDialogOpen}
          onSubmit={(measurementColumnId, groupColumnId, alpha) => {
            void runOneWayAnova(measurementColumnId, groupColumnId, alpha)
          }}
        />
        <GeneralLinearModelDialog
          open={generalLinearModelDialogOpen}
          columns={columns}
          language={language}
          onOpenChange={setGeneralLinearModelDialogOpen}
          onSubmit={(responseId, factor1Id, factor2Id, covariateId, alpha) =>
            void runGeneralLinearModel(responseId, factor1Id, factor2Id, covariateId, alpha)
          }
        />
        <TwoWayAnovaDialog
          open={twoWayAnovaDialogOpen}
          numericColumns={numericColumns}
          factorColumns={categoryColumns}
          initialResponseColumn={numericColumns[0]?.id ?? ''}
          initialFactor1Column={categoryColumns[0]?.id ?? ''}
          initialFactor2Column={categoryColumns[1]?.id ?? categoryColumns[0]?.id ?? ''}
          language={language}
          onOpenChange={setTwoWayAnovaDialogOpen}
          onSubmit={(responseColumnId, factor1ColumnId, factor2ColumnId, alpha) => {
            void runTwoWayAnova(responseColumnId, factor1ColumnId, factor2ColumnId, alpha)
          }}
        />
        <LinearRegressionDialog
          open={linearRegressionDialogOpen}
          numericColumns={numericColumns}
          categoricalColumns={columns.filter((column) => column.type === 'text')}
          initialResponseColumn={numericColumns[0]?.id ?? ''}
          initialPredictorIds={numericColumns.slice(1, 4).map((column) => column.id)}
          language={language}
          onOpenChange={setLinearRegressionDialogOpen}
          onSubmit={(responseColumnId, predictorColumnIds, alpha, modelOptions) => {
            void runLinearRegression(responseColumnId, predictorColumnIds, alpha, modelOptions)
          }}
        />
        <CoxRegressionDialog
          open={coxRegressionDialogOpen}
          columns={columns}
          initialTimeColumn={numericColumns[0]?.id ?? ''}
          initialStatusColumn={numericColumns[1]?.id ?? ''}
          onOpenChange={setCoxRegressionDialogOpen}
          onSubmit={(timeColumnId, statusColumnId, predictorIds, alpha) => {
            void runCoxRegression(timeColumnId, statusColumnId, predictorIds, alpha)
          }}
        />
        <SurvivalDialog
          open={survivalDialogOpen}
          numericColumns={numericColumns}
          categoryColumns={columns.filter((column) => column.type === 'text')}
          initialTimeColumn={numericColumns[0]?.id ?? ''}
          initialStatusColumn={numericColumns[1]?.id ?? ''}
          initialGroupColumn={columns.find((column) => column.type === 'text')?.id ?? ''}
          language={language}
          onOpenChange={setSurvivalDialogOpen}
          onSubmit={(timeColumnId, statusColumnId, groupColumnId, alpha, mode) => {
            void runSurvivalAnalysis(timeColumnId, statusColumnId, groupColumnId, alpha, mode)
          }}
        />
        <TimeSeriesDialog
          open={timeSeriesDialogOpen}
          columns={numericColumns}
          initialColumn={numericColumns[0]?.id ?? ''}
          language={language}
          onOpenChange={setTimeSeriesDialogOpen}
          onSubmit={(columnId, options) => void runTimeSeriesAnalysis(columnId, options)}
        />
        <PowerDialog
          open={powerDialogOpen}
          language={language}
          onOpenChange={setPowerDialogOpen}
          onSubmit={(request) => void runPowerAnalysis(request)}
        />
        {innovationPortfolioRequested && (
          <DialogChunkBoundary language={language}>
            <LazyInnovationPortfolioDialog
              open={innovationPortfolioOpen}
              onOpenChange={setInnovationPortfolioOpen}
            />
          </DialogChunkBoundary>
        )}
        {innovationWorkbenchRequested && (
          <DialogChunkBoundary language={language}>
            <LazyInnovationWorkbenchDialog
              open={innovationWorkbenchOpen}
              onOpenChange={setInnovationWorkbenchOpen}
            />
          </DialogChunkBoundary>
        )}
        {stickyBoardRequested && (
          <DialogChunkBoundary language={language}>
            <LazyStickyBoardDialog open={stickyBoardOpen} onOpenChange={setStickyBoardOpen} />
          </DialogChunkBoundary>
        )}
        <FlowchartEditor
          open={flowchartEditorOpen}
          language={language}
          onOpenChange={setFlowchartEditorOpen}
          initialTemplate={flowchartInitialTemplate}
        />
        <ResponseSurfaceDialog
          open={responseSurfaceDialogOpen}
          columns={columns}
          onOpenChange={setResponseSurfaceDialogOpen}
          onSubmit={(x1Id, x2Id, responseId) => void runResponseSurface(x1Id, x2Id, responseId)}
        />
        <TwoLevelFactorialDialog
          open={twoLevelFactorialDialogOpen}
          columns={columns}
          language={language}
          onOpenChange={setTwoLevelFactorialDialogOpen}
          onSubmit={(request) => void runTwoLevelFactorial(request)}
        />
        <NonparametricDialog
          open={nonparametricDialogOpen}
          numericColumns={numericColumns}
          groupColumns={categoryColumns}
          initialColumn1={numericColumns[0]?.id ?? ''}
          initialColumn2={numericColumns[1]?.id ?? numericColumns[0]?.id ?? ''}
          initialGroupColumn={categoryColumns[0]?.id ?? ''}
          language={language}
          onOpenChange={setNonparametricDialogOpen}
          onSubmit={(request) => void runNonparametricAnalysis(request)}
        />
        <ResamplingDialog
          open={resamplingDialogOpen}
          columns={numericColumns}
          initialColumn1={numericColumns[0]?.id ?? ''}
          initialColumn2={numericColumns[1]?.id ?? numericColumns[0]?.id ?? ''}
          language={language}
          onOpenChange={setResamplingDialogOpen}
          onSubmit={(request) => void runResamplingAnalysis(request)}
        />
        <OneSamplePoissonRateDialog
          open={oneSamplePoissonDialogOpen}
          initialColumn={targetColumn}
          columns={numericColumns}
          language={language}
          onOpenChange={setOneSamplePoissonDialogOpen}
          onSubmit={(columnId, exposurePerObservation, hypothesizedRate, alpha) => {
            void runOneSamplePoissonAnalysis(
              columnId,
              exposurePerObservation,
              hypothesizedRate,
              alpha,
            )
          }}
        />
        <TwoSamplePoissonRateDialog
          open={twoSamplePoissonDialogOpen}
          initialColumn1={numericColumns[0]?.id ?? ''}
          initialColumn2={numericColumns[1]?.id ?? numericColumns[0]?.id ?? ''}
          columns={numericColumns}
          language={language}
          onOpenChange={setTwoSamplePoissonDialogOpen}
          onSubmit={(columnId1, exposure1, columnId2, exposure2, alpha) => {
            void runTwoSamplePoissonAnalysis(columnId1, exposure1, columnId2, exposure2, alpha)
          }}
        />
        <DataOperationsDialog
          open={dataOperationsDialogOpen}
          columns={columns}
          rows={rows}
          worksheets={operationWorksheets}
          initialColumn={targetColumn}
          language={language}
          onOpenChange={setDataOperationsDialogOpen}
          onSubmit={applyDataOperation}
        />
        <MissingDataDialog
          open={missingDataDialogOpen}
          columns={columns}
          rows={rows}
          onOpenChange={setMissingDataDialogOpen}
          onImpute={(columnId, values) => {
            replaceColumnValues(columnId, values)
            recordMacroAction({ type: 'replace-column-values', columnId, values })
            setToast('Missing values were imputed and the workbook was updated.')
          }}
          onImputeBatch={(updates, skipped) => {
            replaceColumnValuesBatch(updates)
            recordMacroAction({ type: 'replace-column-values-batch', updates })
            setToast(
              skipped.length
                ? `${updates.length} columns updated; ${skipped.length} incompatible columns skipped.`
                : `${updates.length} missing-data columns updated.`,
            )
          }}
        />
        <ColumnFormulaDialog
          open={columnFormulaDialogOpen}
          columns={columns}
          rows={rows}
          language={language}
          onOpenChange={setColumnFormulaDialogOpen}
          onSubmit={addCalculatedColumn}
        />
      </Fragment>
      <Dialog.Root
        open={appDialog !== null}
        onOpenChange={(open) => {
          if (!open) setAppDialog(null)
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content app-dialog">
            <Dialog.Title className="app-dialog-title">
              {appDialog === 'settings'
                ? language === 'sv'
                  ? 'Inställningar'
                  : 'Settings'
                : appDialog === 'about'
                  ? language === 'sv'
                    ? 'Om MeanStat'
                    : 'About MeanStat'
                  : language === 'sv'
                    ? 'Analysstatus'
                    : 'Analysis status'}
            </Dialog.Title>
            <Dialog.Description className="app-dialog-description">
              {appDialog === 'settings'
                ? language === 'sv'
                  ? 'Välj språk och utseende för arbetsytan.'
                  : 'Choose the workspace language and appearance.'
                : appDialog === 'about'
                  ? language === 'sv'
                    ? 'MeanStat är en fristående statistisk arbetsbok.'
                    : 'MeanStat is an independent statistical workbook.'
                  : language === 'sv'
                    ? 'Översikt över verktyg och verifieringsstatus.'
                    : 'Overview of available tools and verification status.'}
            </Dialog.Description>
            <Dialog.Close asChild>
              <button
                className="icon-button app-dialog-close"
                type="button"
                aria-label={language === 'sv' ? 'Stäng dialog' : 'Close dialog'}
              >
                <X size={15} />
              </button>
            </Dialog.Close>
            {appDialog === 'settings' ? (
              <div className="app-settings">
                <fieldset className="app-setting-group">
                  <legend>{language === 'sv' ? 'Utseende' : 'Appearance'}</legend>
                  <div className="app-setting-options" role="group">
                    <button
                      className="app-setting-option"
                      type="button"
                      aria-pressed={theme === 'light'}
                      onClick={() => setTheme('light')}
                    >
                      <span
                        className="app-setting-preview app-setting-preview-light"
                        aria-hidden="true"
                      >
                        <span />
                        <span />
                        <span />
                      </span>
                      <span className="app-setting-label">
                        <Sun size={16} />
                        <strong>{language === 'sv' ? 'Ljust' : 'Light'}</strong>
                        {theme === 'light' && <Check size={14} />}
                      </span>
                    </button>
                    <button
                      className="app-setting-option"
                      type="button"
                      aria-pressed={theme === 'dark'}
                      onClick={() => setTheme('dark')}
                    >
                      <span
                        className="app-setting-preview app-setting-preview-dark"
                        aria-hidden="true"
                      >
                        <span />
                        <span />
                        <span />
                      </span>
                      <span className="app-setting-label">
                        <Moon size={16} />
                        <strong>{language === 'sv' ? 'Mörkt' : 'Dark'}</strong>
                        {theme === 'dark' && <Check size={14} />}
                      </span>
                    </button>
                  </div>
                </fieldset>
                <LocalBackupPanel
                  getWorkbook={() => workbookDocument(useWorkbookStore.getState())}
                  workbookAvailable={!workbookLoadFailed}
                  onRestoreStart={() => {
                    restoreInProgressRef.current = true
                  }}
                  onRestoreFailure={() => {
                    restoreInProgressRef.current = false
                  }}
                />
              </div>
            ) : appDialog === 'about' ? (
              <p className="app-dialog-copy">
                {language === 'sv'
                  ? 'MeanStat erbjuder ett virtuellt arbetsblad och lokala verktyg för statistik, diagram och kvalitetsanalys. Resultat markeras som ej verifierade tills de jämförts med dokumenterade referensvärden.'
                  : 'MeanStat provides a virtual worksheet and local tools for statistics, graphs, and quality analysis. Results remain unverified until compared with documented reference values.'}
              </p>
            ) : (
              <div className="app-dialog-copy">
                <p>
                  {language === 'sv'
                    ? `${menuContent.statistics.length + 1} statistikkommandon, ${menuContent.graphs.length} diagramverktyg och ${menuContent.quality.length} kvalitetsverktyg finns i menyerna.`
                    : `${menuContent.statistics.length + 1} statistical commands, ${menuContent.graphs.length} graph tools, and ${menuContent.quality.length} quality tools are available in the menus.`}
                </p>
                <p>
                  Analysis results identify when independent reference verification is missing. A
                  working dialog does not by itself imply numerical verification.
                </p>
                <p>
                  Reference fixtures cover only the cases and outputs listed, not all inputs or
                  assumptions.
                </p>
                <div className="verification-registry" aria-label="Verification registry">
                  {verificationRecords().map((record) => (
                    <div className="verification-registry-row" key={record.methodId}>
                      <strong>{record.methodName}</strong>
                      <span>
                        {record.status === 'externally-verified'
                          ? 'Reference fixture passed'
                          : record.status === 'fixture'
                            ? 'Fixture tested'
                            : 'Unverified'}
                      </span>
                      <small>
                        {record.fixtureCount} fixture(s) · {record.source.join(', ')}
                        {record.tolerance && ` · Tolerance: ${record.tolerance}`}
                      </small>
                      <small>{record.note}</small>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {toast && (
        <div className="toast" role="status">
          {toast}
          <button
            className="icon-button"
            type="button"
            aria-label="Close"
            onClick={() => setToast('')}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
}

export default App
