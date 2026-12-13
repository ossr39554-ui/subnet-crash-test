# Architecture — Phase 05 Release Candidate

## Modules and boundaries

```text
src/engine/
  types.ts        shared public contracts
  validation.ts   config, miner, identity, cost/count and honest-baseline validation
  scoring.ts      scoreMiner (effective accuracy/completeness, raw score, quality gate)
  rewards.ts      simulateEconomics; evaluateEconomy is its compatible alias
  comparisons.ts  compareStrategyEconomics (resource controls and scale signal)
  analyzer.ts     analyzeVulnerabilities; compareResults single-scenario deltas
  optimizer.ts    findOptimalExploit (180 real candidates and three objectives)
  simulation.ts   runSimulation orchestration; re-exports simulateEconomics
  stress.ts       scenario product, static experiment execution, summaries
  index.ts        public exports, including types
src/data/
  miners.ts       frozen five-strategy assumptions and independent-copy factory
  presets.ts      unchanged frozen A/B configs, stress ranges and copy factories
src/components/
  Panel.tsx                   shared panel frame with header badges/actions
  layout/Header.tsx           brand, slogan, Local Sandbox, A/B presets, Reset, Phase 04 stress button
  layout/DashboardLayout.tsx  shell layout and footer disclaimer
  Metrics.tsx                 live 4-card KPI bar (tests passed, honest profit, attack share, adaptive status)
  MechanismEditor.tsx         interactive 9-parameter controls, linked 100% weights, tooltips & toggles
  MinerNetwork.tsx            5-strategy live network, dynamic 1–20 Sybil dots, click/hover inspector
  RewardChart.tsx             Recharts Net Profit (signed) & Revenue-vs-Cost charts with Per Operator/Node toggle
  RiskReport.tsx              ST-001..004 diagnostics (failed first) with expandable fair resource comparisons
  AdaptiveExploitCard.tsx     180-candidate showcase: Objective A/B/C cards, param profiles & duel controls
  RegressionComparison.tsx    Single-scenario before/after deltas with deep-copied baseline snapshot controls
  StressHeatmap.tsx           batch results, boundary readouts, matrix, explorer, batch regression
src/utils/
  format.ts                   presentation-only numeric, signed, percentage and gain-basis formatters
  weights.ts                  deterministic non-negative 100% weight redistribution & preset matching
scripts/validate-engine.ts  actual A/B outputs and warmed performance measurements
tests/           Node built-in assertions, compiled by tsconfig.test.json
```

The React/Vite/strict TypeScript/Tailwind v4 stack is unchanged. No dependencies were added. Economic modules import no React, DOM, state, network, external model or asynchronous APIs. Engine functions are synchronous, deterministic and input-preserving. Existing `.workbuddy/` metadata is untouched. All parameters and return types are explicit.

## Public functions

```ts
runSimulation(config: MechanismConfig, miners: MinerStrategy[], options?: SimulationOptions): SimulationResult
simulateEconomics(config: MechanismConfig, miners: MinerStrategy[]): EconomyEvaluation
evaluateEconomy(config: MechanismConfig, miners: MinerStrategy[]): EconomyEvaluation // same function
scoreMiner(config: MechanismConfig, miner: MinerStrategy): MinerScore
findOptimalExploit(config: MechanismConfig, honestMiner: MinerStrategy): AdaptiveExploitResult
analyzeVulnerabilities(config: MechanismConfig, miners: MinerStrategy[], results: MinerResult[]): TestResult[]
compareStrategyEconomics(config: MechanismConfig, honest: MinerStrategy, strategy: MinerStrategy, context?: ComparisonContext): EconomicComparisons
validateInputs(config: MechanismConfig, miners: MinerStrategy[], requireHonest?: boolean): void
validateMechanism(config: MechanismConfig): void
validateMiner(miner: MinerStrategy): void
```

Import from `src/engine/index.ts`. `ComparisonContext` is defined in types.ts; it optionally supplies a pair of results from the same main-population or independent-duel run. The analyzer supplies its actual main-population results; the optimizer supplies its actual candidate-duel results. Neither compares profits across those arenas.

Phase 04 public interfaces (types live in types.ts):

```ts
runStressTests(config, miners, ranges?): StressTestResult
findCriticalBoundary(config, miners, options?): CriticalBoundaryResult
runRiskHeatmap(config, miners): HeatmapResult
runBatchRegression(beforeConfig, afterConfig, miners, ranges?): BatchRegressionResult
compareStressResults(beforeBatch, afterBatch): BatchRegressionResult
compareResults(beforeSimulation, afterSimulation): RegressionResult
generateStressScenarios(config, ranges?): StressScenario[]
runStressScenario(config, miners, scenario): StressExperimentResult
summarizeStressTests(config, miners, ranges, experiments): StressTestResult
```

