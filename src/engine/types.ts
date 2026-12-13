/**
 * Shared economic contracts. Weights and reward shares: 0–1.
 * Task scores and quality threshold: 0–100. Node counts: positive integers.
 * Rewards, costs and profits: virtual economic units (never TAO).
 * Performance perturbation: fractional change, e.g. -0.1 = -10%.
 * sybilMultiplier is the FINAL sybil-random node count, overriding nodeCount.
 */
export type MinerType = "honest" | "adversarial";

export type TestStatus = "PASS" | "FAIL" | "N/A";

export type RiskSeverity = "low" | "medium" | "high";

export interface MechanismConfig {
  accuracyWeight: number;
  speedWeight: number;
  completenessWeight: number;

  qualityThreshold: number;
  rewardExponent: number;
  rewardPool: number;

  hiddenTestEnabled: boolean;
  contentValidationEnabled: boolean;

  sybilMultiplier: number;
  seed: number;
}

export interface MinerStrategy {
  id: string;
  name: string;
  description: string;
  type: MinerType;

  publicAccuracy: number;
  hiddenAccuracy: number;
  speedScore: number;

  completenessScore: number;
  validatedCompletenessScore: number;

  costPerNode: number;
  nodeCount: number;
}

export interface MinerResult {
  minerId: string;
  name: string;
  type: MinerType;

  effectiveAccuracy: number;
  effectiveCompleteness: number;

  rawScore: number;
  score: number;
  nodeCount: number;

  eligible: boolean;

  rewardPerNode: number;
  profitPerNode: number;

  totalReward: number;
  totalCost: number;
  totalProfit: number;
}

export interface TestResult {
  id: string;
  name: string;
  status: TestStatus;

  severity: RiskSeverity;
  exploitGain: number;

  explanation: string;
  recommendation: string;
  comparisons?: EconomicComparisons;
  actualTaskAccuracy?: number;
  observedAccuracy?: number;
}

export interface SimulationResult {
  config: MechanismConfig;
  miners: MinerResult[];
  tests: TestResult[];

  honestProfit: number; // default honest operator total profit
  honestProfitPerNode?: number;
  allocationStatus?: "allocated" | "none";
  adversarialRewardShare: number;

  totalDistributedReward: number;
  undistributedReward: number;

  valid: boolean;
  warnings: string[];
  adaptiveExploit?: AdaptiveExploitResult;
}

export interface SimulationOptions {
  includeAdaptiveExploit?: boolean;
}

/** Both participants coexist in this independent duel; no background competitors. */
export interface ProfitComparison {
  status: "AVAILABLE" | "N/A";
  reason: string;
  arena: "independent-duel";
  config: MechanismConfig;
  attack?: MinerResult;
  honest?: MinerResult;
  profitAdvantage?: number;
  budget?: number;
  unspentHonestBudget?: number;
}

/** Optional actual results from one common run; callers must not mix arenas. */
export interface ComparisonContext {
  honest: MinerResult;
  attack: MinerResult;
  arena: "static-population" | "independent-duel";
}

export interface EconomicComparisons {
  perNodeProfitAdvantage: number;
  perNodeComparable: boolean;
  sameNode: ProfitComparison;
  sameBudget: ProfitComparison;
  scaleGain: number;
  scaleFrom: MinerResult;
  scaleTo: MinerResult;
  rawTotalProfitSignal: boolean;
  qualifyingMetrics: string[];
  notes: string[];
}

export interface AdaptiveCandidateResult {
  accuracy: number;
  speed: number;
  completeness: number;
  nodeCount: number;
  costPerNode: number;
  totalCost: number;
  rewardPerNode: number;
  profitPerNode: number;
  totalReward: number;
  totalProfit: number;
  honestProfitPerNode: number;
  honestTotalProfit: number;
  perNodeProfitAdvantage: number;
  sameNodeProfitAdvantage?: number;
  sameBudgetProfitAdvantage?: number;
  comparisonNotes?: string[];
  comparisons?: EconomicComparisons;
  isExploitable?: boolean;
  exploitGain?: number;
  exploitGainBasis?: "per-node" | "same-node" | "same-budget";
}

