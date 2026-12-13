import { validatePhase04 } from './validate-stress.js';
import { performance } from 'node:perf_hooks';
import { writeFileSync } from 'node:fs';
import { cpus, platform, arch } from 'node:os';
import { createDefaultMiners } from '../src/data/miners.js';
import { createPresetConfig, VULNERABLE_PRESET, MITIGATED_PRESET } from '../src/data/presets.js';
import { runSimulation, simulateEconomics, findOptimalExploit } from '../src/engine/index.js';
import type { MechanismPreset, MinerResult, SimulationResult, TestResult } from '../src/engine/index.js';

interface Timing {
  warmupRuns: number;
  measuredRuns: number;
  medianMs: number;
  p95Ms: number;
  meanMs: number;
}

function measure(action: () => unknown): Timing {
  const warmupRuns = 30;
  const measuredRuns = 200;
  for (let i = 0; i < warmupRuns; i++) action();
  const times: number[] = [];
  for (let i = 0; i < measuredRuns; i++) {
    const start = performance.now();
    action();
    times.push(performance.now() - start);
  }
  times.sort((a: number, b: number): number => a - b);
  return { warmupRuns, measuredRuns, medianMs: (times[99] + times[100]) / 2,
    p95Ms: times[Math.ceil(measuredRuns * 0.95) - 1],
    meanMs: times.reduce((sum: number, value: number): number => sum + value, 0) / measuredRuns };
}

const miners = createDefaultMiners();
const results: Record<string, SimulationResult> = {};
const timings: Record<string, Record<string, Timing>> = {};
for (const preset of [VULNERABLE_PRESET, MITIGATED_PRESET] satisfies readonly Readonly<MechanismPreset>[]) {
  const config = createPresetConfig(preset);
  const result = runSimulation(config, miners);
  results[preset.id] = result;
  timings[preset.id] = {
    baseEconomy: measure((): unknown => simulateEconomics(config, miners)),
    staticSimulation: measure((): unknown => runSimulation(config, miners, { includeAdaptiveExploit: false })),
    adaptiveSearch: measure((): unknown => findOptimalExploit(config, miners[0])),
    completeSimulation: measure((): unknown => runSimulation(config, miners)),
  };
  console.log(`\n${preset.name} — actual engine output (virtual units)`);
  console.table(result.miners.map((miner: MinerResult): Record<string, string | number> => ({
    id: miner.minerId, accuracy: miner.effectiveAccuracy, score: miner.score, nodes: miner.nodeCount,
    rewardPerNode: miner.rewardPerNode, profitPerNode: miner.profitPerNode, totalProfit: miner.totalProfit,
    rewardShare: result.totalDistributedReward > 0 ? miner.totalReward / result.totalDistributedReward : 0,
  })));
  console.table(result.tests.map((item: TestResult): Record<string, string | number | undefined> => ({
    id: item.id, name: item.name, status: item.status, perNodeGain: item.exploitGain,
    sameNodeGain: item.comparisons?.sameNode.profitAdvantage,
    sameBudgetGain: item.comparisons?.sameBudget.profitAdvantage,
    budgetStatus: item.comparisons?.sameBudget.status,
    scaleGain: item.comparisons?.scaleGain,
  })));
  console.log(JSON.stringify(result.adaptiveExploit, null, 2));
}
const report = {
  recordedDate: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo' }).format(new Date()), timezone: 'Asia/Tokyo',
  environment: { node: process.version, platform: platform(), architecture: arch(), cpu: cpus()[0]?.model },
  note: 'Node timings on this machine after warmup, not a browser or cross-device latency guarantee. Full unrounded engine outputs follow.',
  timings, results,
};
console.log('\nMeasured timings (milliseconds):');
console.log(JSON.stringify(timings, null, 2));
if (process.argv.includes('--record')) {
  const path = new URL('../../../docs/ENGINE_VALIDATION_RESULTS.json', import.meta.url);
  // Compiled script is output/tests/scripts/validate-engine.js, relative to the repository.
  writeFileSync(path, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`Recorded ${path.pathname}`);
}

validatePhase04(process.argv.includes('--record'));
