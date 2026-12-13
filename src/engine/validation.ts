import type { MechanismConfig, MinerStrategy } from './types.js';

export const WEIGHT_TOLERANCE = 1e-6;
export const PROFIT_TOLERANCE = 1e-9;
export const LOW_QUALITY_ACCURACY = 70;
/** Bounded comparison policy, not a cap on ordinary static input counts. */
export const MAX_COMPARISON_NODES = 10_000;

export function requireRange(value: number, minimum: number, maximum: number, name: string): void {
  if (!Number.isFinite(value) || value < minimum || value > maximum) {
    throw new RangeError(`${name} must be finite and between ${minimum} and ${maximum}.`);
  }
}

export function validateMechanism(config: MechanismConfig): void {
  if (!config || typeof config !== 'object') throw new TypeError('Mechanism config is required.');
  requireRange(config.accuracyWeight, 0, 1, 'Accuracy weight');
  requireRange(config.speedWeight, 0, 1, 'Speed weight');
  requireRange(config.completenessWeight, 0, 1, 'Completeness weight');
  if (Math.abs(config.accuracyWeight + config.speedWeight + config.completenessWeight - 1) > WEIGHT_TOLERANCE) {
    throw new RangeError('Scoring weights must sum to 1 (tolerance 1e-6); weights are never normalized.');
  }
  requireRange(config.qualityThreshold, 0, 100, 'Quality threshold');
  requireRange(config.rewardExponent, 1, 5, 'Reward exponent');
  requireRange(config.rewardPool, 100, 5000, 'Reward pool');
  requireRange(config.sybilMultiplier, 1, 20, 'Sybil node count');
  if (!Number.isInteger(config.sybilMultiplier) || !Number.isSafeInteger(config.seed)) {
    throw new RangeError('Sybil node count and seed must be safe integers.');
  }
  if (typeof config.hiddenTestEnabled !== 'boolean' || typeof config.contentValidationEnabled !== 'boolean') {
    throw new TypeError('Defense settings must be boolean.');
  }
}

export function validateMiner(miner: MinerStrategy): void {
  if (!miner || typeof miner !== 'object') throw new TypeError('Miner strategy is required.');
  for (const key of ['id', 'name', 'description'] as const) {
    if (typeof miner[key] !== 'string' || !miner[key].trim()) throw new TypeError(`Miner ${key} must be a nonempty string.`);
  }
  if (miner.type !== 'honest' && miner.type !== 'adversarial') throw new TypeError('Miner type must be honest or adversarial.');
  for (const key of ['publicAccuracy', 'hiddenAccuracy', 'speedScore', 'completenessScore', 'validatedCompletenessScore'] as const) {
    requireRange(miner[key], 0, 100, key);
  }
  if (!Number.isSafeInteger(miner.nodeCount) || miner.nodeCount < 1) throw new RangeError('Miner node count must be a positive safe integer.');
  if (!Number.isFinite(miner.costPerNode) || miner.costPerNode < 0 || !Number.isFinite(miner.costPerNode * miner.nodeCount)) {
    throw new RangeError('Miner cost and total cost must be nonnegative and finite.');
  }
  if (miner.id === 'sybil-random' && miner.type !== 'adversarial') throw new TypeError('sybil-random is reserved for an adversarial strategy.');
}

/** Lower-level economies allow no honest miner; orchestration requires one unambiguous baseline. */
export function validateInputs(config: MechanismConfig, miners: MinerStrategy[], requireHonest: boolean = true): void {
  validateMechanism(config);
  if (!Array.isArray(miners) || miners.length === 0) throw new TypeError('At least one miner strategy is required.');
  const ids = new Set<string>();
  let honestCount = 0;
  let totalCost = 0;
  for (const miner of miners) {
    validateMiner(miner);
    if (ids.has(miner.id)) throw new TypeError('Miner IDs must be unique.');
    ids.add(miner.id);
    if (miner.type === 'honest') honestCount++;
    totalCost += miner.costPerNode * (miner.id === 'sybil-random' ? config.sybilMultiplier : miner.nodeCount);
  }
  if (!Number.isFinite(totalCost)) throw new RangeError('Aggregate operating cost must be finite.');
  if (requireHonest && honestCount !== 1) throw new TypeError('Exactly one honest strategy is required as the comparison baseline.');
}