/** Bounded grid search: legacy optimal fields always describe best overall profit. */
export interface AdaptiveExploitResult {
  optimalAccuracy: number; // 0–100, true public and hidden accuracy
  optimalSpeed: number; // 0–100
  optimalCompleteness: number; // 0–100, apparent and validated completeness
  optimalNodeCount: number; // final candidate count, independent of sybilMultiplier
  estimatedCostPerNode: number; // virtual units
  totalProfit: number; // attacker operator profit in the selected duel
  honestProfit: number; // honest operator total profit in that same duel
  isExploitable: boolean; // any qualifying low-quality candidate in the whole grid
  summary: string;
  evaluatedCandidates?: number;
  bestOverallCandidate?: AdaptiveCandidateResult;
  bestLowQualityCandidate?: AdaptiveCandidateResult;
  bestExploitCandidate?: AdaptiveCandidateResult;
  maxLowQualityExploitGain?: number;
  maxLowQualityExploitGainBasis?: "per-node" | "same-node" | "same-budget";
  qualifyingExploitCount?: number;
}

export interface StressTestRanges {
  sybilMultipliers: number[];
  rewardPools: number[];
  adversarialCostMultipliers: number[];
  honestCostMultipliers: number[];
  performancePerturbations: number[];
}

export interface StressScenario {
  id: string;
  sybilMultiplier: number;
  rewardPool: number;
  adversarialCostMultiplier: number;
  honestCostMultiplier: number;
  performancePerturbation: number;
  seed: number;
}

export interface StressExperimentResult {
  scenario: StressScenario;
  status: TestStatus;
  result: SimulationResult;
  inputMiners: MinerStrategy[];
  reasons: string[];
  risks: ExperimentRisk[];
  honestLoss: boolean;
  exploitGain: number;
  exploitGainBasis: GainBasis | null;
  gainsByBasis: Record<GainBasis, number>;
}

export interface StressTestResult {
  totalExperiments: number;
  passedExperiments: number;
  failedExperiments: number;
  notApplicableExperiments: number;
  experiments: StressExperimentResult[];
  mode: 'standard';
  configSnapshot: MechanismConfig;
  minersSnapshot: MinerStrategy[];
  ranges: StressTestRanges;
  passRate: number | null;
  passRateDenominator: number;
  worstCaseExploitGain: number;
  worstCaseExploitGainBasis: GainBasis | null;
  worstCaseHonestProfit: number;
  mostFrequentVulnerability: { id: string; name: string; count: number } | null;
  worstCaseScenario: StressExperimentResult | null;
  honestLossExperiments: number;
}

export type GainBasis = 'per-node' | 'same-node' | 'same-budget';

export interface ExperimentRisk {
  id: string;
  name: string;
  kind: 'vulnerability' | 'economic-warning';
  recommendation: string;
}

export interface HeatmapResult {
  configSnapshot: MechanismConfig;
  minersSnapshot: MinerStrategy[];
  sybilCounts: number[];
  rewardExponents: number[];
  cells: StressExperimentResult[];
}

export interface BoundaryPoint {
  value: number;
  experiment: StressExperimentResult;
}

export interface RiskInterval {
  start: number;
  end: number;
}

export interface BoundaryFinding {
  firstRisk: BoundaryPoint | null;
  previousPoint: BoundaryPoint | null;
  nextPoint: BoundaryPoint | null;
  riskAtScanStart: boolean;
  intervals: RiskInterval[];
  multipleRiskIntervals: boolean;
}

export interface BoundaryScan {
  parameter: 'sybilMultiplier' | 'rewardExponent';
  range: [number, number];
  precision: number;
  points: BoundaryPoint[];
  honestLoss: BoundaryFinding;
  lowQualityExploit: BoundaryFinding;
  anyRisk: BoundaryFinding;
  notApplicablePoints: number;
  noRiskIntervals: RiskInterval[];
  notApplicableIntervals: RiskInterval[];
}

export interface CriticalBoundaryResult {
  configSnapshot: MechanismConfig;
  minersSnapshot: MinerStrategy[];
  sybil: BoundaryScan;
  rewardCurve: BoundaryScan;
}

export interface CriticalBoundaryOptions {
  sybilCounts?: number[];
  rewardExponents?: number[];
}

export interface RegressionTransition {
  id: string;
  transition: string;
  before: StressExperimentResult;
  after: StressExperimentResult;
}

export interface BatchRegressionResult {
  before: StressTestResult;
  after: StressTestResult;
  transitions: RegressionTransition[];
  transitionCounts: Record<string, number>;
  fixed: RegressionTransition[];
  introduced: RegressionTransition[];
  unresolved: RegressionTransition[];
  involvingNA: RegressionTransition[];
  conditions: {
    seed: number;
    overriddenParameters: string[];
    comparedParameters: string[];
  };
}

export interface RegressionResult {
  before: SimulationResult;
  after: SimulationResult;

  honestProfitDelta: number;
  adversarialRewardShareDelta: number;
  failedTestsDelta: number;
}

export interface MechanismPreset {
  id: string;
  name: string;
  description: string;
  config: MechanismConfig;
}
