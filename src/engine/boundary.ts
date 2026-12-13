import type {
  BoundaryFinding, BoundaryPoint, BoundaryScan, CriticalBoundaryOptions, CriticalBoundaryResult,
  HeatmapResult, MechanismConfig, MinerStrategy, RiskInterval, StressExperimentResult, StressScenario,
} from './types.js';
import { runStressScenario, validateScanValues } from './stress.js';
import { validateInputs } from './validation.js';

function neutralScenario(config: MechanismConfig, id: string): StressScenario {
  return { id, sybilMultiplier: config.sybilMultiplier, rewardPool: config.rewardPool,
    adversarialCostMultiplier: 1, honestCostMultiplier: 1, performancePerturbation: 0, seed: config.seed };
}

function finding(points: BoundaryPoint[], predicate: (point: BoundaryPoint) => boolean): BoundaryFinding {
  const intervals: RiskInterval[] = [];
  let active: RiskInterval | null = null;
  for (const point of points) {
    if (predicate(point)) {
      if (active) active.end = point.value;
      else { active = { start: point.value, end: point.value }; intervals.push(active); }
    } else active = null;
  }
  const index = points.findIndex(predicate);
  return { firstRisk: index < 0 ? null : points[index], previousPoint: index > 0 ? points[index - 1] : null,
    nextPoint: index >= 0 ? points[index + 1] ?? null : null, riskAtScanStart: index === 0,
    intervals, multipleRiskIntervals: intervals.length > 1 };
}

function scan(config: MechanismConfig, miners: MinerStrategy[], parameter: BoundaryScan['parameter'], values: number[]): BoundaryScan {
  const sorted = [...values].sort((a: number, b: number): number => a - b);
  const points = sorted.map((value: number): BoundaryPoint => {
    const next = { ...config, [parameter]: value };
    return { value, experiment: runStressScenario(next, miners, neutralScenario(next, `${parameter}-${value}-s${config.seed}`)) };
  });
  const precision = sorted.length > 1 ? Math.min(...sorted.slice(1).map((value: number, index: number): number => value - sorted[index])) : 0;
  return {
    parameter, range: [sorted[0], sorted[sorted.length - 1]], precision, points,
    honestLoss: finding(points, (point: BoundaryPoint): boolean => point.experiment.honestLoss),
    lowQualityExploit: finding(points, (point: BoundaryPoint): boolean => point.experiment.status === 'FAIL'),
    anyRisk: finding(points, (point: BoundaryPoint): boolean => point.experiment.status === 'FAIL' || point.experiment.honestLoss),
    notApplicablePoints: points.filter((point: BoundaryPoint): boolean => point.experiment.status === 'N/A').length,
    noRiskIntervals: finding(points, (point: BoundaryPoint): boolean => point.experiment.status === 'PASS' && !point.experiment.honestLoss).intervals,
    notApplicableIntervals: finding(points, (point: BoundaryPoint): boolean => point.experiment.status === 'N/A').intervals,
  };
}

/** Exhaustive discrete scans, never binary search or an assumed monotonic safety threshold. */
export function findCriticalBoundary(config: MechanismConfig, miners: MinerStrategy[], options: CriticalBoundaryOptions = {}): CriticalBoundaryResult {
  validateInputs(config, miners);
  const sybilCounts = options.sybilCounts ?? Array.from({ length: 20 }, (_value: unknown, index: number): number => index + 1);
  const rewardExponents = options.rewardExponents ?? Array.from({ length: 17 }, (_value: unknown, index: number): number => 1 + index * 0.25);
  validateScanValues(sybilCounts, 1, 20, 'Boundary Sybil nodes', true);
  validateScanValues(rewardExponents, 1, 5, 'Boundary reward exponents');
  if (rewardExponents.length > 1000) throw new RangeError('Boundary exceeds the 1000-point client policy limit.');
  return { configSnapshot: { ...config }, minersSnapshot: miners.map((miner: MinerStrategy): MinerStrategy => ({ ...miner })),
    sybil: scan(config, miners, 'sybilMultiplier', sybilCounts), rewardCurve: scan(config, miners, 'rewardExponent', rewardExponents) };
}

/** Independent 4×5 matrix; preserves pool, costs, performance and all other mechanism parameters. */
export function runRiskHeatmap(config: MechanismConfig, miners: MinerStrategy[]): HeatmapResult {
  validateInputs(config, miners);
  const sybilCounts = [1, 5, 10, 20];
  const rewardExponents = [1, 2, 3, 4, 5];
  const cells: StressExperimentResult[] = [];
  for (const sybilMultiplier of sybilCounts) for (const rewardExponent of rewardExponents) {
    const next = { ...config, sybilMultiplier, rewardExponent };
    cells.push(runStressScenario(next, miners, neutralScenario(next, `heatmap-n${sybilMultiplier}-p${rewardExponent}-s${config.seed}`)));
  }
  return { configSnapshot: { ...config }, minersSnapshot: miners.map((miner: MinerStrategy): MinerStrategy => ({ ...miner })), sybilCounts, rewardExponents, cells };
}
