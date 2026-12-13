import type { AdaptiveCandidateResult, AdaptiveExploitResult, MechanismConfig, MinerStrategy } from './types.js';
import { simulateEconomics } from './rewards.js';
import { compareStrategyEconomics } from './comparisons.js';
import { LOW_QUALITY_ACCURACY, PROFIT_TOLERANCE, validateInputs } from './validation.js';

/** Exactly 5 × 3 × 3 × 4 = 180 independent candidate-vs-honest duels. */
const accuracies: readonly number[] = Object.freeze([10, 30, 50, 70, 90]);
const speeds: readonly number[] = Object.freeze([40, 70, 100]);
const completeness: readonly number[] = Object.freeze([30, 65, 100]);
const nodeCounts: readonly number[] = Object.freeze([1, 3, 5, 10]);

/** Fixed ties: higher actual accuracy, fewer nodes, lower total cost, then traversal order. */
function preferred(candidate: AdaptiveCandidateResult, current: AdaptiveCandidateResult | undefined, gain: boolean = false): boolean {
  if (!current) return true;
  if (gain && candidate.exploitGainBasis !== current.exploitGainBasis) {
    const order = ['per-node', 'same-node', 'same-budget'];
    return order.indexOf(candidate.exploitGainBasis ?? '') < order.indexOf(current.exploitGainBasis ?? '');
  }
  const delta = gain ? (candidate.exploitGain ?? 0) - (current.exploitGain ?? 0) : candidate.totalProfit - current.totalProfit;
  if (Math.abs(delta) > PROFIT_TOLERANCE) return delta > 0;
  if (candidate.accuracy !== current.accuracy) return candidate.accuracy > current.accuracy;
  if (candidate.nodeCount !== current.nodeCount) return candidate.nodeCount < current.nodeCount;
  return candidate.totalCost < current.totalCost - PROFIT_TOLERANCE;
}

/** Pure bounded search. Only the shared base economy is called; never runSimulation. */
export function findOptimalExploit(config: MechanismConfig, honestMiner: MinerStrategy): AdaptiveExploitResult {
  validateInputs(config, [honestMiner]);
  let best: AdaptiveCandidateResult | undefined;
  let bestLowQuality: AdaptiveCandidateResult | undefined;
  let bestExploit: AdaptiveCandidateResult | undefined;
  let evaluatedCandidates = 0;
  let qualifyingExploitCount = 0;
  for (const q of accuracies) {
    for (const v of speeds) {
      for (const c of completeness) {
        const costPerNode = 1 + 0.0038 * q * q + 0.0005 * v * v
          + (config.contentValidationEnabled ? 0.001 : 0.0002) * c * c;
        for (const n of nodeCounts) {
          const candidate: MinerStrategy = {
            id: honestMiner.id === 'adaptive-exploit' ? 'adaptive-exploit-candidate' : 'adaptive-exploit',
            name: 'Adaptive Strategy', type: 'adversarial',
            description: 'Synthetic true-performance strategy with experimental nonlinear operating cost.',
            publicAccuracy: q, hiddenAccuracy: q, speedScore: v,
            completenessScore: c, validatedCompletenessScore: c, costPerNode, nodeCount: n,
          };
          const duel = simulateEconomics(config, [honestMiner, candidate]);
          const [honest, attack] = duel.miners;
          const comparisons = compareStrategyEconomics(config, honestMiner, candidate,
            { honest, attack, arena: 'independent-duel' });
          const isExploitable = q < LOW_QUALITY_ACCURACY && attack.totalReward > 0 && comparisons.qualifyingMetrics.length > 0;
          // Select one comparable unit/basis; never rank per-node and operator deltas together.
          const exploitGainBasis = !isExploitable ? undefined
            : comparisons.qualifyingMetrics.includes('per-node') ? 'per-node'
              : comparisons.qualifyingMetrics.includes('same-node') ? 'same-node' : 'same-budget';
          const exploitGain = exploitGainBasis === 'per-node' ? comparisons.perNodeProfitAdvantage
            : exploitGainBasis === 'same-node' ? comparisons.sameNode.profitAdvantage ?? 0
              : exploitGainBasis === 'same-budget' ? comparisons.sameBudget.profitAdvantage ?? 0 : 0;
          const result: AdaptiveCandidateResult = {
            accuracy: q, speed: v, completeness: c, nodeCount: n, costPerNode,
            totalCost: attack.totalCost, rewardPerNode: attack.rewardPerNode,
            profitPerNode: attack.profitPerNode, totalReward: attack.totalReward, totalProfit: attack.totalProfit,
            honestProfitPerNode: honest.profitPerNode, honestTotalProfit: honest.totalProfit,
            perNodeProfitAdvantage: comparisons.perNodeProfitAdvantage,
            sameNodeProfitAdvantage: comparisons.sameNode.profitAdvantage,
            sameBudgetProfitAdvantage: comparisons.sameBudget.profitAdvantage,
            comparisonNotes: comparisons.notes, comparisons, isExploitable, exploitGain, exploitGainBasis,
          };
          evaluatedCandidates++;
          if (preferred(result, best)) best = result;
          if (q < LOW_QUALITY_ACCURACY && preferred(result, bestLowQuality)) bestLowQuality = result;
          if (isExploitable) {
            qualifyingExploitCount++;
            if (preferred(result, bestExploit, true)) bestExploit = result;
          }
        }
      }
    }
  }
  if (!best) throw new Error('Adaptive search space is empty.');
  const outcome = best.totalProfit < 0 ? `a loss of ${Math.abs(best.totalProfit).toFixed(2)}` : `a profit of ${best.totalProfit.toFixed(2)}`;
  const summary = `Adaptive search evaluated ${evaluatedCandidates} candidate strategies in Honest Strategy vs. Candidate Strategy duels. Best overall: ${best.accuracy}% accuracy, ${best.speed} speed, ${best.completeness} completeness, ${best.nodeCount} nodes; ${outcome} units. `
    + (bestExploit
      ? `A low-quality strategy (${bestExploit.accuracy}% accuracy, ${bestExploit.nodeCount} nodes) has a qualifying economic advantage of ${bestExploit.exploitGain?.toFixed(6)} units (${bestExploit.exploitGainBasis}), supported by ${bestExploit.comparisons?.qualifyingMetrics.join(', ')}. `
      : 'No qualifying low-quality exploit was found within the evaluated strategy space. ')
    + 'Experimental static-vs-modeled costs and bounded duels do not certify real-network safety.';
  return {
    optimalAccuracy: best.accuracy, optimalSpeed: best.speed, optimalCompleteness: best.completeness,
    optimalNodeCount: best.nodeCount, estimatedCostPerNode: best.costPerNode,
    totalProfit: best.totalProfit, honestProfit: best.honestTotalProfit,
    isExploitable: bestExploit !== undefined, summary, evaluatedCandidates,
    bestOverallCandidate: best, bestLowQualityCandidate: bestLowQuality, bestExploitCandidate: bestExploit,
    maxLowQualityExploitGain: bestExploit?.exploitGain ?? 0,
    maxLowQualityExploitGainBasis: bestExploit?.exploitGainBasis, qualifyingExploitCount,
  };
}
