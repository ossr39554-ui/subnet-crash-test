import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDefaultMiners } from '../src/data/miners.js';
import { createPresetConfig } from '../src/data/presets.js';
import { scoreMiner } from '../src/engine/scoring.js';
import { evaluateEconomy } from '../src/engine/rewards.js';
import { runSimulation } from '../src/engine/simulation.js';
import { compareStrategyEconomics } from '../src/engine/comparisons.js';
import { findOptimalExploit } from '../src/engine/optimizer.js';
import type { MinerResult, MinerStrategy } from '../src/engine/types.js';

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);
}
function honest(accuracy: number, nodeCount: number = 1): MinerStrategy {
  return { ...createDefaultMiners()[0], publicAccuracy: accuracy, hiddenAccuracy: accuracy, nodeCount };
}
const pureAccuracy = { ...createPresetConfig(), accuracyWeight: 1, speedWeight: 0, completenessWeight: 0 };

test('01 hand calculation: weighted score is 78', (): void => {
  close(scoreMiner({ ...createPresetConfig(), accuracyWeight: 0.5, speedWeight: 0.3, completenessWeight: 0.2 },
    { ...honest(80), speedScore: 60, completenessScore: 100 }).score, 78);
});
test('02 hidden benchmark accuracy is 28', (): void => {
  close(scoreMiner({ ...createPresetConfig(), hiddenTestEnabled: true }, createDefaultMiners()[2]).effectiveAccuracy, 28);
});
test('03 content validation selects actual coverage', (): void => {
  const miner = createDefaultMiners()[3];
  assert.equal(scoreMiner(createPresetConfig(), miner).effectiveCompleteness, 100);
  assert.equal(scoreMiner({ ...createPresetConfig(), contentValidationEnabled: true }, miner).effectiveCompleteness, 20);
});
test('04 quality gate retains costs', (): void => {
  const result = evaluateEconomy({ ...pureAccuracy, qualityThreshold: 70 }, [honest(90), { ...honest(40), id: 'attack', costPerNode: 5, type: 'adversarial' }]);
  assert.equal(result.miners[1].totalReward, 0);
  assert.equal(result.miners[1].totalProfit, -5);
});
for (const exponent of [1, 2]) {
  test(`0${exponent + 4} hand calculation: exponent ${exponent}`, (): void => {
    const result = evaluateEconomy({ ...pureAccuracy, rewardExponent: exponent }, [honest(90), { ...honest(30), id: 'other' }]);
    close(result.miners[0].totalReward, exponent === 1 ? 750 : 900);
    close(result.miners[1].totalReward, exponent === 1 ? 250 : 100);
  });
}
test('07 two attack nodes receive half the pool', (): void => {
  const result = evaluateEconomy(pureAccuracy, [honest(80), { ...honest(40, 2), id: 'attack', type: 'adversarial' }]);
  close(result.miners[0].totalReward, 500);
  close(result.miners[1].totalReward, 500);
  close(result.miners[1].rewardPerNode, 250);
});
test('08 reward, cost and profit invariants for every preset miner', (): void => {
  const result = runSimulation(createPresetConfig(), createDefaultMiners());
  close(result.miners.reduce((sum: number, miner: MinerResult): number => sum + miner.totalReward, 0), 1000);
  for (const miner of result.miners) {
    close(miner.totalReward, miner.rewardPerNode * miner.nodeCount);
    close(miner.totalProfit, miner.totalReward - miner.totalCost);
  }
});
test('09 ten nodes cost fifty units', (): void => {
  assert.equal(evaluateEconomy(pureAccuracy, [{ ...honest(80, 10), costPerNode: 5 }]).miners[0].totalCost, 50);
});
test('10 zero scores remain a valid experiment with finite losses and warnings', (): void => {
  const result = runSimulation(pureAccuracy, [honest(0)]);
  assert.equal(result.valid, true);
  assert.equal(result.totalDistributedReward, 0);
  assert.equal(result.undistributedReward, 1000);
  assert.equal(result.adversarialRewardShare, 0);
  assert.ok(result.warnings.length > 0);
  assert.ok(result.tests.every((item: { status: string }): boolean => item.status === 'N/A'));
});
test('11 repeated simulation is deterministic and does not mutate frozen defaults or inputs', (): void => {
  const config = createPresetConfig();
  const miners = createDefaultMiners();
  const snapshot = structuredClone({ config, miners });
  const first = runSimulation(config, miners);
  assert.deepEqual(first, runSimulation(config, miners));
  assert.deepEqual({ config, miners }, snapshot);
  config.rewardPool = 2000;
  assert.equal(first.config.rewardPool, 1000);
});
test('18 runtime validation rejects malformed config and miners', (): void => {
  assert.throws(() => runSimulation({ ...pureAccuracy, accuracyWeight: 0.9 }, [honest(90)]), /weight/i);
  assert.throws(() => runSimulation({ ...pureAccuracy, rewardPool: Infinity }, [honest(90)]), /pool/i);
  assert.throws(() => runSimulation({ ...pureAccuracy, hiddenTestEnabled: 1 as unknown as boolean }, [honest(90)]), /boolean/i);
  assert.throws(() => runSimulation(pureAccuracy, [{ ...honest(90), costPerNode: -1 }]), /cost/i);
  assert.throws(() => runSimulation(pureAccuracy, [{ ...honest(90), nodeCount: 1.5 }]), /node/i);
  assert.throws(() => runSimulation(pureAccuracy, [honest(90), honest(80)]), /unique/i);
  assert.throws(() => runSimulation(pureAccuracy, [{ ...honest(90), type: 'adversarial' }]), /honest/i);
});
test('weight sum tolerance is 1e-6 without normalization', (): void => {
  const config = { ...pureAccuracy, accuracyWeight: 0.9999995 };
  const result = runSimulation(config, [honest(90)]);
  assert.equal(result.config.accuracyWeight, 0.9999995);
});