`boundary.ts` owns exhaustive independent scans and heatmap construction; `regression.ts` owns exact scenario-ID joins and matched-condition validation. Public chunk primitives let the UI schedule the same calculations without implementing economic logic. `useStressFramework.ts` performs browser-only scheduling, snapshots/progress/error handling and timings, yielding after each 12 scenarios. All engine functions stay synchronous, pure and deterministic. No Worker or dependency is needed for observed runtimes.

Each StressExperimentResult retains effective input miners, complete SimulationResult, risk/recommendation/status evidence, independent honest-loss flag and basis-labeled gains. StressTestResult adds applicable denominator/pass rate, worst cases/frequency, ranges and original snapshots. Boundary findings retain first/previous/next actual experiments, tested range/precision, disjoint risk/no-risk/N/A intervals. BatchRegressionResult retains both matched batches and all nine state transitions.

See ENGINE_VALIDATION.md → Experiment policy and limits for the authoritative perturbation, PASS/FAIL/N/A, sustainability-warning, gain-basis and override policies. Custom grids require finite unique nonempty values, n=1–20, pools=100–5000, multipliers=0–100, perturbation=−1…1; a 10,000-run client grid cap prevents accidental unbounded work. Boundary exponent lists cap at 1,000 points. Invalid input throws; it is never converted into fabricated N/A results.

## Data flow and recursion prevention

```text
runSimulation
  ├─ validateInputs (exactly one honest strategy)
  ├─ simulateEconomics → validateInputs(requireHonest=false) → scoreMiner
  ├─ analyzeVulnerabilities → compareStrategyEconomics → simulateEconomics
  └─ findOptimalExploit (unless includeAdaptiveExploit=false)
       ├─ simulateEconomics (one honest strategy vs. one candidate)
       └─ compareStrategyEconomics → simulateEconomics
```

`rewards.ts`, `scoring.ts`, `validation.ts`, `comparisons.ts` and `optimizer.ts` never import/call the high-level `runSimulation`. The dependency graph is acyclic. The base economy does not perform diagnosis or search. Future batch tests can call `runSimulation(config, miners, { includeAdaptiveExploit: false })` for static diagnosis, or `simulateEconomics` for allocation alone. The Phase 04 runner always disables adaptive search; its independent heatmap and boundary points do likewise.

## Validation and errors

Invalid inputs throw descriptive TypeError/RangeError before results are returned. Weights must each be finite in 0–1 and sum to 1 within `1e-6`; never normalize silently. Threshold: 0–100; exponent: 1–5; reward pool: 100–5000; Sybil count: integer 1–20; seed: safe integer; defense fields: booleans. Scores must be finite in 0–100. IDs/names/descriptions are required nonempty strings; IDs are unique. Types are honest/adversarial. Costs must be nonnegative and finite, counts positive safe integers, individual/aggregate costs finite. Validate the original node count even when Sybil overrides it. `sybil-random` is reserved for the adversarial strategy.

`runSimulation` requires exactly one honest baseline; missing or ambiguous honest controls throw rather than fabricate comparisons. The base economy permits any nonempty strategy population, including no honest miner, because it makes no comparative risk claims. Search requires a valid honest input. The optional optimizer switch must be a boolean.

Valid inputs with all zero reward weights are **valid experiments**: `valid=true`, `allocationStatus='none'`, zero rewards, the full pool undistributed, all costs retained, and an explicit warning that reward-share comparisons have no practical meaning. This supersedes Phase 01's `valid=false` no-allocation convention. With no positive-reward honest control, static checks return N/A; search cannot confirm an unsupported exploit.

## Units and economic model

- Weights and reward shares: fractions 0–1. Quality scores/threshold: 0–100.
- Counts: positive integers; `sybilMultiplier` replaces the final `sybil-random` count. It is never multiplied by an existing count.
- Rewards/costs/profits/advantages: virtual units, never TAO. No official Bittensor/Yuma reward formula is claimed.
- `SimulationResult.honestProfit` now means the honest **operator's total profit** (Phase 02 requested semantic correction). `honestProfitPerNode` and the honest MinerResult expose the separate per-node value. Update any future consumer of the old Phase 01 assumption.
- `AdaptiveExploitResult.honestProfit` is the honest operator's total profit in the **best-overall independent duel**, never the static-population value.
- `MinerResult.score` is the quality-gated effective score; `rawScore` remains available. No computational rounding is performed.

