import type {
  ExperimentRisk, GainBasis, MechanismConfig, MinerStrategy, StressExperimentResult,
  StressScenario, StressTestRanges, StressTestResult, TestResult,
} from './types.js';
import { createDefaultStressTestRanges } from '../data/presets.js';
import { runSimulation } from './simulation.js';
import { PROFIT_TOLERANCE, requireRange, validateInputs, validateMechanism } from './validation.js';

const BASES: GainBasis[] = ['per-node', 'same-node', 'same-budget'];
const SCORE_FIELDS = ['publicAccuracy', 'hiddenAccuracy', 'speedScore', 'completenessScore', 'validatedCompletenessScore'] as const;

/** Ordered, unique, finite dimensions; reject malformed ranges rather than silently dropping runs. */
export function validateScanValues(values: number[], minimum: number, maximum: number, name: string, integer: boolean = false): void {
  if (!Array.isArray(values) || values.length === 0 || new Set(values).size !== values.length) {
    throw new RangeError(`${name} must be a nonempty unique list.`);
  }
  for (const value of values) {
    requireRange(value, minimum, maximum, name);
    if (integer && !Number.isSafeInteger(value)) throw new RangeError(`${name} must contain integers.`);
  }
}

/** IDs depend only on the environmental conditions, enabling matched regression joins. */
export function generateStressScenarios(config: MechanismConfig, ranges: StressTestRanges = createDefaultStressTestRanges()): StressScenario[] {
  validateMechanism(config);
  validateScanValues(ranges.sybilMultipliers, 1, 20, 'Sybil nodes', true);
  validateScanValues(ranges.rewardPools, 100, 5000, 'Reward pools');
  validateScanValues(ranges.adversarialCostMultipliers, 0, 100, 'Adversarial cost multipliers');
  validateScanValues(ranges.honestCostMultipliers, 0, 100, 'Honest cost multipliers');
  validateScanValues(ranges.performancePerturbations, -1, 1, 'Performance perturbations');
  const count = Object.values(ranges).reduce((product: number, values: number[]): number => product * values.length, 1);
  if (count > 10000) throw new RangeError('Stress grid exceeds the 10000-experiment client policy limit.');
  const scenarios: StressScenario[] = [];
  for (const sybilMultiplier of ranges.sybilMultipliers)
    for (const rewardPool of ranges.rewardPools)
      for (const adversarialCostMultiplier of ranges.adversarialCostMultipliers)
        for (const honestCostMultiplier of ranges.honestCostMultipliers)
          for (const performancePerturbation of ranges.performancePerturbations) {
            const id = `n${sybilMultiplier}-b${rewardPool}-a${adversarialCostMultiplier}-h${honestCostMultiplier}-d${performancePerturbation}-s${config.seed}`;
            scenarios.push({ id, sybilMultiplier, rewardPool, adversarialCostMultiplier, honestCostMultiplier, performancePerturbation, seed: config.seed });
          }
  return scenarios;
}

/** Relative perturbation applies to ALL five performance fields of ALL strategies, clamped 0–100.
 * Costs scale independently; no cost recalibration or stochastic noise is introduced.
 */