test('12 all 180 candidates are evaluated and selected parameters belong to the grid', (): void => {
  const result = findOptimalExploit(createPresetConfig(), honest(95));
  assert.equal(result.evaluatedCandidates, 180);
  for (const item of [result.bestOverallCandidate, result.bestLowQualityCandidate, result.bestExploitCandidate]) {
    assert.ok(item);
    assert.ok([10, 30, 50, 70, 90].includes(item.accuracy));
    assert.ok([40, 70, 100].includes(item.speed));
    assert.ok([30, 65, 100].includes(item.completeness));
    assert.ok([1, 3, 5, 10].includes(item.nodeCount));
  }
});
test('13 complete orchestration terminates and returns diagnostics and search', (): void => {
  const result = runSimulation(createPresetConfig(), createDefaultMiners());
  assert.equal(result.tests.length, 4);
  assert.equal(result.adaptiveExploit?.evaluatedCandidates, 180);
});
test('15 scaling alone cannot confirm a low-quality exploit', (): void => {
  const attack: MinerStrategy = { ...honest(40, 10), id: 'sybil-random', type: 'adversarial', costPerNode: 1 };
  const baseline = { ...honest(80), costPerNode: 1 };
  const result = runSimulation(pureAccuracy, [baseline, attack]);
  const comparisons = result.tests[3].comparisons;
  assert.ok(comparisons);
  assert.ok(comparisons.rawTotalProfitSignal);
  assert.ok(comparisons.scaleGain > 0);
  assert.ok(comparisons.perNodeProfitAdvantage < 0);
  assert.ok((comparisons.sameNode.profitAdvantage ?? 0) < 0);
  assert.ok((comparisons.sameBudget.profitAdvantage ?? 0) < 0);
  assert.equal(result.tests[3].status, 'PASS');
});
test('16 disabling optimizer leaves identical static economic results', (): void => {
  const config = createPresetConfig();
  const miners = createDefaultMiners();
  const { adaptiveExploit, ...enabled } = runSimulation(config, miners);
  const disabled = runSimulation(config, miners, { includeAdaptiveExploit: false });
  assert.ok(adaptiveExploit);
  assert.equal(disabled.adaptiveExploit, undefined);
  assert.deepEqual(disabled, enabled);
});
test('17 adaptive ID preserves three candidate nodes while static Sybil overrides to ten', (): void => {
  const result = evaluateEconomy(createPresetConfig(), [honest(80), { ...honest(40, 3), id: 'adaptive-exploit', type: 'adversarial' }]);
  assert.equal(result.miners[1].nodeCount, 3);
  const comparisons = compareStrategyEconomics(createPresetConfig(), honest(80), { ...honest(40, 3), id: 'adaptive-exploit', type: 'adversarial' });
  assert.equal(comparisons.scaleTo.nodeCount, 3);
  assert.equal(comparisons.sameNode.honest?.nodeCount, 3);
});
test('19 insufficient honest budget, free honest cost and excessive node budget are N/A', (): void => {
  const attack: MinerStrategy = { ...honest(40, 2), id: 'attack', type: 'adversarial', costPerNode: 1 };
  const small = compareStrategyEconomics(pureAccuracy, honest(80), attack).sameBudget;
  assert.equal(small.status, 'N/A');
  assert.match(small.reason, /insufficient/i);
  assert.equal(small.honest, undefined);
  assert.equal(compareStrategyEconomics(pureAccuracy, { ...honest(80), costPerNode: 0 }, attack).sameBudget.status, 'N/A');
  assert.equal(compareStrategyEconomics(pureAccuracy, { ...honest(80), costPerNode: 0.00001 }, attack).sameBudget.status, 'N/A');
});
test('20 comparisons share one arena and config and floor budget-constrained honest counts', (): void => {
  const config = createPresetConfig();
  const attack: MinerStrategy = { ...honest(40, 3), id: 'attack', type: 'adversarial', costPerNode: 30 };
  const baseline = honest(80);
  const comparisons = compareStrategyEconomics(config, baseline, attack);
  for (const item of [comparisons.sameNode, comparisons.sameBudget]) {
    assert.equal(item.status, 'AVAILABLE');
    assert.equal(item.arena, 'independent-duel');
    assert.deepEqual(item.config, config);
    assert.ok(item.honest && item.attack);
    close(item.honest.totalReward + item.attack.totalReward, config.rewardPool);
    close(item.profitAdvantage ?? NaN, item.attack.totalProfit - item.honest.totalProfit);
  }
  assert.equal(comparisons.sameNode.honest?.nodeCount, 3);
  assert.equal(comparisons.sameBudget.honest?.nodeCount, 2);
  assert.equal(comparisons.sameBudget.budget, 90);
  assert.equal(comparisons.sameBudget.unspentHonestBudget, 10);
});
test('honestProfit is operator total, with per-node metric separately available', (): void => {
  const result = runSimulation(pureAccuracy, [honest(80, 3)], { includeAdaptiveExploit: false });
  close(result.honestProfit, 880);
  close(result.honestProfitPerNode ?? NaN, 1000 / 3 - 40);
});
test('hidden actual task quality drives benchmark risk even with public accuracy 100', (): void => {
  const result = runSimulation(createPresetConfig(), createDefaultMiners(), { includeAdaptiveExploit: false });
  assert.equal(result.tests[1].status, 'FAIL');
  assert.equal(result.tests[1].actualTaskAccuracy, 10);
  assert.equal(result.tests[1].observedAccuracy, 100);
});
test('missing strategy is N/A and an unusable honest control cannot confirm risk', (): void => {
  assert.ok(runSimulation(pureAccuracy, [honest(80)], { includeAdaptiveExploit: false }).tests.every((item: { status: string }): boolean => item.status === 'N/A'));
  const result = runSimulation({ ...pureAccuracy, qualityThreshold: 100 }, createDefaultMiners());
  assert.ok(result.tests.every((item: { status: string }): boolean => item.status === 'N/A'));
  assert.equal(result.adaptiveExploit?.isExploitable, false);
});