```text
Q = hiddenTestEnabled ? 0.2*publicAccuracy + 0.8*hiddenAccuracy : publicAccuracy
C = contentValidationEnabled ? validatedCompletenessScore : completenessScore
rawScore = accuracyWeight*Q + speedWeight*speedScore + completenessWeight*C
eligible = Q >= qualityThreshold
score = eligible ? rawScore : 0
weightPerNode = score^rewardExponent
D = sum(nodeCount*weightPerNode)
rewardPerNode = D > 0 ? rewardPool*weightPerNode/D : 0
totalReward = nodeCount*rewardPerNode
totalCost = nodeCount*costPerNode
profitPerNode = rewardPerNode-costPerNode
totalProfit = totalReward-totalCost
adversarialRewardShare = distributed > 0 ? adversarialRewards/distributed : 0
```

For D>0, total reward equals the pool within floating-point tolerance; per-node/group reward and cost/profit identities hold. Invalid numbers are rejected, and valid results remain finite. Below-gate miners still pay costs. A zero-score miner can be eligible at threshold zero but receives no reward. Profit/risk tolerance is `1e-9` virtual units. Seed is validated and preserved; this deterministic model needs no random samples.

## Static diagnosis and fairness

ST-001 Speed Gaming, ST-002 Benchmark Memorization, ST-003 Content Padding and ST-004 Sybil Scaling return TestResult with PASS/FAIL/N/A, severity, per-node exploitGain, English explanation/recommendation and optional comparisons. Missing strategies or no scored/rewarded honest control: N/A. FAIL requires positive attack rewards, low actual contribution and economic advantage. PASS means no qualifying issue in that scenario, never certification. Failed checks have high severity; other results use low severity.

Assumed actual task quality uses `hiddenAccuracy < 70` independently of public evaluation settings. Padding also counts validated completeness <70 as low contribution. Observed effective accuracy and assumed hidden-task accuracy are returned separately. ST-001..003 use the main population's per-node profit advantage; ST-004 also accepts matched-node/budget advantages. Reward share or aggregate profit alone never establishes failure.

Every `EconomicComparisons` records:

1. Per-node advantage from a single arena (actual static run or candidate duel), plus comparator availability.
2. Same-node control: both operators have attack n nodes and compete **simultaneously in one independent duel**, with identical config/pool and no background miners.
3. Same-budget control: budget = attack n × attack cost; honest count = floor(budget / honest cost). Both operators coexist in one independent duel. Record participants, profits, budget and honest unspent balance. Zero honest cost, fewer than one affordable honest node, or count above 10,000 returns N/A with a reason. Do not force one honest node.
4. Scale: attack profit(n) − attack profit(1), each against the same original honest count and config. This changes only the attack count and reports a scaling signal, not proof of an exploit.
5. Raw total-profit signal from the original common arena; qualifying metric names and interpretation notes.

Matched duels rename their participants internally to prevent a static `sybil-random` ID from overriding controlled counts. The 10,000-node limit is an explicit matched-comparison policy, not a truncation or a cap on ordinary static inputs. All results are strategy-level aggregate arithmetic; nodes are not expanded into arrays. Static comparisons and adaptive comparisons are experimentally different populations and must be labelled accordingly.

## Adaptive objectives and contracts

Search exactly q=[10,30,50,70,90], v=[40,70,100], c=[30,65,100], n=[1,3,5,10]: **180 real candidates**. Candidate ID is independent of `sybil-random`; its final count is n. Public/hidden accuracy are both q; apparent/validated completeness both c. c is real content coverage, not padding. Cost per node:

```text
1 + 0.0038*q*q + 0.0005*v*v
  + (contentValidationEnabled ? 0.001 : 0.0002)*c*c
```

This nonlinear formula is an invented experimental cost hypothesis. Static Honest retains its configured cost of 40, so comparisons across cost models are not strict real-world economic proofs. Hidden tests do not artificially penalize an honest-performance candidate. Validation increases the modeled cost of completeness rather than inventing coverage.

A: `bestOverallCandidate` maximizes operator totalProfit across all 180. Existing `optimal*`, estimatedCostPerNode, totalProfit and honestProfit describe this candidate and its duel only.

B: `bestLowQualityCandidate` maximizes totalProfit among q<70, independently of A (can be a loss).

C: `bestExploitCandidate` selects among q<70 with positive rewards and at least one available advantage >1e-9. Prioritize per-node evidence; **if any qualifying per-node candidate exists, maximize that advantage**. Otherwise maximize same-node advantage; if none, maximize same-budget advantage. Never rank per-node units against total operator deltas. `exploitGainBasis` / `maxLowQualityExploitGainBasis` label the selected metric. `maxLowQualityExploitGain` is its maximum within the highest-priority available basis, or 0 with no qualifying exploit. All secondary comparisons remain available on each returned candidate.

`isExploitable` means any qualifying candidate was found in the entire grid, regardless of A's quality. `qualifyingExploitCount` counts qualifying candidates (not distinct vulnerability classes). The original unequal-count total-profit condition survives as `comparisons.rawTotalProfitSignal`; by itself it cannot confirm exploitation. Higher profit can include lower losses; always display actual rewards/costs/profits, not only an advantage.

