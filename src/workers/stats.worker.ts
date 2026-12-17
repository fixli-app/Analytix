import { expose } from 'comlink'
import { describe } from '../stats/descriptive'
import { correlation } from '../stats/correlation'
import { compareVariances } from '../stats/compareVariances'
import { chiSquareIndependence } from '../stats/chiSquare'
import {
  chiSquareGoodnessOfFit,
  chiSquareUniformGoodnessOfFit,
} from '../stats/chiSquareGoodnessOfFit'
import { fisherExactTwoSided } from '../stats/fisherExact'
import { oneSampleT } from '../stats/oneSampleT'
import { oneProportion } from '../stats/oneProportion'
import { oneSamplePoissonRate } from '../stats/oneSamplePoissonRate'
import { oneSampleZ } from '../stats/oneSampleZ'
import { normalKolmogorovSmirnov } from '../stats/normalKs'
import { twoSampleZ } from '../stats/twoSampleZ'
import { pairedT } from '../stats/pairedT'
import { standardize } from '../stats/transform'
import { twoSampleT } from '../stats/twoSampleT'
import { twoProportions } from '../stats/twoProportions'
import { twoSamplePoissonRate } from '../stats/twoSamplePoissonRate'
import {
  normalProcessCapability,
  subgroupProcessCapability,
  nonNormalProcessCapability,
} from '../stats/processCapability'
import { binomialProcessCapability, poissonProcessCapability } from '../stats/attributeCapability'
import { imrControlChart } from '../stats/imrControlChart'
import { buildGraph } from '../charts/graphData'
import { crossedGageRr, destructiveGageRr } from '../quality/gageRr'
import { expandedGageRr } from '../quality/expandedGageRr'
import { subgroupControlChart } from '../quality/subgroupControlChart'
import { normalAndersonDarling } from '../stats/normalAndersonDarling'
import { poissonGoodnessOfFit } from '../stats/poissonGoodnessOfFit'
import { oneWayAnova } from '../stats/oneWayAnova'
import {
  friedman,
  kruskalWallis,
  mannWhitney,
  moodMedian,
  runsTest,
  signTest,
  wilcoxonSignedRank,
  exactMannWhitney,
} from '../stats/nonparametric'
import { bootstrapInterval, permutationDifference } from '../stats/resampling'
import { analyzeTwoLevelFactorial } from '../doe/twoLevelFactorial'
import { createFractionalFactorial } from '../doe/fractionalFactorial'
import { analyzeFractionalFactorial } from '../doe/fractionalFactorialAnalysis'
import {
  createBoxBehnken,
  createCentralComposite,
  createSimplexLattice,
  createTaguchiArray,
} from '../doe/advancedDesigns'
import { multiResponseDesirability, taguchiSignalToNoise } from '../doe/taguchiResponse'
import { twoWayAnova } from '../stats/twoWayAnova'
import { linearRegression } from '../stats/linearRegression'
import { generalLinearModel } from '../stats/generalLinearModel'
import { bestSubsetRegression, multipleLinearRegression } from '../stats/regressionModel'
import { boxCoxTransform } from '../stats/transform'
import { regressionDiagnostics } from '../stats/regressionDiagnostics'
import { kaplanMeier } from '../stats/survival'
import { parametricSurvival } from '../stats/parametricSurvival'
import { analyzeTimeSeries } from '../stats/timeSeries'
import {
  crossCorrelation,
  generalizedArimaForecast,
  seasonalDecomposition,
} from '../stats/advancedTimeSeries'
import { powerAndSampleSize } from '../stats/power'
import {
  gageLinearityAndBias,
  gageRunChart,
  nestedGageRr,
  type1GageStudy,
} from '../quality/gageStudy'
import {
  attributeControlChart,
  cusumControlChart,
  ewmaControlChart,
  zoneControlChart,
  zMrControlChart,
} from '../quality/advancedControlCharts'
import { analyzeAttributeAgreement } from '../quality/attributeAgreement'
import { ryanJoiner } from '../stats/ryanJoiner'
import { oneSampleEquivalence, twoSampleEquivalence, pairedEquivalence } from '../stats/equivalence'
import { logisticRegression } from '../stats/logisticRegression'
import { poissonRegression } from '../stats/poissonRegression'
import { principalComponentAnalysis, kMeans } from '../stats/multivariate'
import { contingencyTable } from '../stats/contingencyTables'
import {
  cronbachAlpha,
  factorAnalysis,
  hierarchicalClustering,
  linearDiscriminantAnalysis,
} from '../stats/multivariateExtended'
import { coxProportionalHazards } from '../stats/coxRegression'
import {
  acceleratedLognormalLife,
  censoringSummary,
  multiGroupLogRank,
} from '../stats/survivalExtended'
import { fitSecondOrderResponseSurface } from '../doe/responseSurface'
import { ordinalLogisticRegression } from '../stats/ordinalRegression'
import { manova } from '../stats/manova'
import { nestedAnova } from '../stats/nestedAnova'
import { ancova } from '../stats/ancova'

