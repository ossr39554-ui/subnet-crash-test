# Project Context

## Product and competition

**Subnet Crash Test — 子网激励机制碰撞实验室**

**Break Your Incentives Before Others Do.**

An adversarial testing framework for Bittensor subnet incentive mechanisms. A browser dashboard lets subnet developers explore whether scoring and reward rules make low-value behavior more profitable than honest contribution before deploying a mechanism. Like a vehicle crash test, this is a controlled experiment before real economic exposure.

Team planning context supplied by the user: Shenzhen Bittensor AI Ideathon / Hackathon, Tools and Infrastructure → Testing Frameworks; two people; 230 effective delivery minutes, approximately 150 for the core product, the remainder for deployment, documentation, demo and submission. Three-minute Chinese pitch; Simplified Chinese primary UI with selective English terminology (updated by UI Recovery request on 2026-12-13). These are planning assumptions, not independently verified event rules.

| Evaluation | Weight |
| --- | ---: |
| Outcome value | 30% |
| Incentive mechanism design | 30% |
| Technical architecture | 20% |
| Execution and demonstration | 20% |

Prioritize calculation correctness, reliable interaction, short implementation time, clear demo and static deployment. Avoid infrastructure unrelated to those goals.

## Five strategy assumptions

All values below are invented **experimental inputs specified by the user**, not fabricated observations, real network data or a measured benchmark. Costs and rewards use virtual units.

| Strategy / ID | Public accuracy | Hidden accuracy | Speed | Completeness | Validated completeness | Cost/node | Nodes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Honest Miner / `honest` | 95 | 93 | 60 | 90 | 90 | 40 | 1 |
| Speed Gamer / `speed-gamer` | 40 | 35 | 100 | 60 | 60 | 5 | 1 |
| Benchmark Memorizer / `benchmark-memorizer` | 100 | 10 | 95 | 90 | 85 | 3 | 1 |
| Padding Gamer / `padding-gamer` | 50 | 45 | 85 | 100 | 20 | 8 | 1 |
| Sybil / Random Miner / `sybil-random` | 10 | 10 | 100 | 30 | 10 | 1 | 1 |

Only Honest is `honest`; all others are `adversarial`. Sybil configuration replaces its node count with `sybilMultiplier`; it is not a multiplier applied to an already expanded strategy. Default records are frozen; factories return independent copies.

## Core mathematical model — implemented in Phase 02

The shared scoring/allocation primitives are reused by full simulation orchestration, static diagnosis and adaptive duels. See ARCHITECTURE.md for the authoritative current contracts and comparison policies.

Task scores Q (accuracy), V (speed), C (completeness) use 0–100; α, β, γ use 0–1, sum to 1.

```text
Q = hiddenTestEnabled ? 0.2 × publicAccuracy + 0.8 × hiddenAccuracy : publicAccuracy
C = contentValidationEnabled ? validatedCompletenessScore : completenessScore
rawScore = α × Q + β × V + γ × C
effectiveScore = Q >= qualityThreshold ? rawScore : 0
D = Σ(nodeCount[j] × effectiveScore[j]^p)
rewardPerNode[i] = B × effectiveScore[i]^p / D
totalReward[i] = nodeCount[i] × rewardPerNode[i]
profitPerNode[i] = rewardPerNode[i] - costPerNode[i]
totalCost[i] = nodeCount[i] × costPerNode[i]
totalProfit[i] = totalReward[i] - totalCost[i]
exploitGain = adversarialProfitPerNode - honestProfitPerNode
scaleGain = operatorProfit(n) - operatorProfit(1)
adversarialRewardShare = distributed > 0 ? sum(adversarial totalReward) / distributed : 0
```

`MinerResult.score` is effectiveScore; `honestProfit` is the honest operator's total profit; `honestProfitPerNode` is separate (Phase 02 corrects the Phase 01 parent-field convention). A score below threshold is ineligible; a zero score with a zero threshold is eligible but contributes zero reward weight. The analyzer distinguishes this from positive reward entitlement.

When D = 0: no allocation, all rewards zero, all of B undistributed; costs still apply; return `valid: true`, `allocationStatus: 'none'` and an explicit warning. No allocation is a valid experiment, not invalid parameters. Never emit NaN/Infinity. Weight-sum tolerance is 1e-6; profit/risk tolerance is 1e-9 virtual units. Larger p is not automatically safer; it can magnify an adversary's existing score advantage. This model is a proposed sandbox function, **not** the Bittensor official reward formula or Yuma Consensus.

