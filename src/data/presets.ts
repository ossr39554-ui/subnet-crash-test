import type { MechanismConfig, MechanismPreset, StressTestRanges } from '../engine/types';

type ImmutablePreset = Readonly<Omit<MechanismPreset, 'config'>> & {
  readonly config: Readonly<MechanismConfig>;
};

export const VULNERABLE_PRESET: ImmutablePreset = Object.freeze({
  id: 'vulnerable', name: 'Vulnerable Mechanism',
  description: 'A speed-heavy baseline using public accuracy and apparent completeness.',
  config: Object.freeze({
    accuracyWeight: 0.30, speedWeight: 0.50, completenessWeight: 0.20,
    qualityThreshold: 0, rewardExponent: 1, rewardPool: 1000,
    hiddenTestEnabled: false, contentValidationEnabled: false, sybilMultiplier: 10, seed: 42,
  }),
});

export const MITIGATED_PRESET: ImmutablePreset = Object.freeze({
  id: 'mitigated', name: 'Mitigated Mechanism',
  description: 'A candidate mitigation using accuracy, quality gates and validation. Not yet evaluated.',
  config: Object.freeze({
    accuracyWeight: 0.70, speedWeight: 0.10, completenessWeight: 0.20,
    qualityThreshold: 75, rewardExponent: 2, rewardPool: 1000,
    hiddenTestEnabled: true, contentValidationEnabled: true, sybilMultiplier: 10, seed: 42,
  }),
});

export const MECHANISM_PRESETS: readonly ImmutablePreset[] = Object.freeze([
  VULNERABLE_PRESET, MITIGATED_PRESET,
]);

export const DEFAULT_STRESS_TEST_RANGES: Readonly<{
  [Key in keyof StressTestRanges]: readonly number[];
}> = Object.freeze({
  sybilMultipliers: Object.freeze([1, 5, 10, 20]),
  rewardPools: Object.freeze([500, 1000, 2000]),
  adversarialCostMultipliers: Object.freeze([0.5, 1, 2]),
  honestCostMultipliers: Object.freeze([0.8, 1, 1.5]),
  performancePerturbations: Object.freeze([-0.1, 0, 0.1]),
});

export function createPresetConfig(preset: ImmutablePreset = VULNERABLE_PRESET): MechanismConfig {
  return { ...preset.config };
}

export function createDefaultStressTestRanges(): StressTestRanges {
  return {
    sybilMultipliers: [...DEFAULT_STRESS_TEST_RANGES.sybilMultipliers],
    rewardPools: [...DEFAULT_STRESS_TEST_RANGES.rewardPools],
    adversarialCostMultipliers: [...DEFAULT_STRESS_TEST_RANGES.adversarialCostMultipliers],
    honestCostMultipliers: [...DEFAULT_STRESS_TEST_RANGES.honestCostMultipliers],
    performancePerturbations: [...DEFAULT_STRESS_TEST_RANGES.performancePerturbations],
  };
}