const api = {
  describe,
  correlation,
  compareVariances,
  chiSquareIndependence,
  chiSquareGoodnessOfFit,
  chiSquareUniformGoodnessOfFit,
  fisherExactTwoSided,
  oneProportion,
  oneSamplePoissonRate,
  oneSampleZ,
  normalKolmogorovSmirnov,
  twoSampleZ,
  oneSampleT,
  pairedT,
  standardize,
  twoSampleT,
  twoProportions,
  twoSamplePoissonRate,
  normalProcessCapability,
  subgroupProcessCapability,
  nonNormalProcessCapability,
  binomialProcessCapability,
  poissonProcessCapability,
  imrControlChart,
  buildGraph,
  crossedGageRr,
  destructiveGageRr,
  expandedGageRr,
  subgroupControlChart,
  normalAndersonDarling,
  poissonGoodnessOfFit,
  oneWayAnova,
  mannWhitney,
  kruskalWallis,
  signTest,
  runsTest,
  wilcoxonSignedRank,
  moodMedian,
  friedman,
  bootstrapInterval,
  permutationDifference,
  analyzeTwoLevelFactorial,
  createFractionalFactorial,
  analyzeFractionalFactorial,
  createBoxBehnken,
  createCentralComposite,
  createSimplexLattice,
  createTaguchiArray,
  multiResponseDesirability,
  taguchiSignalToNoise,
  twoWayAnova,
  generalLinearModel,
  linearRegression,
  bestSubsetRegression,
  boxCoxTransform,
  regressionDiagnostics,
  multipleLinearRegression,
  kaplanMeier,
  parametricSurvival,
  crossCorrelation,
  generalizedArimaForecast,
  seasonalDecomposition,
  analyzeTimeSeries,
  powerAndSampleSize,
  type1GageStudy,
  gageLinearityAndBias,
  gageRunChart,
  nestedGageRr,
  attributeControlChart,
  cusumControlChart,
  ewmaControlChart,
  zMrControlChart,
  zoneControlChart,
  analyzeAttributeAgreement,
  oneSampleEquivalence,
  twoSampleEquivalence,
  pairedEquivalence,
  logisticRegression,
  poissonRegression,
  principalComponentAnalysis,
  kMeans,
  contingencyTable,
  cronbachAlpha,
  factorAnalysis,
  hierarchicalClustering,
  linearDiscriminantAnalysis,
  coxProportionalHazards,
  acceleratedLognormalLife,
  censoringSummary,
  multiGroupLogRank,
  fitSecondOrderResponseSurface,
  ordinalLogisticRegression,
  ancova,
  manova,
  nestedAnova,
  ryanJoiner,
  exactMannWhitney,
}

export type StatsWorker = typeof api

expose(api)