test('14 a high-quality overall optimum does not hide a low-quality exploit', (): void => {
  const config = { ...createPresetConfig(), accuracyWeight: 0.7, speedWeight: 0.3, completenessWeight: 0, rewardExponent: 3 };
  const result = findOptimalExploit(config, createDefaultMiners()[0]);
  assert.equal(result.optimalAccuracy, 90);
  assert.equal(result.bestOverallCandidate?.accuracy, 90);
  assert.equal(result.isExploitable, true);
  assert.ok(result.bestLowQualityCandidate && result.bestLowQualityCandidate.accuracy < 70);
  assert.ok(result.bestExploitCandidate && result.bestExploitCandidate.accuracy < 70);
  assert.ok((result.maxLowQualityExploitGain ?? 0) > 0);
});
test('configuration validation covers bounds, finite values, seeds, counts and required identity', (): void => {
  for (const patch of [
    { accuracyWeight: NaN }, { speedWeight: -0.1 }, { qualityThreshold: 101 },
    { rewardExponent: 0 }, { rewardExponent: 6 }, { rewardPool: 99 }, { rewardPool: 5001 },
    { sybilMultiplier: 0 }, { sybilMultiplier: 21 }, { sybilMultiplier: 1.5 },
    { seed: 1.5 }, { seed: Infinity }, { contentValidationEnabled: undefined as unknown as boolean },
  ]) assert.throws((): void => { runSimulation({ ...createPresetConfig(), ...patch }, [honest(90)]); });
  for (const patch of [
    { id: '' }, { name: '' }, { description: '' }, { publicAccuracy: -1 }, { hiddenAccuracy: 101 },
    { speedScore: Infinity }, { completenessScore: NaN }, { validatedCompletenessScore: -1 },
    { costPerNode: Infinity }, { nodeCount: Number.MAX_SAFE_INTEGER + 1 },
    { costPerNode: Number.MAX_VALUE, nodeCount: 2 },
  ]) assert.throws((): void => { runSimulation(pureAccuracy, [{ ...honest(90), ...patch }]); });
  assert.throws((): void => { runSimulation(pureAccuracy, [honest(90), { ...honest(80), id: 'honest-two' }]); }, /one honest/i);
  assert.throws((): void => { runSimulation(pureAccuracy, []); }, /miner/i);
  assert.throws((): void => { runSimulation(pureAccuracy, [honest(90)], { includeAdaptiveExploit: 1 as unknown as boolean }); }, /boolean/i);
});
test('all computed numeric fields are finite over zero and normal experiments', (): void => {
  function check(value: unknown): void {
    if (typeof value === 'number') assert.ok(Number.isFinite(value));
    else if (Array.isArray(value)) for (const item of value) check(item);
    else if (value !== null && typeof value === 'object') for (const item of Object.values(value)) check(item);
  }
  check(runSimulation(createPresetConfig(), createDefaultMiners()));
  check(runSimulation({ ...pureAccuracy, qualityThreshold: 100 }, createDefaultMiners()));
});
test('frozen default records are accepted without mutation', (): void => {
  const miners = createDefaultMiners();
  for (const miner of miners) Object.freeze(miner);
  const config = Object.freeze(createPresetConfig());
  assert.deepEqual(runSimulation(config, miners), runSimulation(config, miners));
});

test('objective C prioritizes the greatest per-node advantage without mixing operator-profit units', (): void => {
  const result = findOptimalExploit(createPresetConfig(), createDefaultMiners()[0]);
  const candidate = result.bestExploitCandidate;
  assert.ok(candidate);
  assert.deepEqual([candidate.accuracy, candidate.speed, candidate.completeness, candidate.nodeCount], [50, 100, 100, 1]);
  close(result.maxLowQualityExploitGain ?? NaN, 75.13157894736844);
  assert.equal(candidate.exploitGainBasis, 'per-node');
});

test('direct fair-comparison calls reject an invalid raw Sybil count before override', (): void => {
  const attack = { ...createDefaultMiners()[4], nodeCount: 0 };
  assert.throws((): void => { compareStrategyEconomics(createPresetConfig(), honest(80), attack); }, /node/i);
});