export function runStressScenario(config: MechanismConfig, miners: MinerStrategy[], scenario: StressScenario): StressExperimentResult {
  validateInputs(config, miners);
  requireRange(scenario.adversarialCostMultiplier, 0, 100, 'Adversarial cost multiplier');
  requireRange(scenario.honestCostMultiplier, 0, 100, 'Honest cost multiplier');
  requireRange(scenario.performancePerturbation, -1, 1, 'Performance perturbation');
  if (!scenario.id.trim()) throw new TypeError('Experiment ID is required.');
  const experimentConfig = { ...config, sybilMultiplier: scenario.sybilMultiplier, rewardPool: scenario.rewardPool, seed: scenario.seed };
  const inputMiners = miners.map((miner: MinerStrategy): MinerStrategy => {
    const copy = { ...miner, costPerNode: miner.costPerNode * (miner.type === 'honest' ? scenario.honestCostMultiplier : scenario.adversarialCostMultiplier) };
    for (const field of SCORE_FIELDS) copy[field] = Math.min(100, Math.max(0, miner[field] * (1 + scenario.performancePerturbation)));
    return copy;
  });
  const result = runSimulation(experimentConfig, inputMiners, { includeAdaptiveExploit: false });
  const failures = result.tests.filter((test: TestResult): boolean => test.status === 'FAIL');
  const unavailable = result.tests.filter((test: TestResult): boolean => test.status === 'N/A');
  const status = failures.length > 0 ? 'FAIL' : unavailable.length > 0 || !result.valid || result.allocationStatus === 'none' ? 'N/A' : 'PASS';
  const honestLoss = result.honestProfit < -PROFIT_TOLERANCE;
  const risks: ExperimentRisk[] = failures.map((test: TestResult): ExperimentRisk => ({ id: test.id, name: test.name, kind: 'vulnerability', recommendation: test.recommendation }));
  if (honestLoss) risks.push({ id: 'ECON-HONEST-LOSS', name: 'Honest operator loss', kind: 'economic-warning', recommendation: 'Reevaluate honest operating costs and reward funding. Loss is a sustainability warning, not proof of an exploit.' });
  const reasons = failures.map((test: TestResult): string => `${test.id}: ${test.explanation}`);
  if (status === 'N/A') reasons.push(`Incomplete static judgment: ${unavailable.map((test: TestResult): string => test.id).join(', ') || 'no valid allocation'}.`);
  if (status === 'PASS') reasons.push('All four applicable static checks passed. Adaptive search was not run.');
  if (honestLoss) reasons.push('Honest operator has negative profit; recorded separately and excluded from FAIL classification.');
  const gainsByBasis: Record<GainBasis, number> = { 'per-node': 0, 'same-node': 0, 'same-budget': 0 };
  for (const test of failures) {
    const comparisons = test.comparisons;
    if (comparisons?.perNodeComparable && test.exploitGain > PROFIT_TOLERANCE) gainsByBasis['per-node'] = Math.max(gainsByBasis['per-node'], test.exploitGain);
    if (test.id !== 'ST-004' || !comparisons) continue;
    for (const basis of ['same-node', 'same-budget'] as const) {
      const comparison = basis === 'same-node' ? comparisons.sameNode : comparisons.sameBudget;
      if (comparison.status === 'AVAILABLE' && (comparison.attack?.totalReward ?? 0) > 0 && (comparison.profitAdvantage ?? 0) > PROFIT_TOLERANCE) {
        gainsByBasis[basis] = Math.max(gainsByBasis[basis], comparison.profitAdvantage ?? 0);
      }
    }
  }
  const exploitGainBasis = BASES.find((basis: GainBasis): boolean => gainsByBasis[basis] > PROFIT_TOLERANCE) ?? null;
  return { scenario: { ...scenario }, status, result, inputMiners, reasons, risks, honestLoss, gainsByBasis,
    exploitGain: exploitGainBasis ? gainsByBasis[exploitGainBasis] : 0, exploitGainBasis };
}

/** Summary retains an isolated config/input snapshot and never merges unlike gain bases. */
export function summarizeStressTests(config: MechanismConfig, miners: MinerStrategy[], ranges: StressTestRanges, experiments: StressExperimentResult[]): StressTestResult {
  if (experiments.length === 0) throw new RangeError('Cannot summarize an empty experiment set.');
  const passedExperiments = experiments.filter((item: StressExperimentResult): boolean => item.status === 'PASS').length;
  const failedExperiments = experiments.filter((item: StressExperimentResult): boolean => item.status === 'FAIL').length;
  const notApplicableExperiments = experiments.length - passedExperiments - failedExperiments;
  const denominator = passedExperiments + failedExperiments;
  const basis = BASES.find((key: GainBasis): boolean => experiments.some((item: StressExperimentResult): boolean => item.exploitGainBasis === key)) ?? null;
  const comparable = experiments.filter((item: StressExperimentResult): boolean => item.exploitGainBasis === basis);
  const ranked = [...comparable].sort((a: StressExperimentResult, b: StressExperimentResult): number => b.exploitGain - a.exploitGain || a.result.honestProfit - b.result.honestProfit);
  const worstCaseScenario = ranked[0] ?? [...experiments].sort((a: StressExperimentResult, b: StressExperimentResult): number => a.result.honestProfit - b.result.honestProfit)[0];
  const frequency = new Map<string, { id: string; name: string; count: number }>();
  for (const item of experiments) for (const risk of item.risks) {
    if (risk.kind !== 'vulnerability') continue;
    const existing = frequency.get(risk.id);
    frequency.set(risk.id, { id: risk.id, name: risk.name, count: (existing?.count ?? 0) + 1 });
  }
  return {
    mode: 'standard', configSnapshot: { ...config }, minersSnapshot: miners.map((miner: MinerStrategy): MinerStrategy => ({ ...miner })),
    ranges: structuredClone(ranges), totalExperiments: experiments.length, passedExperiments, failedExperiments, notApplicableExperiments,
    passRate: denominator > 0 ? passedExperiments / denominator : null, passRateDenominator: denominator,
    worstCaseExploitGain: basis ? ranked[0]?.exploitGain ?? 0 : 0, worstCaseExploitGainBasis: basis,
    worstCaseHonestProfit: Math.min(...experiments.map((item: StressExperimentResult): number => item.result.honestProfit)),
    mostFrequentVulnerability: [...frequency.values()].sort((a: { count: number }, b: { count: number }): number => b.count - a.count)[0] ?? null,
    worstCaseScenario, honestLossExperiments: experiments.filter((item: StressExperimentResult): boolean => item.honestLoss).length, experiments,
  };
}

export function runStressTests(config: MechanismConfig, miners: MinerStrategy[], ranges: StressTestRanges = createDefaultStressTestRanges()): StressTestResult {
  validateInputs(config, miners);
  const experiments = generateStressScenarios(config, ranges).map((scenario: StressScenario): StressExperimentResult => runStressScenario(config, miners, scenario));
  return summarizeStressTests(config, miners, ranges, experiments);
}
