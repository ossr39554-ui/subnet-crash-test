import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RegressionComparison } from '../src/components/RegressionComparison.js';
import { createDefaultMiners } from '../src/data/miners.js';
import { createPresetConfig, VULNERABLE_PRESET } from '../src/data/presets.js';
import { runSimulation } from '../src/engine/index.js';

for (const changed of [false, true]) {
  test(`single-scenario identity includes miner assumptions: changed=${changed}`, (): void => {
    const config = createPresetConfig(VULNERABLE_PRESET);
    const miners = createDefaultMiners();
    const currentMiners = createDefaultMiners();
    if (changed) currentMiners[0].costPerNode *= 1.5;
    const props = {
      baseline: { label: 'A', config, miners, result: runSimulation(config, miners) },
      currentLabel: 'A', currentConfig: config, currentMiners,
      currentResult: runSimulation(config, currentMiners),
      onSaveBaseline: (): void => {}, onResetBaseline: (): void => {},
    };
    const markup = renderToStaticMarkup(createElement(RegressionComparison, props));
    assert.equal(markup.includes('当前与基线相同'), !changed);
    assert.equal(markup.includes('矿工假设不同'), changed);
  });
}
