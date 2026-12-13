/** The single public boundary for future engine consumers. */
export type * from './types.js';
export { runSimulation } from './simulation.js';
export { runStressTests, generateStressScenarios, runStressScenario, summarizeStressTests } from './stress.js';
export { findCriticalBoundary, runRiskHeatmap } from './boundary.js';
export { runBatchRegression, compareStressResults } from './regression.js';
export { compareResults } from './analyzer.js';
export { findOptimalExploit } from './optimizer.js';
export { scoreMiner } from './scoring.js';
export { evaluateEconomy } from './rewards.js';
export type { MinerScore } from './scoring.js';
export type { EconomyEvaluation } from './rewards.js';
export { simulateEconomics } from './rewards.js';
export { analyzeVulnerabilities } from './analyzer.js';
export { compareStrategyEconomics } from './comparisons.js';
export { validateInputs, validateMechanism, validateMiner } from './validation.js';
