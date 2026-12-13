/**
 * Phase 02: pure accuracy/completeness selection, weighted scores and quality gate.
 * Input: MechanismConfig + MinerStrategy. Output: numeric scores (0–100).
 * Hidden accuracy = 0.2 public + 0.8 hidden; validation selects effective completeness.
 * Shared primitives added for the Phase 01 Adaptive Exploit Finder increment.
 */
import type { MechanismConfig, MinerResult, MinerStrategy } from './types';

export type MinerScore = Pick<MinerResult,
  'effectiveAccuracy' | 'effectiveCompleteness' | 'rawScore' | 'score' | 'eligible'>;

import { validateMechanism, validateMiner } from './validation.js';
export { validateMechanism } from './validation.js';

/** Scores use 0–100; content quality and operating cost remain separate. */
export function scoreMiner(config: MechanismConfig, miner: MinerStrategy): MinerScore {
  validateMechanism(config);
  validateMiner(miner);
  const effectiveAccuracy = config.hiddenTestEnabled
    ? 0.2 * miner.publicAccuracy + 0.8 * miner.hiddenAccuracy
    : miner.publicAccuracy;
  const effectiveCompleteness = config.contentValidationEnabled
    ? miner.validatedCompletenessScore : miner.completenessScore;
  const rawScore = config.accuracyWeight * effectiveAccuracy
    + config.speedWeight * miner.speedScore
    + config.completenessWeight * effectiveCompleteness;
  const eligible = effectiveAccuracy >= config.qualityThreshold;
  return { effectiveAccuracy, effectiveCompleteness, rawScore, score: eligible ? rawScore : 0, eligible };
}
