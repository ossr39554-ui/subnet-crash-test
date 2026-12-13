import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDefaultMiners } from '../src/data/miners.js';
import { createDefaultStressTestRanges, createPresetConfig } from '../src/data/presets.js';
import { runStressTests } from '../src/engine/index.js';
import type { StressExperimentResult } from '../src/engine/index.js';

test('stress grid executes 324 unique independent static simulations with complete counts', (): void => {
  const config = createPresetConfig();
  const miners = createDefaultMiners();
  const snapshot = structuredClone({ config, miners });
  const result = runStressTests(config, miners, createDefaultStressTestRanges());
  assert.equal(result.totalExperiments, 324);
  assert.equal(new Set(result.experiments.map((item: StressExperimentResult): string => item.scenario.id)).size, 324);
  assert.equal(result.passedExperiments + result.failedExperiments + result.notApplicableExperiments, 324);
  assert.ok(result.experiments.every((item: StressExperimentResult): boolean => item.result.adaptiveExploit === undefined));
  assert.deepEqual({ config, miners }, snapshot);
  assert.deepEqual(result, runStressTests(config, miners, createDefaultStressTestRanges()));
});

import { findCriticalBoundary, runRiskHeatmap } from '../src/engine/boundary.js';
import { runBatchRegression } from '../src/engine/regression.js';
import { MITIGATED_PRESET } from '../src/data/presets.js';
import { runSimulation } from '../src/engine/index.js';
import type { MinerStrategy, TestResult } from '../src/engine/index.js';

const single = { sybilMultipliers: [1], rewardPools: [1000], adversarialCostMultipliers: [1], honestCostMultipliers: [1], performancePerturbations: [0] };

test('heatmap is 20 actual static simulations in a separate population of experiments', (): void => {
  const config = createPresetConfig();
  const miners = createDefaultMiners();
  const matrix = runRiskHeatmap(config, miners);
  assert.equal(matrix.cells.length, 20);
  assert.equal(new Set(matrix.cells.map((item: StressExperimentResult): string => item.scenario.id)).size, 20);
  for (const cell of matrix.cells) assert.deepEqual(cell.result, runSimulation(cell.result.config, miners, { includeAdaptiveExploit: false }));
});

test('boundary traverses every node and quarter exponent, includes start risk and no-risk status', (): void => {
  const config = createPresetConfig();
  const miners = createDefaultMiners();
  const snapshot = structuredClone({ config, miners });
  const risk = findCriticalBoundary(config, miners);
  assert.equal(risk.sybil.points.length, 20);
  assert.equal(risk.rewardCurve.points.length, 17);
  assert.equal(risk.sybil.lowQualityExploit.firstRisk?.value, 1);
  assert.equal(risk.sybil.lowQualityExploit.riskAtScanStart, true);
  assert.equal(risk.sybil.lowQualityExploit.previousPoint, null);
  const noRisk = findCriticalBoundary(createPresetConfig(MITIGATED_PRESET), miners);
  assert.equal(noRisk.sybil.anyRisk.firstRisk, null);
  assert.equal(noRisk.rewardCurve.anyRisk.firstRisk, null);
  assert.deepEqual({ config, miners }, snapshot);
});

test('regression aligns identical environmental conditions including seed and exposes newly introduced failures', (): void => {
  const a = createPresetConfig();
  const b = createPresetConfig(MITIGATED_PRESET);
  const miners = createDefaultMiners();
  const self = runBatchRegression(a, a, miners);
  assert.equal(self.fixed.length, 0);
  assert.equal(self.introduced.length, 0);
  assert.deepEqual(self.before.experiments, self.after.experiments);
  const fixed = runBatchRegression({ ...a, seed: 900 }, b, miners);
  assert.equal(fixed.fixed.length, 324);
  assert.equal(fixed.introduced.length, 0);
  for (const pair of fixed.transitions) {
    assert.deepEqual(pair.before.scenario, pair.after.scenario);
    assert.deepEqual(pair.before.inputMiners, pair.after.inputMiners);
    assert.equal(pair.before.result.config.seed, b.seed);
  }
  const worse = runBatchRegression(b, a, miners);
  assert.equal(worse.introduced.length, 324);
});

test('zero allocation is N/A, retains economic warning, excludes N/A from pass-rate denominator', (): void => {
  const config = { ...createPresetConfig(MITIGATED_PRESET), qualityThreshold: 100 };
  const batch = runStressTests(config, createDefaultMiners(), single);
  assert.equal(batch.experiments[0].status, 'N/A');
  assert.equal(batch.notApplicableExperiments, 1);
  assert.equal(batch.passRate, null);
  assert.equal(batch.passRateDenominator, 0);
  assert.equal(batch.honestLossExperiments, 1);
  assert.equal(batch.experiments[0].result.honestProfit, -40);
});

test('each status has evidence and each perturbed copy applies relative change with clamping', (): void => {
  const miners = createDefaultMiners();
  const batch = runStressTests(createPresetConfig(), miners);
  for (const experiment of batch.experiments) {
    assert.ok(experiment.reasons.length > 0);
    const failed = experiment.result.tests.some((item: TestResult): boolean => item.status === 'FAIL');
    assert.equal(experiment.status === 'FAIL', failed);
    for (let i = 0; i < miners.length; i++) {
      const original = miners[i];
      const copy = experiment.inputMiners[i];
      assert.equal(copy.publicAccuracy, Math.min(100, original.publicAccuracy * (1 + experiment.scenario.performancePerturbation)));
      assert.equal(copy.costPerNode, original.costPerNode * (original.type === 'honest' ? experiment.scenario.honestCostMultiplier : experiment.scenario.adversarialCostMultiplier));
    }
  }
});

