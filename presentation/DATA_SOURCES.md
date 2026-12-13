# Subnet Crash Test — Experiment Data Sources & Scientific Provenance

All numeric values presented in the film are generated directly from the live, unmodified TypeScript economic engine (`src/engine/index.ts`, version `0.9.0-rc.1`) via [presentation/scripts/generate-experiment-data.mjs](scripts/generate-experiment-data.mjs) into [presentation/src/data/experiment-results.ts](src/data/experiment-results.ts).

Zero numbers were hand-fabricated, interpolated, or altered. Every key figure in the prompt was independently re-executed and confirmed to match the live engine output on `2026-12-13` (0 discrepancies).

---

## Verified Metric Provenance Table

| Metric | Verified Value | Experiment Scope & Arena | Mechanism | Scenario Condition | Engine Source | Economic Unit | Key Limitation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Adversarial Reward Share (A) | **`91.63%`** (`91.625616%`) | Static 5-Strategy Population | Mechanism A | `B=1000, n_sybil=10, α=0.30, β=0.50, γ=0.20, Q_min=0, p=1, Hidden=OFF, Val=OFF` | `runSimulation(VULNERABLE_PRESET, defaultMiners)` | Percentage (`%`) | Preset experimental miner profiles, not live on-chain telemetry |
| Honest Operator Net Profit (A → B) | **`43.74 → 960.00`** (`43.743842 → 960.000000`) | Static 5-Strategy Population | A → B | Identical 5 miners, `B=1000, n_sybil=10, seed=42` | `runSimulation(A/B, defaultMiners)` | Virtual economic units (not TAO) | Single-scenario delta; virtual cost assumptions |
| Adversarial Reward Share (A → B) | **`91.63% → 0%`** (`0.000000%`) | Static 5-Strategy Population | A → B | Identical 5 miners, `B=1000, n_sybil=10, seed=42` | `runSimulation(A/B, defaultMiners)` | Percentage (`%`) | Bounded to the 4 predefined adversarial profiles |
| Static Adversarial Checks Passed (A → B) | **`0 / 4 → 4 / 4`** | Static Checks (`ST-001..ST-004`) | A → B | Default single scenario | `analyzeVulnerabilities` | Check count | Covers 4 predefined attack categories only |
| ST-004 Fair Comparison (A) | Per-node **`+19.84`**, Same-node **`+260.85`**, Same-budget **`N/A`** | Static Population + Independent Duel | Mechanism A | Sybil `n=10` (`cost=10 < honestCost=40`) | `compareStrategyEconomics` | Virtual units | Budget `< 40` strictly yields `N/A`; never forces 1 honest node |
| Adaptive Evaluated Candidates | **`180`** | Independent Dual-Strategy Arena (`Honest vs. Candidate`) | A & B | `q=[10,30,50,70,90] × v=[40,70,100] × c=[30,65,100] × n=[1,3,5,10]` | `findOptimalExploit` | Candidate count | Deterministic discrete grid search, not LLM reasoning or continuous space |
| Adaptive Qualifying Exploits (A → B) | **`59 → 0`** (out of `180`) | Independent Dual-Strategy Arena | A → B | Single-scenario A & B configs | `adaptiveExploit.qualifyingExploitCount` | Candidate count | All 180 individual cell statuses computed in exact traversal order |
| Adaptive Objective A — Global Profit Max (A) | **`825.17`** (`825.172963`) | Independent Dual-Strategy Arena | Mechanism A | `q=10%, v=70, c=100, n=10`, total cost `58.30`, honest duel profit `76.53` | `adaptiveExploit.bestOverallCandidate` | Operator total net profit (virtual units) | Separate from Objective C; never merged with per-node exploit gain |
| Adaptive Objective C — Per-node Exploit (A) | **`+75.13`** (`+75.131579`, `per-node`) | Independent Dual-Strategy Arena | Mechanism A | `q=50%, v=100, c=100, n=1`, profit `508.82` vs honest `433.68` | `adaptiveExploit.bestExploitCandidate` | Per-node net profit advantage (virtual units) | Experimental nonlinear candidate cost vs static honest cost (`40`) |
| Standard Scan Stress Matrix (A → B) | **`0 / 324 → 324 / 324 PASS`** (`324 FAIL → PASS`) | Standard Scan (`4×3×3×3×3`) | A → B | `n=[1,5,10,20] × B=[500,1000,2000] × advCost=[0.5,1,2] × honCost=[0.8,1,1.5] × Δ=[-0.1,0,0.1]` | `runStressTests` & `runBatchRegression` | Scenario count | Evaluates predefined static strategies only; never runs adaptive search; `0` newly introduced failures in range |
| Mechanism A Honest-Loss Warnings in Batch | **`45`** (of `324`) | Standard Scan | Mechanism A | Same 324-scenario grid | `stressA.honestLossExperiments` | Warning count | Independent economic sustainability warning |
| Critical Boundary — First Honest Loss (`B=500`) | **`n = 11`** (`n=10: +1.87` → `n=11: -0.67`) | Exhaustive Discrete Scan (`n=1..20`) | Mechanism A (`B=500`) | `rewardPool=500`, cost multipliers `1.0`, perturbation `0` | `findCriticalBoundary` | Integer node count | Distinct from low-quality exploit onset (`n=1`); specific to `B=500` |
| Engine Automated Unit Tests | **`58 / 58 PASS`** | Engineering Verification | `v0.9.0-rc.1` | `npm run test:engine` | `tests/*.test.ts` | Test count | Verifies engine math invariants and regressions |

---

## Scientific Integrity & Non-Confusion Rules Enforced in the Film

1. **Virtual Units Only**: Every reward, cost, profit, and advantage is labeled in virtual economic units — never real TAO.
2. **Arena Separation**: The 5-strategy static population (Scenes 02, 06, 07) and the 2-strategy adaptive duel arena (`Honest vs. Candidate`, Scene 05 & end of Scene 07) are explicitly distinguished and never mixed.
3. **Objective Separation**: Adaptive Objective A (`Global Profit Maximization = 825.17`) and Objective C (`Per-node Exploit Advantage = +75.13`) occupy separate dedicated visual beats and are never conflated.
4. **Standard Scan vs. Adaptive Search**: The 324-scenario Standard Scan evaluates predefined static strategies only (`includeAdaptiveExploit: false`); the `59 → 0` adaptive verification is presented in its own separate beat labeled `Adaptive Search · 单场景实验`.
5. **No False Safety Certification**: Both the persistent sandbox footer (Scenes 07–08) and Scene 08's dedicated disclosure explicitly state that results reflect a simplified off-chain model with virtual costs within defined test ranges and do not constitute live Bittensor network security certification.
6. **Reproducibility Command**:
   ```sh
   node presentation/scripts/generate-experiment-data.mjs
   ```
