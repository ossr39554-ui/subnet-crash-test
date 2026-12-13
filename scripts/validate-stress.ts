import { performance } from 'node:perf_hooks';
import { writeFileSync } from 'node:fs';
import { createDefaultMiners } from '../src/data/miners.js';
import { createPresetConfig, MITIGATED_PRESET, VULNERABLE_PRESET } from '../src/data/presets.js';
import { findCriticalBoundary, runBatchRegression, runRiskHeatmap, runStressTests } from '../src/engine/index.js';
import type { BoundaryScan, StressExperimentResult, StressTestResult } from '../src/engine/index.js';

function measure(action: () => unknown): { warmupRuns: number; measuredRuns: number; medianMs: number; maxMs: number } {
  for (let index = 0; index < 3; index++) action();
  const times: number[] = [];
  for (let index = 0; index < 10; index++) { const start = performance.now(); action(); times.push(performance.now() - start); }
  times.sort((a: number, b: number): number => a - b);
  return { warmupRuns: 3, measuredRuns: 10, medianMs: (times[4] + times[5]) / 2, maxMs: times[9] };
}
function metrics(item: StressExperimentResult): object {
  return { id: item.scenario.id, scenario: item.scenario, config: item.result.config, status: item.status, honestProfit: item.result.honestProfit,
    adversarialRewardShare: item.result.adversarialRewardShare, exploitGain: item.exploitGain, exploitGainBasis: item.exploitGainBasis,
    gainsByBasis: item.gainsByBasis, honestLoss: item.honestLoss, risks: item.risks, tests: item.result.tests.map((test: StressExperimentResult['result']['tests'][number]): object => ({ id: test.id, status: test.status })) };
}
function summary(batch: StressTestResult): object {
  const { experiments, worstCaseScenario, ...rest } = batch;
  return { ...rest, worstCaseScenario, experiments: experiments.map(metrics) };
}
function boundary(scan: BoundaryScan): object {
  return { ...scan, points: scan.points.map((point: BoundaryScan['points'][number]): object => ({ value: point.value, experiment: metrics(point.experiment) })) };
}
export function validatePhase04(record: boolean): void {
  const miners = createDefaultMiners();
  const a = createPresetConfig(VULNERABLE_PRESET);
  const b = createPresetConfig(MITIGATED_PRESET);
  const results: Record<string, object> = {};
  for (const [name, config] of [['A', a], ['B', b]] as const) {
    const batch = runStressTests(config, miners);
    const critical = findCriticalBoundary(config, miners);
    const matrix = runRiskHeatmap(config, miners);
    const timings = { batch: measure((): unknown => runStressTests(config, miners)), matrix: measure((): unknown => runRiskHeatmap(config, miners)), boundary: measure((): unknown => findCriticalBoundary(config, miners)) };
    results[name] = { batch: summary(batch), critical: { sybil: boundary(critical.sybil), rewardCurve: boundary(critical.rewardCurve) }, matrix: matrix.cells.map(metrics), timings };
    console.log(`Phase04 ${name}: PASS=${batch.passedExperiments}, FAIL=${batch.failedExperiments}, N/A=${batch.notApplicableExperiments}, passRate=${batch.passRate}, worstGain=${batch.worstCaseExploitGain} (${batch.worstCaseExploitGainBasis}), worstHonest=${batch.worstCaseHonestProfit}`);
    console.log(`Phase04 ${name} boundary: sybilExploit=${critical.sybil.lowQualityExploit.firstRisk?.value ?? 'none'}, honestLoss=${critical.sybil.honestLoss.firstRisk?.value ?? 'none'}, rewardRisk=${JSON.stringify(critical.rewardCurve.anyRisk.intervals)}`);
    console.log(`Phase04 ${name} timings: ${JSON.stringify(timings)}`);
  }
  const regression = runBatchRegression(a, b, miners);
  const { before, after, transitions, fixed, introduced, unresolved, involvingNA, ...regressionRest } = regression;
  const regressionSummary = { ...regressionRest, before: { pass: before.passedExperiments, fail: before.failedExperiments, na: before.notApplicableExperiments },
    after: { pass: after.passedExperiments, fail: after.failedExperiments, na: after.notApplicableExperiments }, aligned: transitions.length,
    fixed: fixed.length, introduced: introduced.length, unresolved: unresolved.length, involvingNA: involvingNA.length,
    timings: measure((): unknown => runBatchRegression(a, b, miners)) };
  console.log(`Phase04 regression: ${JSON.stringify(regressionSummary)}`);
  if (record) {
    writeFileSync(new URL('../../../docs/PHASE04_VALIDATION_RESULTS.json', import.meta.url), `${JSON.stringify({ date: '2026-12-13', timezone: 'Asia/Tokyo', node: process.version, note: 'Standard Scan only. Node timings after warmup, not device/browser guarantees.', results, regression: regressionSummary }, null, 2)}\n`);
  }
}
