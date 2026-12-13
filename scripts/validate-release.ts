import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { createDefaultMiners } from '../src/data/miners.js';
import { createPresetConfig, MITIGATED_PRESET, VULNERABLE_PRESET } from '../src/data/presets.js';
import { findCriticalBoundary, runBatchRegression, runSimulation, runStressTests } from '../src/engine/index.js';

function measure(action: () => unknown): { medianMs: number; p95Ms: number; warmups: number; runs: number } {
  for (let i = 0; i < 5; i++) action();
  const times: number[] = [];
  for (let i = 0; i < 20; i++) { const start = performance.now(); action(); times.push(performance.now() - start); }
  times.sort((a: number, b: number): number => a - b);
  return { medianMs: (times[9] + times[10]) / 2, p95Ms: times[18], warmups: 5, runs: 20 };
}

const miners = createDefaultMiners();
const a = createPresetConfig(VULNERABLE_PRESET);
const b = createPresetConfig(MITIGATED_PRESET);
const presets = [a, b].map((config: typeof a): object => {
  const simulation = runSimulation(config, miners);
  const stress = runStressTests(config, miners);
  const boundary = findCriticalBoundary(config, miners);
  return { config, staticStatuses: simulation.tests.map((t: typeof simulation.tests[number]): string => t.status),
    honestOperatorProfit: simulation.honestProfit, adversarialRewardShare: simulation.adversarialRewardShare,
    adaptive: { evaluated: simulation.adaptiveExploit?.evaluatedCandidates, found: simulation.adaptiveExploit?.isExploitable,
      count: simulation.adaptiveExploit?.qualifyingExploitCount, gain: simulation.adaptiveExploit?.maxLowQualityExploitGain },
    batch: { pass: stress.passedExperiments, fail: stress.failedExperiments, na: stress.notApplicableExperiments, passRate: stress.passRate },
    boundary: { firstSybilExploit: boundary.sybil.lowQualityExploit.firstRisk?.value ?? null,
      firstHonestLoss: boundary.sybil.honestLoss.firstRisk?.value ?? null, exponentRiskIntervals: boundary.rewardCurve.anyRisk.intervals },
    nodeTiming: { singleIncludingAdaptive: measure((): unknown => runSimulation(config, miners)),
      batch324: measure((): unknown => runStressTests(config, miners)) } };
});
const loss = findCriticalBoundary({ ...a, rewardPool: 500 }, miners).sybil.honestLoss;
assert.equal(loss.firstRisk?.value, 11);
assert.ok(loss.previousPoint && loss.previousPoint.experiment.result.honestProfit >= 0);
assert.ok(loss.firstRisk.experiment.result.honestProfit < 0);
const zeroMiners = miners.map((miner: typeof miners[number]): typeof miner => ({ ...miner,
  publicAccuracy: 0, hiddenAccuracy: 0, speedScore: 0, completenessScore: 0, validatedCompletenessScore: 0 }));
const zero = runSimulation(a, zeroMiners);
assert.equal(zero.allocationStatus, 'none');
assert.equal(zero.undistributedReward, a.rewardPool);
assert.equal(zero.honestProfit, -40);
const regression = runBatchRegression(a, b, miners);
assert.equal(regression.fixed.length, 324);
assert.equal(regression.introduced.length, 0);
const self = runBatchRegression(b, b, miners);
assert.equal(self.fixed.length + self.introduced.length, 0);
const output = { date: '2026-12-13', timezone: 'Asia/Tokyo', node: process.version,
  note: 'Real deterministic engine; Node warmed measurements, separate from browser timings. No engine/preset/cost changes.',
  presets, pool500Boundary: { n: loss.firstRisk.value, previousProfit: loss.previousPoint.experiment.result.honestProfit, firstLoss: loss.firstRisk.experiment.result.honestProfit },
  allZero: { allocation: zero.allocationStatus, undistributed: zero.undistributedReward, honestProfit: zero.honestProfit, statuses: zero.tests.map((t: typeof zero.tests[number]): string => t.status) },
  regression: { transitions: regression.transitionCounts, nodeTiming: measure((): unknown => runBatchRegression(a, b, miners)) },
  selfRegression: self.transitionCounts };
writeFileSync('docs/PHASE05_VALIDATION_RESULTS.json', `${JSON.stringify(output, null, 2)}\n`);
console.log(JSON.stringify(output, null, 2));
