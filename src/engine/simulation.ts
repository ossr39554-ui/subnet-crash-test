import type { MechanismConfig, MinerResult, MinerStrategy, SimulationOptions, SimulationResult } from './types.js';
import { simulateEconomics } from './rewards.js';
import { validateInputs } from './validation.js';
import { analyzeVulnerabilities } from './analyzer.js';
import { findOptimalExploit } from './optimizer.js';
export { simulateEconomics } from './rewards.js';

/** High-level orchestration only. Optimizer and diagnostics call the base economy, never this function. */
export function runSimulation(config: MechanismConfig, miners: MinerStrategy[], options: SimulationOptions = {}): SimulationResult {
  validateInputs(config, miners);
  if (!options || typeof options !== 'object' || (options.includeAdaptiveExploit !== undefined && typeof options.includeAdaptiveExploit !== 'boolean')) {
    throw new TypeError('includeAdaptiveExploit must be boolean when supplied.');
  }
  const economy = simulateEconomics(config, miners);
  const honest = miners.find((miner: MinerStrategy): boolean => miner.type === 'honest');
  const honestResult = economy.miners.find((miner: MinerResult): boolean => miner.minerId === honest?.id);
  if (!honest || !honestResult) throw new Error('Honest baseline is missing after validation.');
  const adversarialReward = economy.miners.reduce((sum: number, miner: MinerResult): number => sum + (miner.type === 'adversarial' ? miner.totalReward : 0), 0);
  const result: SimulationResult = {
    config: { ...config }, ...economy,
    tests: analyzeVulnerabilities(config, miners, economy.miners),
    honestProfit: honestResult.totalProfit, honestProfitPerNode: honestResult.profitPerNode,
    adversarialRewardShare: economy.totalDistributedReward > 0 ? Math.min(1, Math.max(0, adversarialReward / economy.totalDistributedReward)) : 0,
  };
  if (options.includeAdaptiveExploit !== false) result.adaptiveExploit = findOptimalExploit(config, honest);
  return result;
}