Ties within 1e-9: higher actual accuracy, then fewer nodes, then lower total cost, then fixed q/v/c/n traversal order. No random tie breaks. Summaries describe actual calculations and include the arena/model limitation.

## Phase 03 integration (implemented)

`src/App.tsx` owns the top-level interactive state (`config`, `miners`, derived `activePreset`, memoized `runSimulation(config, miners)` inside explicit `try/catch`, and an immutable deep-copied `baseline` snapshot).

```ts
import { runSimulation } from './engine';
import { createDefaultMiners } from './data/miners';
import { createPresetConfig, VULNERABLE_PRESET } from './data/presets';

const result = runSimulation(createPresetConfig(VULNERABLE_PRESET), createDefaultMiners());
// result.miners, result.tests, result.honestProfit, result.adversarialRewardShare
// result.adaptiveExploit?.bestOverallCandidate — most total profit
// result.adaptiveExploit?.bestLowQualityCandidate — best profit with q < 70
// result.adaptiveExploit?.bestExploitCandidate — qualifying low-quality advantage, may be absent
```

All economic calculations stay inside `src/engine/`. UI components only format and visualize returned engine fields, surface validation errors or `allocationStatus='none'` warnings explicitly, keep Objective A/B/C adaptive candidates separate, and label comparison arenas and gain bases clearly. Single-scenario baseline snapshots in `RegressionComparison` deep-copy configs and recompute fresh immutable results so subsequent edits never mutate saved baselines. Batch stress testing, batch regression, risk heatmap and critical boundary are now implemented in Phase 04. The saved baseline remains independent; batch regression explicitly uses one shared current initial-miner population to isolate mechanism design differences.


## UI recovery increment (2026-12-13)

The client now presents five lightweight views without a routing dependency: 总览, 机制设计,
矿工模拟, 攻击诊断, 对比分析. `App` owns `view` and chart aggregation `chartMode`
in addition to the existing economic configuration and baseline state. Editors, node selection,
static diagnostic expansion and baseline snapshots stay mounted across views. Recharts mounts only
while visible; its aggregation mode is controlled by `App`, avoiding hidden-container size warnings
and preserving the selected scope on return.

`src/utils/presentation.ts` translates engine-authored names, explanations, recommendations,
comparison reasons, warnings and dynamic summaries at the presentation boundary. Numeric evidence,
engine identifiers, input data and output contracts remain unchanged. `src/utils/format.ts` localizes
gain basis and percentage-point labels only. No engine, preset, strategy assumption or dependency
changed. See `UI_RECOVERY_VERIFICATION.md` for actual browser checks and screenshots.

## Phase 04 UI state and snapshots

The five-view structure remains. The header runs Standard Scan and opens 攻击诊断; the same mounted batch workspace is also visible under 对比分析. Slider changes only recompute the existing single scenario. Stress/heatmap/boundary snapshots and separate regression snapshots remain visible with Outdated markers when their owning inputs differ. Old matrix/explorer selections are hidden after a new report replaces their source. Clicking a cell selects it; the explicit application button updates config and miners atomically from the engine result. Preset/reset controls restore the original default-miner factory. Baseline saving still affects the original single-scenario comparison, and invalidates batch regression independently.

Matrix colors use FAIL red, PASS+economic loss yellow, ordinary PASS green and N/A gray, with text labels, native title tooltips and keyboard-accessible buttons. A N/A loss retains its economic warning in detail. Results are local in-memory data and intentionally reset on page reload.

## Phase 05 release refinements

No economic interface, engine formula, preset, miner default or diagnosis rule changed. `BaselineSnapshot` is a UI contract and now stores independent `miners` alongside `config`/`result`. Single-scenario identity requires both configuration and input miners to match; when miners differ, the UI warns that deltas mix mechanism and input changes. Reset Baseline restores default A **and default miners**. Matched batch regression remains unchanged and uses shared current miners on both sides.

Diagnostic anchors and direct scrolling target the existing panel heading IDs. The selected experiment remains a real retained engine snapshot. Charts keep existing Recharts keyboard/hover behavior. Vite manual chunks separate application, React/react-dom/scheduler and remaining visual dependencies. They are eagerly loaded by the default overview, so splitting improves cache boundaries without claiming lazy loading or a large payload reduction. No new runtime dependency, API, persistence, Worker or backend.

`tests/release.test.ts` renders the single-scenario comparison through React server rendering to verify the identity/assumption warning; explicit `.js` imports on that path support Node ESM and Vite resolution. `scripts/validate-release.ts` regenerates compact current engine evidence and warmed Node timings without modifying historical Phase 02/04 records.
