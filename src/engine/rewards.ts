import type { MechanismConfig, MinerResult, MinerStrategy } from './types';
import { scoreMiner } from './scoring.js';
import { validateInputs } from './validation.js';

/** Economic primitives only: no vulnerability statuses, optimizer or recursion. */
export interface EconomyEvaluation {
  miners: MinerResult[];
  totalDistributedReward: number;
  undistributedReward: number;
  valid: boolean;
  allocationStatus: 'allocated' | 'none';
  warnings: string[];
}

export function simulateEconomics(config: MechanismConfig, miners: MinerStrategy[]): EconomyEvaluation {
  validateInputs(config, miners, false);
  const scored = miners.map((miner: MinerStrategy): MinerResult => {
    const nodeCount = miner.id === 'sybil-random' ? config.sybilMultiplier : miner.nodeCount;
    if (!Number.isSafeInteger(nodeCount) || nodeCount < 1) {
      throw new RangeError('Final node count must be a positive safe integer.');
    }
    const totalCost = nodeCount * miner.costPerNode;
    if (!Number.isFinite(miner.costPerNode) || miner.costPerNode < 0 || !Number.isFinite(totalCost)) {
      throw new RangeError('Node operating cost must be nonnegative and finite.');
    }
    return {
      minerId: miner.id, name: miner.name, type: miner.type, ...scoreMiner(config, miner), nodeCount,
      rewardPerNode: 0, profitPerNode: -miner.costPerNode,
      totalReward: 0, totalCost, totalProfit: -totalCost,
    };
  });
  const denominator = scored.reduce((sum: number, miner: MinerResult): number =>
    sum + miner.nodeCount * miner.score ** config.rewardExponent, 0);
  if (!Number.isFinite(denominator)) throw new RangeError('Reward denominator must be finite.');
  if (denominator === 0) {
    return {
      miners: scored, totalDistributedReward: 0, undistributedReward: config.rewardPool,
      valid: true, allocationStatus: 'none', warnings: ['No positive reward weight. The entire pool is undistributed; operating costs still apply. Reward-share comparisons are not meaningful.'],
    };
  }
  const results = scored.map((miner: MinerResult, index: number): MinerResult => {
    const rewardPerNode = config.rewardPool * (miner.score ** config.rewardExponent / denominator);
    const totalReward = miner.nodeCount * rewardPerNode;
    return { ...miner, rewardPerNode, profitPerNode: rewardPerNode - miners[index].costPerNode,
      totalReward, totalProfit: totalReward - miner.totalCost };
  });
  const totalDistributedReward = results.reduce((sum: number, miner: MinerResult): number => sum + miner.totalReward, 0);
  return { miners: results, totalDistributedReward,
    undistributedReward: Math.max(0, config.rewardPool - totalDistributedReward), valid: true, allocationStatus: 'allocated', warnings: [] };
}

/** Backward-compatible name for the Phase 01 shared primitive. */
export const evaluateEconomy = simulateEconomics;