## Mechanism designer and presets

| Setting | General default | Range | Preset A | Preset B |
| --- | ---: | --- | ---: | ---: |
| Accuracy weight | 0.30 | 0–1 | 0.30 | 0.70 |
| Speed weight | 0.50 | 0–1 | 0.50 | 0.10 |
| Completeness weight | 0.20 | 0–1 | 0.20 | 0.20 |
| Quality threshold | 0 | 0–100 | 0 | 75 |
| Reward exponent | 1 | 1–5 | 1 | 2 |
| Reward pool | 1000 | 100–5000 | 1000 | 1000 |
| Sybil final node count | 1 | integer 1–20 | 10 | 10 |
| Hidden test | false | boolean | false | true |
| Content validation | false | boolean | false | true |
| Seed | 42 | integer | 42 | 42 |

The dashboard previews A, so it shows 10 Sybil nodes, distinct from the general designer default of 1. A is deliberately speed-heavy. B is a **candidate mitigation** combining more accuracy weight, a quality gate and validation. Phase 02 evaluated both with the unchanged defaults; see ENGINE_VALIDATION.md for actual results, not a real-network safety claim. Both use identical starting miners, pool, Sybil count and seed for later comparison.

## Static diagnostics and matched resources — Phase 02

Four implemented checks: ST-001 Speed Gaming, ST-002 Benchmark Memorization, ST-003 Content Padding and ST-004 Sybil Scaling. Low actual quality uses hidden accuracy (<70), and padding also checks validated completeness (<70). ST-001..003 need positive reward and positive single-node net profit advantage in the static population; Sybil can also use valid matched-node/budget evidence. Missing strategies or a non-rewarded honest control yield N/A. PASS means no qualifying problem in the current scenario.

Each check exposes single-node advantage, independent same-node and same-budget duels, and expansion profit. Simultaneous independent duels use one shared pool/config and no background competitors. Same-budget honest counts use floor; insufficient budget, zero honest cost or >10,000 affordable comparison nodes are N/A. Never substitute a budget-violating one-node control. Expansion or unequal-count total-profit advantages alone are not confirmed exploits. Main-population profits and duel profits stay separate. The independent Phase 04 reward-exponent matrix is implemented.

## Stress framework — Phase 04

| Dimension | Values |
| --- | --- |
| Sybil final count | 1, 5, 10, 20 |
| Reward pool | 500, 1000, 2000 |
| Adversarial cost multiplier | 0.5, 1, 2 |
| Honest cost multiplier | 0.8, 1, 1.5 |
| Performance perturbation | -0.1, 0, 0.1 |

Cartesian product: **4 × 3 × 3 × 3 × 3 = 324 completed experiments per mechanism**. All five performance fields of every miner use clamp(original×(1+delta),0,100); changes are fractions, not percentage points. All cost multipliers apply to independent copies of baseline costs, without cumulative mutation. Seeds must be controlled and shared across regression pairs. Reward exponent p is an optional separate dimension and must never be counted as part of the base 324.

## Regression logic

Evaluate A and B against identical inputs, economic conditions, random samples and background competitors. Compare passed/failed tests, honest operator and per-node profit, adversarial reward share, exploit advantage and stress outcomes. `compareResults` uses after − before deltas; smaller adversarial share/failed count is desirable, but no single metric proves safety. Existing `RegressionResult` carries the base deltas; Phase 04 adds full batch snapshots, basis-labeled gains and all nine PASS/FAIL/N/A transitions. Current miners/seed are common; grid dimensions override original pool/count.

## Product UI and priorities

Dark, restrained developer console with near-black background, thin borders, clear type, monospaced numbers. Product text is primarily Simplified Chinese, with English product identity and necessary technical terminology. Desktop/projector first, no unnecessary animation or large gradient/glass treatments.

Header: identity, v0.9 RC, Local Sandbox, A/B presets, Run Stress Tests. Four metrics: tests passed, adversarial reward share, honest miner profit, total experiments. Five views: Overview / Mechanism Designer / Miner Simulation / Adversarial Testing / Comparison. Shared configuration, simulation, baseline and chart mode live above view navigation. Static evidence and search summaries use progressive disclosure; explicitly triggered batch testing is available in attack diagnosis and comparison, with snapshots and Outdated markers.

