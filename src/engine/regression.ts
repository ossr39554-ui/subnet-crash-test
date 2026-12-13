import type { BatchRegressionResult, MechanismConfig, MinerStrategy, RegressionTransition, StressExperimentResult, StressTestRanges, StressTestResult } from './types.js';
import { createDefaultStressTestRanges } from '../data/presets.js';
import { runStressTests } from './stress.js';

/** Both results must have exactly the same environmental conditions and original strategy population. */
export function compareStressResults(before: StressTestResult, after: StressTestResult): BatchRegressionResult {
  if (JSON.stringify(before.ranges) !== JSON.stringify(after.ranges) || JSON.stringify(before.minersSnapshot) !== JSON.stringify(after.minersSnapshot)
    || before.configSnapshot.seed !== after.configSnapshot.seed) throw new Error('Regression requires identical ranges, seed and initial miners.');
  const beforeById = new Map(before.experiments.map((item: StressExperimentResult): [string, StressExperimentResult] => [item.scenario.id, item]));
  if (beforeById.size !== before.totalExperiments || before.experiments.length !== before.totalExperiments
    || after.experiments.length !== after.totalExperiments || after.totalExperiments !== before.totalExperiments) throw new Error('Regression requires unique matched experiment IDs.');
  const seen = new Set<string>();
  const transitions = after.experiments.map((item: StressExperimentResult): RegressionTransition => {
    const original = beforeById.get(item.scenario.id);
    if (!original || seen.has(item.scenario.id) || JSON.stringify(original.scenario) !== JSON.stringify(item.scenario)
      || JSON.stringify(original.inputMiners) !== JSON.stringify(item.inputMiners)) throw new Error('Regression scenario conditions do not match.');
    seen.add(item.scenario.id);
    return { id: item.scenario.id, transition: `${original.status} → ${item.status}`, before: original, after: item };
  });
  const transitionCounts: Record<string, number> = {};
  for (const from of ['PASS', 'FAIL', 'N/A']) for (const to of ['PASS', 'FAIL', 'N/A']) transitionCounts[`${from} → ${to}`] = 0;
  for (const item of transitions) transitionCounts[item.transition]++;
  return {
    before, after, transitions, transitionCounts,
    fixed: transitions.filter((item: RegressionTransition): boolean => item.transition === 'FAIL → PASS'),
    introduced: transitions.filter((item: RegressionTransition): boolean => item.transition === 'PASS → FAIL'),
    unresolved: transitions.filter((item: RegressionTransition): boolean => item.transition === 'FAIL → FAIL'),
    involvingNA: transitions.filter((item: RegressionTransition): boolean => item.before.status === 'N/A' || item.after.status === 'N/A'),
    conditions: { seed: after.configSnapshot.seed,
      overriddenParameters: ['sybilMultiplier', 'rewardPool', 'seed (current shared seed)'],
      comparedParameters: ['accuracyWeight', 'speedWeight', 'completenessWeight', 'qualityThreshold', 'rewardExponent', 'hiddenTestEnabled', 'contentValidationEnabled'] },
  };
}

export function runBatchRegression(before: MechanismConfig, after: MechanismConfig, miners: MinerStrategy[], ranges: StressTestRanges = createDefaultStressTestRanges()): BatchRegressionResult {
  const matchedBefore = { ...before, seed: after.seed };
  return compareStressResults(runStressTests(matchedBefore, miners, ranges), runStressTests(after, miners, ranges));
}
