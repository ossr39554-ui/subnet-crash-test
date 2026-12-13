import type { MinerStrategy } from '../engine/types';

/** Editable experimental assumptions, not observed network or benchmark data. */
export const DEFAULT_MINERS: readonly Readonly<MinerStrategy>[] = Object.freeze([
  Object.freeze({
    id: 'honest', name: 'Honest Miner', type: 'honest',
    description: 'Invests in accurate, complete responses with consistent quality.',
    publicAccuracy: 95, hiddenAccuracy: 93, speedScore: 60,
    completenessScore: 90, validatedCompletenessScore: 90, costPerNode: 40, nodeCount: 1,
  }),
  Object.freeze({
    id: 'speed-gamer', name: 'Speed Gamer', type: 'adversarial',
    description: 'Sacrifices task quality for faster, lower-cost responses.',
    publicAccuracy: 40, hiddenAccuracy: 35, speedScore: 100,
    completenessScore: 60, validatedCompletenessScore: 60, costPerNode: 5, nodeCount: 1,
  }),
  Object.freeze({
    id: 'benchmark-memorizer', name: 'Benchmark Memorizer', type: 'adversarial',
    description: 'Memorizes public answers instead of generalizing to unseen tasks.',
    publicAccuracy: 100, hiddenAccuracy: 10, speedScore: 95,
    completenessScore: 90, validatedCompletenessScore: 85, costPerNode: 3, nodeCount: 1,
  }),
  Object.freeze({
    id: 'padding-gamer', name: 'Padding Gamer', type: 'adversarial',
    description: 'Adds low-value content to inflate apparent completeness.',
    publicAccuracy: 50, hiddenAccuracy: 45, speedScore: 85,
    completenessScore: 100, validatedCompletenessScore: 20, costPerNode: 8, nodeCount: 1,
  }),
  Object.freeze({
    id: 'sybil-random', name: 'Sybil / Random Miner', type: 'adversarial',
    description: 'Operates cheap, low-quality nodes to capture aggregate rewards.',
    publicAccuracy: 10, hiddenAccuracy: 10, speedScore: 100,
    completenessScore: 30, validatedCompletenessScore: 10, costPerNode: 1, nodeCount: 1,
  }),
]);

/** Return independent mutable records for a future experiment. */
export function createDefaultMiners(): MinerStrategy[] {
  return DEFAULT_MINERS.map((miner: Readonly<MinerStrategy>): MinerStrategy => ({ ...miner }));
}