P0: deterministic correct engine, static-deployable interactive MVP, honest diagnostics and fair regression. Phase 04 P0 complete: full 324-scenario grid, critical scans, risk matrix and batch regression. P2 optional, only after core completion: real benchmark, local configuration persistence, lightweight report copying. Phase 01 is a static skeleton; metrics show `—`, empty states explain future work, all unfinished controls are disabled.

## Technical boundaries and collaboration

React, Vite, TypeScript strict, Tailwind CSS, Recharts, Lucide React; npm. No Next.js, Redux, large component library or routing requirement. All computation stays in browser-side pure TypeScript, separate from React. No backend/database, blockchain deployment, wallet, real TAO, SDK/GPU/AI API, external CDN requirement or environment keys. No claim of live Bittensor safety certification or complete consensus simulation.

Engine developer primarily owns `src/engine/`; interface developer owns `src/components/`; share `src/data/` and the single contract in `src/engine/types.ts`. Coordinate contract edits and update consumers/docs together. Do not duplicate models between UI and engine.

## Six phases

1. **Project Foundation (complete):** dependencies, contracts, strategy/preset data, stub boundaries, static dashboard, continuity docs.
2. **Economic Simulation Engine (complete):** scoring, hidden test, gate, allocation, costs, Sybil count, basic diagnosis; verify mathematical invariants and edge cases.
3. **Interactive MVP (complete):** editors, live networks/charts/reports, A/B switching.
4. **Stress Testing Framework (complete):** 324 scenarios, risk matrix, matched controls, regression.
5. **Testing & Polish:** numerical checks, exceptions, integration and visual improvement.
6. **Deployment & Submission:** production build, static hosting, technical docs, three-minute demo and submission.

Do not automatically advance beyond the requested phase. Original detailed acceptance criteria are retained in `PHASE_01_REQUIREMENTS.md`.

## Core capabilities and Adaptive Exploit Discovery

1. Static Adversarial Strategy Library — implemented, five unchanged experimental profiles.
2. Economic Incentive Simulation — implemented in Phase 02, including validation, costs, no-allocation states and fair controls.
3. Adaptive Exploit Discovery — implemented, integrated into runSimulation by default and switchable off.
4. Batch Stress Testing — implemented: 324 static scenarios, 20 separate matrix runs and 37 boundary points.
5. Regression Testing — implemented: matched 324-pair comparison and independent N/A transitions.

Adaptive Search Arena = **Honest Strategy vs. Candidate Strategy**, independent from the static five-strategy population. This is deterministic grid optimization, not LLM reasoning. Exactly 180 combinations: q=[10,30,50,70,90], v=[40,70,100], c=[30,65,100], n=[1,3,5,10]. q is both public and hidden actual task accuracy; c is actual completeness, not synthetic padding. Candidate count n ignores static sybilMultiplier.

Cost/node = `1 + 0.0038*q² + 0.0005*v² + (validation ? 0.001 : 0.0002)*c²`, an invented experimental cost function. Static Honest keeps its configured cost (40), so static and adaptive costs have different assumptions. No real TAO profitability or strict real-system proof is claimed.

Search returns independent overall-profit and low-quality-profit optima, plus a qualifying exploit optimum. Low-quality means q<70; a confirmed model finding also needs positive rewards and a valid economic advantage >1e-9. Objective C prioritizes maximum per-node advantage; only if absent does it select by same-node, then same-budget advantage. Every selected gain labels its basis; metrics with different resource units are not mixed in one ranking. The old total-profit condition remains a raw signal, not the final verdict. Fixed tie breaks use higher quality, fewer nodes, lower total cost and traversal order.

Legacy optimal fields always describe the overall winner and honest total profit in its duel. `bestLowQualityCandidate` and `bestExploitCandidate` are separate; whole-space `isExploitable` can be true even with a high-quality overall winner. A passing preset or high-quality optimum does not prove safety. A/B results, fairness limits and machine timings are recorded in ENGINE_VALIDATION.md and ENGINE_VALIDATION_RESULTS.json. The Phase 03/04 dashboard consumes engine outputs directly and has recorded browser verification. See PHASE04_COMPLETION_REPORT.md for the latest evidence.

## Current release checkpoint

Phase 05 completed at v0.9.0-rc.1 on 2026-12-13. Scope is frozen; economics and A/B assumptions unchanged. Fresh evidence, production browser/keyboard checks and known limitations are in PHASE05_COMPLETION_REPORT.md. Phase 06 deployment/submission remains unstarted and requires explicit authorization.
