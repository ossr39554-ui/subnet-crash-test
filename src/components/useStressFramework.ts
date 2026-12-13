import { useState } from 'react';
import { createDefaultStressTestRanges } from '../data/presets';
import { compareStressResults, findCriticalBoundary, generateStressScenarios, runRiskHeatmap, runStressScenario, summarizeStressTests } from '../engine';
import type { BatchRegressionResult, CriticalBoundaryResult, HeatmapResult, MechanismConfig, MinerStrategy, StressExperimentResult, StressTestResult } from '../engine';

interface StressReport {
  batch: StressTestResult;
  matrix: HeatmapResult;
  boundary: CriticalBoundaryResult;
  timings: { batchMs: number; matrixMs: number; boundaryMs: number; wallMs: number; maxChunkMs: number };
}
interface RegressionReport {
  result: BatchRegressionResult;
  baselineLabel: string;
  wallMs: number;
  computeMs: number;
  maxChunkMs: number;
}
export interface StressFramework {
  report: StressReport | null;
  regression: RegressionReport | null;
  running: boolean;
  progress: string;
  error: string | null;
  runStress: () => Promise<void>;
  runRegression: () => Promise<void>;
}

async function chunkedBatch(config: MechanismConfig, miners: MinerStrategy[], onProgress: (done: number) => void): Promise<{ result: StressTestResult; computeMs: number; maxChunkMs: number }> {
  const ranges = createDefaultStressTestRanges();
  const scenarios = generateStressScenarios(config, ranges);
  const experiments: StressExperimentResult[] = [];
  let computeMs = 0;
  let maxChunkMs = 0;
  for (let index = 0; index < scenarios.length; index += 12) {
    const start = performance.now();
    for (const scenario of scenarios.slice(index, index + 12)) experiments.push(runStressScenario(config, miners, scenario));
    const elapsed = performance.now() - start;
    computeMs += elapsed;
    maxChunkMs = Math.max(maxChunkMs, elapsed);
    onProgress(experiments.length);
    await new Promise<void>((resolve: () => void): void => { window.setTimeout(resolve, 0); });
  }
  const start = performance.now();
  const result = summarizeStressTests(config, miners, ranges, experiments);
  return { result, computeMs: computeMs + performance.now() - start, maxChunkMs };
}

/** Browser scheduling is separate from the synchronous, deterministic economic engine. */
export function useStressFramework(config: MechanismConfig, miners: MinerStrategy[], baselineConfig: MechanismConfig, baselineLabel: string): StressFramework {
  const [report, setReport] = useState<StressReport | null>(null);
  const [regression, setRegression] = useState<RegressionReport | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState<string | null>(null);

  const runStress = async (): Promise<void> => {
    if (running) return;
    setRunning(true); setError(null); setProgress('准备 Standard Scan');
    const snapshot = structuredClone({ config, miners });
    const start = performance.now();
    try {
      const batch = await chunkedBatch(snapshot.config, snapshot.miners, (done: number): void => setProgress(`Standard Scan ${done} / 324`));
      const matrixStart = performance.now();
      const matrix = runRiskHeatmap(snapshot.config, snapshot.miners);
      const matrixMs = performance.now() - matrixStart;
      const boundaryStart = performance.now();
      const boundary = findCriticalBoundary(snapshot.config, snapshot.miners);
      const boundaryMs = performance.now() - boundaryStart;
      setReport({ batch: batch.result, matrix, boundary, timings: { batchMs: batch.computeMs, matrixMs, boundaryMs, wallMs: performance.now() - start, maxChunkMs: batch.maxChunkMs } });
      setProgress('Standard Scan 完成：324 + 20 + 37 个独立实验');
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : '压力测试失败');
    } finally { setRunning(false); }
  };

  const runRegression = async (): Promise<void> => {
    if (running) return;
    setRunning(true); setError(null);
    const snapshot = structuredClone({ config, miners, baselineConfig, baselineLabel });
    const start = performance.now();
    try {
      const before = await chunkedBatch({ ...snapshot.baselineConfig, seed: snapshot.config.seed }, snapshot.miners, (done: number): void => setProgress(`Baseline ${done} / 324`));
      const after = await chunkedBatch(snapshot.config, snapshot.miners, (done: number): void => setProgress(`Current ${done} / 324`));
      const result = compareStressResults(before.result, after.result);
      setRegression({ result, baselineLabel: snapshot.baselineLabel, wallMs: performance.now() - start,
        computeMs: before.computeMs + after.computeMs, maxChunkMs: Math.max(before.maxChunkMs, after.maxChunkMs) });
      setProgress('批量回归完成：648 个独立实验');
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : '批量回归失败');
    } finally { setRunning(false); }
  };
  return { report, regression, running, progress, error, runStress, runRegression };
}
