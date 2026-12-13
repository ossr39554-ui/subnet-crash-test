import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDefaultMiners } from '../src/data/miners.js';
import { createPresetConfig, MITIGATED_PRESET } from '../src/data/presets.js';
import { findOptimalExploit } from '../src/engine/optimizer.js';

test('baseline search finds the independently calculated maximum of the 180-candidate grid', (): void => {
  const config = createPresetConfig();
  const honest = createDefaultMiners()[0];
  const snapshot = structuredClone({ config, honest });
  const result = findOptimalExploit(config, honest);
  assert.deepEqual([result.optimalAccuracy, result.optimalSpeed, result.optimalCompleteness, result.optimalNodeCount], [10, 70, 100, 10]);
  assert.ok(Math.abs(result.estimatedCostPerNode - 5.83) < 1e-10);
  assert.ok(Math.abs(result.totalProfit - 825.1729626808835) < 1e-9);
  assert.ok(Math.abs(result.honestProfit - 76.52703731911653) < 1e-9);
  assert.equal(result.isExploitable, true);
  assert.deepEqual({ config, honest }, snapshot);
  assert.deepEqual(findOptimalExploit(config, honest), result);
  assert.ok(result.summary.length > 0);
});

test('mitigation requires true high accuracy but does not manufacture a single-node optimum', (): void => {
  const result = findOptimalExploit(createPresetConfig(MITIGATED_PRESET), createDefaultMiners()[0]);
  assert.deepEqual([result.optimalAccuracy, result.optimalSpeed, result.optimalCompleteness, result.optimalNodeCount], [90, 100, 100, 3]);
  assert.ok(Math.abs(result.estimatedCostPerNode - 46.78) < 1e-10);
  assert.ok(Math.abs(result.totalProfit - 624.2511376075339) < 1e-9);
  assert.ok(Math.abs(result.honestProfit - 195.40886239246618) < 1e-9);
  assert.equal(result.isExploitable, false);
});

test('supplied Sybil count cannot overwrite the independent candidate node search', (): void => {
  const result = findOptimalExploit({ ...createPresetConfig(), sybilMultiplier: 1 }, createDefaultMiners()[0]);
  assert.equal(result.optimalNodeCount, 10);
  assert.ok(Math.abs(result.totalProfit - 825.1729626808835) < 1e-9);
});

test('no eligible candidate yields finite losses without confirming an exploit', (): void => {
  const result = findOptimalExploit({ ...createPresetConfig(), qualityThreshold: 100 }, createDefaultMiners()[0]);
  assert.ok(Math.abs(result.totalProfit + 2.36) < 1e-10);
  assert.equal(result.honestProfit, -40);
  assert.equal(result.isExploitable, false);
  assert.equal(result.bestExploitCandidate, undefined);
  assert.ok(result.summary.toLowerCase().includes('loss'));
});

test('honest comparison means total operator profit for the supplied honest count', (): void => {
  const honest = { ...createDefaultMiners()[0], nodeCount: 3 };
  const result = findOptimalExploit(createPresetConfig(), honest);
  assert.equal(result.optimalSpeed, 100);
  assert.ok(Math.abs(result.totalProfit - 677.012923397603) < 1e-9);
  assert.ok(Math.abs(result.honestProfit - 119.18707660239707) < 1e-9);
});

test('the comparator must actually be an honest strategy', (): void => {
  assert.throws(() => findOptimalExploit(createPresetConfig(), createDefaultMiners()[1]), /honest/i);
});
