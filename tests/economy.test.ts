import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDefaultMiners } from '../src/data/miners.js';
import { createPresetConfig, MITIGATED_PRESET } from '../src/data/presets.js';
import { scoreMiner } from '../src/engine/scoring.js';
import { evaluateEconomy } from '../src/engine/rewards.js';

test('scoring selects hidden accuracy and validated content, with an inclusive quality gate', (): void => {
  const miner = createDefaultMiners()[3];
  const baseline = scoreMiner(createPresetConfig(), miner);
  assert.deepEqual(baseline, {
    effectiveAccuracy: 50, effectiveCompleteness: 100, rawScore: 77.5, score: 77.5, eligible: true,
  });
  const selected = scoreMiner({ ...createPresetConfig(MITIGATED_PRESET), qualityThreshold: 46 }, miner);
  assert.equal(selected.effectiveAccuracy, 46);
  assert.equal(selected.effectiveCompleteness, 20);
  assert.ok(Math.abs(selected.rawScore - 44.7) < 1e-10);
  assert.equal(selected.eligible, true);
  const filtered = scoreMiner({ ...createPresetConfig(MITIGATED_PRESET), qualityThreshold: 47 }, miner);
  assert.equal(filtered.eligible, false);
  assert.equal(filtered.score, 0);
});

test('allocation accounts for final counts, nonlinear rewards and per-node operating costs', (): void => {
  const miner = createDefaultMiners()[0];
  const config = { ...createPresetConfig(), accuracyWeight: 1, speedWeight: 0, completenessWeight: 0, rewardExponent: 2 };
  const result = evaluateEconomy(config, [
    { ...miner, publicAccuracy: 50, nodeCount: 2, costPerNode: 4 },
    { ...miner, id: 'candidate', publicAccuracy: 100, nodeCount: 1, costPerNode: 10 },
  ]);
  assert.ok(Math.abs(result.miners[0].totalReward - 1000 / 3) < 1e-10);
  assert.ok(Math.abs(result.miners[0].profitPerNode - (1000 / 6 - 4)) < 1e-10);
  assert.ok(Math.abs(result.miners[0].totalProfit - (1000 / 3 - 8)) < 1e-10);
  assert.equal(result.miners[0].totalCost, 8);
  assert.equal(result.valid, true);
  assert.ok(Math.abs(result.totalDistributedReward - 1000) < 1e-10);
  assert.ok(Math.abs(result.undistributedReward) < 1e-10);
});

test('Sybil configuration replaces the static count and never overrides adaptive candidates', (): void => {
  const miners = createDefaultMiners();
  const result = evaluateEconomy(createPresetConfig(), [
    { ...miners[4], nodeCount: 3 },
    { ...miners[4], id: 'adaptive-candidate', nodeCount: 5 },
  ]);
  assert.equal(result.miners[0].nodeCount, 10);
  assert.equal(result.miners[1].nodeCount, 5);
  assert.equal(miners[4].nodeCount, 1);
});

test('zero denominator keeps operating costs and leaves the entire pool undistributed', (): void => {
  const miner = { ...createDefaultMiners()[0], publicAccuracy: 0, costPerNode: 7, nodeCount: 3 };
  const result = evaluateEconomy({ ...createPresetConfig(), qualityThreshold: 100 }, [miner]);
  assert.equal(result.valid, true);
  assert.equal(result.allocationStatus, 'none');
  assert.equal(result.totalDistributedReward, 0);
  assert.equal(result.undistributedReward, 1000);
  assert.equal(result.miners[0].rewardPerNode, 0);
  assert.equal(result.miners[0].totalProfit, -21);
  assert.ok(result.warnings.length > 0);
});

test('invalid weights and non-finite inputs fail explicitly rather than emitting NaN', (): void => {
  assert.throws(() => evaluateEconomy({ ...createPresetConfig(), accuracyWeight: 0.9 }, createDefaultMiners()), /weight/i);
  assert.throws(() => evaluateEconomy(createPresetConfig(), [{ ...createDefaultMiners()[0], publicAccuracy: NaN }]), /accuracy/i);
  assert.throws(() => evaluateEconomy(createPresetConfig(), [{ ...createDefaultMiners()[0], nodeCount: 0 }]), /node/i);
});
