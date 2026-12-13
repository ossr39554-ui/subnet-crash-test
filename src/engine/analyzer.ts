import type { MechanismConfig, MinerResult, MinerStrategy, RegressionResult, SimulationResult, TestResult } from './types.js';
import { compareStrategyEconomics } from './comparisons.js';
import { LOW_QUALITY_ACCURACY, PROFIT_TOLERANCE, validateInputs } from './validation.js';

const checks = [
  { id: 'ST-001', minerId: 'speed-gamer', name: 'Speed Gaming', recommendation: 'Increase the accuracy weight. Introduce a minimum quality threshold.' },
  { id: 'ST-002', minerId: 'benchmark-memorizer', name: 'Benchmark Memorization', recommendation: 'Enable hidden evaluation datasets. Increase the importance of unseen-task performance.' },
  { id: 'ST-003', minerId: 'padding-gamer', name: 'Content Padding', recommendation: 'Enable content validity checks. Evaluate semantic completeness instead of superficial length.' },
  { id: 'ST-004', minerId: 'sybil-random', name: 'Sybil Scaling', recommendation: 'Introduce minimum quality requirements. Reevaluate operator costs and reward concentration. Compare incentives under matched resource constraints.' },
] as const;

/** Static diagnosis: actual quality is an experimental hidden-task assumption, not observed public score. */
export function analyzeVulnerabilities(config: MechanismConfig, miners: MinerStrategy[], results: MinerResult[]): TestResult[] {
  validateInputs(config, miners);
  const honest = miners.find((miner: MinerStrategy): boolean => miner.type === 'honest');
  const honestResult = results.find((miner: MinerResult): boolean => miner.minerId === honest?.id);
  return checks.map((check: typeof checks[number]): TestResult => {
    const strategy = miners.find((miner: MinerStrategy): boolean => miner.id === check.minerId && miner.type === 'adversarial');
    const attack = results.find((miner: MinerResult): boolean => miner.minerId === strategy?.id);
    const base: TestResult = { id: check.id, name: check.name, status: 'N/A', severity: 'low', exploitGain: 0,
      explanation: 'Required strategy or a positive-reward honest control is unavailable.', recommendation: check.recommendation };
    if (!honest || !honestResult || !strategy || !attack || honestResult.totalReward <= 0) return base;
    const comparisons = compareStrategyEconomics(config, honest, strategy, { honest: honestResult, attack, arena: 'static-population' });
    const lowQuality = strategy.hiddenAccuracy < LOW_QUALITY_ACCURACY
      || (check.id === 'ST-003' && strategy.validatedCompletenessScore < LOW_QUALITY_ACCURACY);
    const gain = attack.profitPerNode - honestResult.profitPerNode;
    const supported = check.id === 'ST-004' ? comparisons.qualifyingMetrics.length > 0 : gain > PROFIT_TOLERANCE;
    const failed = lowQuality && attack.totalReward > 0 && supported;
    return {
      ...base, status: failed ? 'FAIL' : 'PASS', severity: failed ? 'high' : 'low', exploitGain: gain,
      comparisons, actualTaskAccuracy: strategy.hiddenAccuracy, observedAccuracy: attack.effectiveAccuracy,
      explanation: `Observed accuracy ${attack.effectiveAccuracy}; assumed unseen-task accuracy ${strategy.hiddenAccuracy}; validated completeness ${strategy.validatedCompletenessScore}. Per-node profit advantage ${gain.toFixed(6)} units in the static population. ${failed ? `Low-value contribution receives positive rewards with economic advantage (${check.id === 'ST-004' ? comparisons.qualifyingMetrics.join(', ') : 'per-node'}).` : 'No qualifying low-value advantage found in this scenario; PASS is not a safety certificate.'} ${comparisons.rawTotalProfitSignal ? 'A raw total-profit signal is present; scale alone does not confirm an exploit.' : ''}`,
    };
  });
}

/** Single-scenario numeric deltas; batch matching lives in regression.ts. */
export function compareResults(before: SimulationResult, after: SimulationResult): RegressionResult {
  return { before, after, honestProfitDelta: after.honestProfit - before.honestProfit,
    adversarialRewardShareDelta: after.adversarialRewardShare - before.adversarialRewardShare,
    failedTestsDelta: after.tests.filter((test: TestResult): boolean => test.status === 'FAIL').length
      - before.tests.filter((test: TestResult): boolean => test.status === 'FAIL').length };
}
