import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDefaultMiners } from '../src/data/miners.js';
import { createPresetConfig, MITIGATED_PRESET, VULNERABLE_PRESET } from '../src/data/presets.js';
import { runSimulation } from '../src/engine/index.js';
import type { TestResult } from '../src/engine/types.js';
import { localizeEngineText } from '../src/utils/presentation.js';

for (const preset of [VULNERABLE_PRESET, MITIGATED_PRESET]) {
  test(`Chinese diagnostic presentation preserves all numeric evidence: ${preset.id}`, (): void => {
    const result = runSimulation(createPresetConfig(preset), createDefaultMiners());
    const evidence = [...result.tests.map((check: TestResult): string => check.explanation), result.adaptiveExploit!.summary];
    for (const original of evidence) {
      const translated = localizeEngineText(original);
      assert.match(translated, /[\u4e00-\u9fff]/u);
      assert.doesNotMatch(translated, /Observed|assumed|accuracy|candidate|profit|certificate|supported/);
      assert.deepEqual(translated.match(/-?\d+(?:\.\d+)?/g), original.match(/-?\d+(?:\.\d+)?/g));
    }
  });
}

test('Chinese unavailable reasons retain budget and allocation distinctions', (): void => {
  const config = { ...createPresetConfig(MITIGATED_PRESET), qualityThreshold: 100 };
  const result = runSimulation(config, createDefaultMiners());
  assert.equal(result.allocationStatus, 'none');
  assert.match(localizeEngineText(result.warnings[0]), /全部未分配.*成本仍计入/u);
  const vulnerable = runSimulation(createPresetConfig(VULNERABLE_PRESET), createDefaultMiners());
  const unavailable = vulnerable.adaptiveExploit!.bestExploitCandidate!.comparisons!.sameBudget;
  assert.equal(unavailable.status, 'N/A');
  assert.match(localizeEngineText(unavailable.reason), /预算不足/u);
});
