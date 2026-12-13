import type { MechanismConfig } from '../engine/types';
import { MITIGATED_PRESET, VULNERABLE_PRESET } from '../data/presets.js';

export type WeightKey = 'accuracyWeight' | 'speedWeight' | 'completenessWeight';
export type ActivePresetId = 'vulnerable' | 'mitigated' | 'custom';

const WEIGHT_KEYS: readonly WeightKey[] = ['accuracyWeight', 'speedWeight', 'completenessWeight'];

/**
 * Deterministically adjust one weight percentage (0–100) while keeping all three
 * integer percentages non-negative and summing to exactly 100%.
 */
export function updateLinkedWeights(
  config: MechanismConfig,
  changedKey: WeightKey,
  rawPercent: number,
): Pick<MechanismConfig, WeightKey> {
  const targetPct = Math.max(0, Math.min(100, Math.round(rawPercent)));
  const remaining = 100 - targetPct;
  const otherKeys = WEIGHT_KEYS.filter((key: WeightKey): boolean => key !== changedKey);
  const [firstKey, secondKey] = otherKeys;

  const currentFirst = Math.round(config[firstKey] * 100);
  const currentSecond = Math.round(config[secondKey] * 100);
  const currentOtherSum = currentFirst + currentSecond;

  let nextFirst: number;
  let nextSecond: number;

  if (currentOtherSum > 0) {
    nextFirst = Math.round((currentFirst / currentOtherSum) * remaining);
    nextSecond = remaining - nextFirst;
  } else {
    nextFirst = Math.ceil(remaining / 2);
    nextSecond = remaining - nextFirst;
  }

  const nextPcts: Record<WeightKey, number> = {
    accuracyWeight: 0,
    speedWeight: 0,
    completenessWeight: 0,
  };
  nextPcts[changedKey] = targetPct;
  nextPcts[firstKey] = Math.max(0, nextFirst);
  nextPcts[secondKey] = Math.max(0, nextSecond);

  return {
    accuracyWeight: Number((nextPcts.accuracyWeight / 100).toFixed(2)),
    speedWeight: Number((nextPcts.speedWeight / 100).toFixed(2)),
    completenessWeight: Number((nextPcts.completenessWeight / 100).toFixed(2)),
  };
}

export function configsMatch(a: Readonly<MechanismConfig>, b: Readonly<MechanismConfig>): boolean {
  const eps = 1e-6;
  return (
    Math.abs(a.accuracyWeight - b.accuracyWeight) <= eps
    && Math.abs(a.speedWeight - b.speedWeight) <= eps
    && Math.abs(a.completenessWeight - b.completenessWeight) <= eps
    && Math.abs(a.qualityThreshold - b.qualityThreshold) <= eps
    && Math.abs(a.rewardExponent - b.rewardExponent) <= eps
    && Math.abs(a.rewardPool - b.rewardPool) <= eps
    && a.hiddenTestEnabled === b.hiddenTestEnabled
    && a.contentValidationEnabled === b.contentValidationEnabled
    && a.sybilMultiplier === b.sybilMultiplier
    && a.seed === b.seed
  );
}

export function detectActivePreset(config: Readonly<MechanismConfig>): ActivePresetId {
  if (configsMatch(config, VULNERABLE_PRESET.config)) return 'vulnerable';
  if (configsMatch(config, MITIGATED_PRESET.config)) return 'mitigated';
  return 'custom';
}

export function presetDisplayName(presetId: ActivePresetId): string {
  if (presetId === 'vulnerable') return '脆弱机制 A';
  if (presetId === 'mitigated') return '候选缓解机制 B';
  return '自定义机制';
}