test('scale-only gain cannot become a batch exploit and missing checks stay N/A', (): void => {
  const miners: MinerStrategy[] = [
    { ...createDefaultMiners()[0], publicAccuracy: 80, hiddenAccuracy: 80, costPerNode: 1 },
    { ...createDefaultMiners()[4], publicAccuracy: 40, hiddenAccuracy: 40, costPerNode: 1 },
  ];
  const batch = runStressTests({ ...createPresetConfig(), accuracyWeight: 1, speedWeight: 0, completenessWeight: 0 }, miners,
    { ...single, sybilMultipliers: [10] });
  assert.equal(batch.experiments[0].result.tests[3].status, 'PASS');
  assert.equal(batch.experiments[0].status, 'N/A');
  assert.equal(batch.worstCaseExploitGain, 0);
});

test('malformed grids are rejected before any partial report is returned', (): void => {
  for (const patch of [{ rewardPools: [] }, { sybilMultipliers: [1, 1] }, { honestCostMultipliers: [-1] }, { performancePerturbations: [NaN] }]) {
    assert.throws((): void => { runStressTests(createPresetConfig(), createDefaultMiners(), { ...single, ...patch }); });
  }
});

test('non-monotonic reward curve records separated risk intervals from real economic runs', (): void => {
  const miners = createDefaultMiners().map((miner: MinerStrategy, index: number): MinerStrategy => {
    if (index === 0) return { ...miner, publicAccuracy: 70, hiddenAccuracy: 70, speedScore: 50, completenessScore: 60, costPerNode: 50 };
    if (index === 2) return { ...miner, publicAccuracy: 100, hiddenAccuracy: 10, speedScore: 100, completenessScore: 100, costPerNode: 300 };
    if (index === 4) return { ...miner, publicAccuracy: 40, hiddenAccuracy: 40, speedScore: 40, completenessScore: 40, costPerNode: 1 };
    return { ...miner, costPerNode: 500 };
  });
  const config = { ...createPresetConfig(), accuracyWeight: 0.5, speedWeight: 0.5, completenessWeight: 0, sybilMultiplier: 3 };
  const scan = findCriticalBoundary(config, miners).rewardCurve;
  assert.equal(scan.anyRisk.multipleRiskIntervals, true);
  assert.deepEqual(scan.anyRisk.intervals, [{ start: 1, end: 1 }, { start: 2.25, end: 5 }]);
  assert.deepEqual(scan.noRiskIntervals, [{ start: 1.25, end: 2 }]);
  assert.deepEqual(scan.notApplicableIntervals, []);
  assert.equal(scan.points[1].experiment.status, 'PASS');
  assert.equal(scan.points[5].experiment.status, 'FAIL');
});

test('known honest loss threshold is the first tested negative profit, with neighboring evidence', (): void => {
  const config = { ...createPresetConfig(), rewardPool: 500 };
  const scan = findCriticalBoundary(config, createDefaultMiners()).sybil;
  assert.equal(scan.honestLoss.firstRisk?.value, 11);
  assert.ok((scan.honestLoss.previousPoint?.experiment.result.honestProfit ?? -1) >= 0);
  assert.ok((scan.honestLoss.firstRisk?.experiment.result.honestProfit ?? 1) < 0);
  assert.equal(scan.honestLoss.firstRisk?.experiment.result.config.sybilMultiplier, 11);
});

test('batch regression records N/A transitions separately and rejects unmatched strategy assumptions', async (): Promise<void> => {
  const { compareStressResults } = await import('../src/engine/regression.js');
  const b = createPresetConfig(MITIGATED_PRESET);
  const miners = createDefaultMiners();
  const report = runBatchRegression(b, { ...b, qualityThreshold: 100 }, miners, single);
  assert.equal(report.involvingNA.length, 1);
  assert.equal(report.transitionCounts['PASS → N/A'], 1);
  assert.equal(report.fixed.length, 0);
  const before = runStressTests(b, miners, single);
  const after = runStressTests(b, miners.map((miner: MinerStrategy): MinerStrategy => ({ ...miner, costPerNode: miner.costPerNode * 2 })), single);
  assert.throws((): void => { compareStressResults(before, after); }, /identical/i);
});

test('loss warning alone does not turn a fully applicable passing scenario into exploit failure', (): void => {
  const miners = createDefaultMiners().map((miner: MinerStrategy): MinerStrategy => ({ ...miner, costPerNode: 3000 }));
  const result = runStressTests(createPresetConfig(MITIGATED_PRESET), miners, single);
  assert.equal(result.experiments[0].status, 'PASS');
  assert.equal(result.experiments[0].honestLoss, true);
  assert.equal(result.experiments[0].risks[0].kind, 'economic-warning');
});

test('public single-result comparison reports actual after-minus-before changes', async (): Promise<void> => {
  const { compareResults } = await import('../src/engine/index.js');
  const miners = createDefaultMiners();
  const before = runSimulation(createPresetConfig(), miners, { includeAdaptiveExploit: false });
  const after = runSimulation(createPresetConfig(MITIGATED_PRESET), miners, { includeAdaptiveExploit: false });
  const comparison = compareResults(before, after);
  assert.equal(comparison.failedTestsDelta, -4);
  assert.ok(Math.abs(comparison.honestProfitDelta - 916.256157635468) < 1e-8);
  assert.deepEqual(compareResults(before, before), { before, after: before, honestProfitDelta: 0, adversarialRewardShareDelta: 0, failedTestsDelta: 0 });
});
