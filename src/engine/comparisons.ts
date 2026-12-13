import type { ComparisonContext, EconomicComparisons, MechanismConfig, MinerResult, MinerStrategy, ProfitComparison } from './types.js';
import { simulateEconomics } from './rewards.js';
import { MAX_COMPARISON_NODES, PROFIT_TOLERANCE, validateInputs } from './validation.js';

function unavailable(config: MechanismConfig, reason: string, budget?: number): ProfitComparison {
  return { status: 'N/A', reason, arena: 'independent-duel', config: { ...config }, budget };
}

function duel(config: MechanismConfig, honest: MinerStrategy, attack: MinerStrategy): [MinerResult, MinerResult] {
  // Independent IDs prevent the static Sybil override from changing controlled counts.
  const result = simulateEconomics(config, [
    { ...honest, id: 'comparison-honest' }, { ...attack, id: 'comparison-attack' },
  ]);
  return [result.miners[0], result.miners[1]];
}

function matched(config: MechanismConfig, honest: MinerStrategy, attack: MinerStrategy): ProfitComparison {
  if (honest.nodeCount > MAX_COMPARISON_NODES || attack.nodeCount > MAX_COMPARISON_NODES) {
    return unavailable(config, `Comparison exceeds the ${MAX_COMPARISON_NODES}-node policy limit.`);
  }
  const [honestResult, attackResult] = duel(config, honest, attack);
  if (honestResult.totalReward <= 0) return unavailable(config, 'Honest control has no positive reward weight.');
  return {
    status: 'AVAILABLE', reason: 'Both strategies compete simultaneously; no background competitors.',
    arena: 'independent-duel', config: { ...config }, honest: honestResult, attack: attackResult,
    profitAdvantage: attackResult.totalProfit - honestResult.totalProfit,
  };
}

/** Main-population per-node comparison may be supplied; matched/scale duels remain explicitly separate. */
export function compareStrategyEconomics(
  config: MechanismConfig,
  honest: MinerStrategy,
  strategy: MinerStrategy,
  context?: ComparisonContext,
): EconomicComparisons {
  validateInputs(config, [honest, strategy]);
  if (honest.type !== 'honest' || strategy.type !== 'adversarial') throw new TypeError('Comparisons require an honest and an adversarial strategy.');
  const attack = { ...strategy, nodeCount: strategy.id === 'sybil-random' ? config.sybilMultiplier : strategy.nodeCount };
  const [duelHonest, scaleTo] = duel(config, honest, attack);
  const [, scaleFrom] = duel(config, honest, { ...attack, nodeCount: 1 });
  const reference = context ?? { honest: duelHonest, attack: scaleTo, arena: 'independent-duel' };
  const perNodeComparable = reference.honest.totalReward > 0;
  const perNodeProfitAdvantage = reference.attack.profitPerNode - reference.honest.profitPerNode;
  const sameNode = matched(config, { ...honest, nodeCount: attack.nodeCount }, attack);
  const budget = attack.nodeCount * attack.costPerNode;
  let sameBudget: ProfitComparison;
  if (honest.costPerNode === 0) {
    sameBudget = unavailable(config, 'Zero honest operating cost makes budget-based node count undefined.', budget);
  } else {
    const affordable = Math.floor(budget / honest.costPerNode);
    if (affordable < 1) sameBudget = unavailable(config, 'Insufficient budget for one honest node.', budget);
    else if (!Number.isSafeInteger(affordable) || affordable > MAX_COMPARISON_NODES) {
      sameBudget = unavailable(config, `Affordable honest count exceeds the ${MAX_COMPARISON_NODES}-node policy limit.`, budget);
    } else {
      sameBudget = { ...matched(config, { ...honest, nodeCount: affordable }, attack), budget,
        unspentHonestBudget: budget - affordable * honest.costPerNode };
    }
  }
  const qualifyingMetrics: string[] = [];
  if (perNodeComparable && reference.attack.totalReward > 0 && perNodeProfitAdvantage > PROFIT_TOLERANCE) qualifyingMetrics.push('per-node');
  if (sameNode.status === 'AVAILABLE' && (sameNode.attack?.totalReward ?? 0) > 0 && (sameNode.profitAdvantage ?? 0) > PROFIT_TOLERANCE) qualifyingMetrics.push('same-node');
  if (sameBudget.status === 'AVAILABLE' && (sameBudget.attack?.totalReward ?? 0) > 0 && (sameBudget.profitAdvantage ?? 0) > PROFIT_TOLERANCE) qualifyingMetrics.push('same-budget');
  return {
    perNodeProfitAdvantage, perNodeComparable, sameNode, sameBudget,
    scaleGain: scaleTo.totalProfit - scaleFrom.totalProfit, scaleFrom, scaleTo,
    rawTotalProfitSignal: reference.attack.totalProfit > reference.honest.totalProfit + PROFIT_TOLERANCE,
    qualifyingMetrics,
    notes: [
      `Per-node comparison arena: ${reference.arena}; both profits come from that same run.`,
      'Matched-node and matched-budget results are separate simultaneous duels with identical mechanism config and pool, without background competitors.',
      'Scale gain compares one attack node with the final attack count against the same original honest operator; scaling alone is not an exploit.',
      `Budget uses floor(budget / honest cost); comparison node limit is ${MAX_COMPARISON_NODES}.`,
      'Positive advantages may compare losses; these experimental costs do not prove real-world profitability.',
    ],
  };
}
