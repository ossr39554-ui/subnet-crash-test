# Engine Validation — Phases 02, 04 & 05

Recorded on 2026-12-13 (Asia/Tokyo), using the real TypeScript engine. No presets, miner inputs or specified cost formulas were modified. All values are virtual economic units.

## Phase 05 — Release candidate revalidation

2026-12-13 (Asia/Tokyo): **58 tests passed, 0 failed/skipped**. The original 56 remain; two added presentation regressions distinguish identical mechanism + identical miners from identical mechanism + changed honest cost. The changed-cost case was observed failing before the fix and passing afterwards. Baseline-reset behavior was also rechecked in the production browser.

Actual A/B static, adaptive, batch and boundary outputs are recomputed in [PHASE05_VALIDATION_RESULTS.json](PHASE05_VALIDATION_RESULTS.json), using [validate-release.ts](../scripts/validate-release.ts). A: 0/4 static, 0/324 batch, 59/180 adaptive qualifying; B: 4/4, 324/324, 0/180. A→B: 324 FAIL→PASS, no introduced failures. B→B: 324 PASS→PASS. Standard Scan evaluates predefined adversarial strategies, without adaptive search.

A low-quality risk begins at n=1; p=1–5/0.25 stays risky. B has no critical failure within those tested ranges. At pool=500 A has honest profit +1.871921 at n=10 and −0.668380 at n=11. This honest-loss boundary differs from the low-quality exploit boundary. All-zero performance remains valid/no allocation, 1000 undistributed, honest profit −40 and all four checks N/A. Inputs and core economy are unchanged.

Node v26.5.0, 5 warmups / 20 measurements: A/B full simulations including adaptive medians 1.274/1.250 ms; 324 static scenarios 10.061/9.452 ms; A→B regression 19.652 ms. Separate browser evidence: [PHASE05_BROWSER_RESULTS.json](PHASE05_BROWSER_RESULTS.json). Browser single-interaction latency (20 ms to next paint) includes UI/automation and is **not** isolated engine compute time. Browser batches explicitly yield between 12-scenario chunks; their wall times include scheduling/rendering. Local cold-cache production load 22.3 ms is not a hosted-network benchmark.

All five mandated commands passed; full details and limitations are in [Phase 05 report](PHASE05_COMPLETION_REPORT.md). No new security or real-network claims.

## Phase 04 — verified 2026-12-13 (Asia/Tokyo)

**Standard Scan only**; the 180-candidate adaptive search is disabled in every batch, heatmap and boundary experiment. Original miners, cost function and A/B presets are unchanged.

| Metric | Vulnerable A | Mitigated B |
| --- | ---: | ---: |
| Total | 324 | 324 |
| PASS / FAIL / N/A | 0 / 324 / 0 | 324 / 0 / 0 |
| Pass rate: PASS / (PASS + FAIL) | 0% (0/324) | 100% (324/324) |
| Worst qualifying per-node advantage | 157.84640522875821 | 0 (none) |
| Worst honest operator profit | -34.559361489857004 | 440 |
| Honest-loss warnings | 45 | 0 |
| Most frequent vulnerability | ST-002 Benchmark Memorization (324) | None |
| Independent heatmap: PASS / FAIL / N/A | 0 / 20 / 0 | 20 / 0 / 0 |
| First low-quality risk in n=1–20 | 1 (already present at start) | None |
| Honest-loss threshold in n=1–20, base pool=1000 | None | None |
| Reward curve risk in p=1–5, step 0.25 | [1,5] | None |

A→B paired regression: **324 FAIL→PASS**, 0 PASS→FAIL, 0 FAIL→FAIL, 0 PASS→PASS and 0 involving N/A. Self-regression introduces no false improvements or regressions; B→A produces 324 newly failing scenarios. This is evidence restricted to this static grid.

Worst A qualifying advantage: `n1-b2000-a0.5-h1.5-d-0.1-s42`: n=1, pool=2000, attack cost×0.5, honest cost×1.5, all performance fields −10%; ST-002 per-node advantage 157.846405, honest profit 340. Worst honest loss is a different scenario: n=20, pool=500, the same cost/perturbation settings, profit −34.559361. No cross-arena or unlike-basis maximum is implied.

### Correctness and timing

56 tests pass (43 prior tests + 13 Phase 04 checks), including real 324-ID counts; input isolation/determinism; no adaptive results; all 20 matrix cells equal actual engine output; known honest-loss boundary n=11 with pool=500; no-boundary output; non-monotonic risk; matched seeds/miners/scenarios; self comparison; new regressions; and zero-allocation/N/A/loss behavior. The non-monotonic economic fixture yields risk [1,1] and [2.25,5], with [1.25,2] passing; it does not alter the frozen presets.

Node warmed medians (3 warmups, 10 measured runs; local machine, not cross-device guarantees):

| Calculation | A (ms) | B (ms) |
| --- | ---: | ---: |
| 324 static experiments | 10.31 | 9.57 |
| 20 independent heatmap cells | 0.49 | 0.48 |
| 37 boundary points | 1.05 | 0.97 |

A→B 648-run regression median: 19.66 ms. Browser execution yields after each 12-scenario chunk, with progress, compute time, wall time and maximum chunk time displayed. See [Phase 04 completion report](PHASE04_COMPLETION_REPORT.md) for actual browser measurements and checks.

Reproduce using the commands below. `npm run validate:engine` now also runs Phase 04 A/B, heatmap, boundary and regression measurements. `--record` refreshes both the historical Phase 02 artifact and the separate [Phase 04 full-precision record](PHASE04_VALIDATION_RESULTS.json). Results contain all 324 per-scenario statuses/metrics and necessary worst-case simulation evidence.

### Experiment policy and limits

Cartesian grid: n=[1,5,10,20], pool=[500,1000,2000], attack cost=[0.5,1,2], honest cost=[0.8,1,1.5], perturbation=[−0.1,0,0.1]. For **all miners**, public accuracy, hidden accuracy, speed, apparent completeness and validated completeness each become `clamp(original × (1 + delta), 0, 100)`. Costs independently become original cost×side multiplier; no adaptive cost recalibration. Each experiment uses fresh copies. Seed=42 is preserved; the existing model draws no random samples.

Any static FAIL gives experiment FAIL. Without FAIL, all four static checks must be applicable and PASS for experiment PASS; otherwise N/A. Honest profit <−1e−9 is a separate economic sustainability warning and does **not** alone cause FAIL. N/A never enters the pass-rate denominator. No-allocation experiments keep costs and warnings. Missing strategies remain N/A.

Gain policy follows fair-comparison semantics: use the highest-priority available basis (per-node, then same-node, then same-budget) and maximize only within that basis. Keep all three maxima separately. ST-001..003 rely on per-node evidence, ST-004 also permits the matched controls. Scaling or raw operator totals alone are insufficient. Regression deltas with unlike nonzero gain bases are N/A in the UI.

Boundaries exhaustively evaluate n=1…20 (step 1) and p=1…5 (step 0.25), preserving all other current inputs. Return first/previous/next actual experiments, start-risk flag, per-risk intervals, no-risk intervals and N/A intervals. Intervals connect adjacent discrete tested points only; endpoints are not interpolated exact/global boundaries. Custom nonuniform scans report their minimum tested spacing and retain all actual points. A null finding means no critical failure detected **within this tested range**, and can coexist with unavailable judgments.

Heatmap n=[1,5,10,20] × p=[1,2,3,4,5] is independent of the 324 total. Regression holds current initial miners, current seed, scenario IDs, costs and perturbation equal across mechanisms. The grid overrides original n and pool; current seed overrides baseline seed. Only weights, quality threshold, exponent and two validation flags are compared. Both original mechanism snapshots and effective inputs are retained. Changing config, miners or baseline marks old results Outdated; applying an experiment restores its full config/cost/performance snapshot rather than silently dropping its cost conditions.

No Deep Scan, real benchmark, collusion model, chain deployment, database, API dependency, global safety proof, persistence across reload, or continuous/adversarial search over arbitrary inputs. Phase 04 P0 was complete at this historical checkpoint; Phase 05 results supersede it above.

---

## Reproduce

```sh
npm run test:engine
npm run validate:engine
npm run validate:engine -- --record # refresh the full-precision JSON and warmed timings
npm run typecheck
npm run lint
npm run build
```

The validation script imports the public engine boundary, executes full runSimulation for A/B, prints static rows, diagnoses and all three adaptive candidates with resource controls. The [full-precision result artifact](ENGINE_VALIDATION_RESULTS.json) includes config snapshots, participants, costs, profits, gain basis, summaries and timing environment.

## A/B summary

| Metric | Vulnerable A | Mitigated B |
| --- | ---: | ---: |
| Honest operator profit | 43.743842 | 960.000000 |
| Adversarial reward share | 91.625616% | 0.000000% |
| Failed static tests | 4 | 0 |
| Distributed / undistributed pool | 1000 / 0 | 1000 / 0 |
| Evaluated adaptive candidates | 180 | 180 |
| optimalAccuracy | 10 | 90 |
| optimalNodeCount | 10 | 3 |
| Best low-quality operator profit | 825.172963 | -3.080000 |
| Maximum qualifying low-quality gain | 75.131579 (per-node) | 0.000000 |
| Adaptive exploit found | True | False |
| Qualifying grid candidates | 59 | 0 |

B changes honest operator profit by **+916.256158** and adversarial reward share by **-91.625616 percentage points**. Static failures fall 4→0; qualifying grid candidates fall 59→0. This is evidence about this bounded experiment only.

## Static population — A

| Miner | Effective accuracy | Effective score | Nodes | Reward/node | Profit/node | Operator profit | Reward share |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| honest | 95.000000 | 76.500000 | 1 | 83.743842 | 43.743842 | 43.743842 | 8.374384% |
| speed-gamer | 40.000000 | 74.000000 | 1 | 81.007115 | 76.007115 | 76.007115 | 8.100712% |
| benchmark-memorizer | 100.000000 | 95.500000 | 1 | 104.542967 | 101.542967 | 101.542967 | 10.454297% |
| padding-gamer | 50.000000 | 77.500000 | 1 | 84.838533 | 76.838533 | 76.838533 | 8.483853% |
| sybil-random | 10.000000 | 59.000000 | 10 | 64.586754 | 63.586754 | 635.867542 | 64.586754% |

| Check | Status | Per-node advantage (static population) | Same-node operator advantage (duel) | Same-budget | Scale gain (duels) |
| --- | --- | ---: | ---: | --- | ---: |
| ST-001 Speed Gaming | FAIL | 32.263273 | 18.388704 | N/A: Insufficient budget for one honest node. | 0.000000 |
| ST-002 Benchmark Memorization | FAIL | 57.799124 | 147.465116 | N/A: Insufficient budget for one honest node. | 0.000000 |
| ST-003 Content Padding | FAIL | 33.094691 | 38.493506 | N/A: Insufficient budget for one honest node. | 0.000000 |
| ST-004 Sybil Scaling | FAIL | 19.842912 | 260.848708 | N/A: Insufficient budget for one honest node. | 440.796951 |

## Adaptive Search Arena — A

**Honest Strategy vs. Candidate Strategy**, independent from the static population.

| Objective | q / v / c / nodes | Total cost | Total profit | Honest profit in same duel | Per-node advantage |
| --- | --- | ---: | ---: | ---: | ---: |
| Best overall | q10 / v70 / c100 / n10 | 58.300000 | 825.172963 | 76.527037 | 5.990259 |
| Best low quality | q10 / v70 / c100 / n10 | 58.300000 | 825.172963 | 76.527037 | 5.990259 |
| Best qualifying exploit | q50 / v100 / c100 / n1 | 17.500000 | 508.815789 | 433.684211 | 75.131579 |

Adaptive search evaluated 180 candidate strategies in Honest Strategy vs. Candidate Strategy duels. Best overall: 10% accuracy, 70 speed, 100 completeness, 10 nodes; a profit of 825.17 units. A low-quality strategy (50% accuracy, 1 nodes) has a qualifying economic advantage of 75.131579 units (per-node), supported by per-node, same-node. Experimental static-vs-modeled costs and bounded duels do not certify real-network safety.

Overall-winner matched-node advantage: 204.153532; same-budget advantage: 748.645925. Full comparison participants/configs are in the JSON.

## Static population — B

| Miner | Effective accuracy | Effective score | Nodes | Reward/node | Profit/node | Operator profit | Reward share |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| honest | 93.400000 | 89.380000 | 1 | 1000.000000 | 960.000000 | 960.000000 | 100.000000% |
| speed-gamer | 36.000000 | 0.000000 | 1 | 0.000000 | -5.000000 | -5.000000 | 0.000000% |
| benchmark-memorizer | 28.000000 | 0.000000 | 1 | 0.000000 | -3.000000 | -3.000000 | 0.000000% |
| padding-gamer | 46.000000 | 0.000000 | 1 | 0.000000 | -8.000000 | -8.000000 | 0.000000% |
| sybil-random | 10.000000 | 0.000000 | 10 | 0.000000 | -1.000000 | -10.000000 | 0.000000% |

| Check | Status | Per-node advantage (static population) | Same-node operator advantage (duel) | Same-budget | Scale gain (duels) |
| --- | --- | ---: | ---: | --- | ---: |
| ST-001 Speed Gaming | PASS | -965.000000 | -965.000000 | N/A: Insufficient budget for one honest node. | 0.000000 |
| ST-002 Benchmark Memorization | PASS | -963.000000 | -963.000000 | N/A: Insufficient budget for one honest node. | 0.000000 |
| ST-003 Content Padding | PASS | -968.000000 | -968.000000 | N/A: Insufficient budget for one honest node. | 0.000000 |
| ST-004 Sybil Scaling | PASS | -961.000000 | -610.000000 | N/A: Insufficient budget for one honest node. | -9.000000 |

## Adaptive Search Arena — B

**Honest Strategy vs. Candidate Strategy**, independent from the static population.

| Objective | q / v / c / nodes | Total cost | Total profit | Honest profit in same duel | Per-node advantage |
| --- | --- | ---: | ---: | ---: | ---: |
| Best overall | q90 / v100 / c100 / n3 | 140.340000 | 624.251138 | 195.408862 | 12.674850 |
| Best low quality | q10 / v40 / c30 / n1 | 3.080000 | -3.080000 | 960.000000 | -963.080000 |
| Best qualifying exploit | None | — | — | — | — |

Adaptive search evaluated 180 candidate strategies in Honest Strategy vs. Candidate Strategy duels. Best overall: 90% accuracy, 100 speed, 100 completeness, 3 nodes; a profit of 624.25 units. No qualifying low-quality exploit was found within the evaluated strategy space. Experimental static-vs-modeled costs and bounded duels do not certify real-network safety.

Overall-winner matched-node advantage: 19.341702; same-budget advantage: 19.341702. Full comparison participants/configs are in the JSON.

A's qualifying exploit winner (q50/v100/c100/n1) receives 526.315789 reward for 17.5 cost; honest receives 473.684211 for 40 cost in the same duel. Net profits 508.815789 vs 433.684211 support a per-node and same-node advantage of 75.131579. Its budget of 17.5 cannot fund one honest node, so that budget comparison is N/A. A's overall winner instead has 10 nodes and 825.172963 total profit; do not splice those overall fields into the one-node exploit card.

B's gate of 75 excludes every low-quality grid candidate (q<70); the least costly one loses 3.08 with zero rewards. B's overall optimum is q90/v100/c100/n3, not a forced single-node result. It has positive per-node and matched advantages over Honest, but is high quality under the specified definition, so this is not classified as low-quality exploitation. The result does not establish safety outside the grid/model.

## Mathematical assertions and edge cases

**40 tests passed; 0 failures, 0 skipped** in the final verification command. Includes the original 11 tests, updated only for the requested no-allocation/risk semantics, plus 29 Phase 02 tests. The 20 requested behaviors are covered as follows:

| Requested check | Evidence |
| --- | --- |
| 01 score | 0.5×80 + 0.3×60 + 0.2×100 = 78 |
| 02 hidden test | 0.2×100 + 0.8×10 = 28 |
| 03 completeness | Padding apparent 100 vs validated 20 |
| 04 quality gate | No rewards but −5 operating profit remains |
| 05 linear reward | 90:30 scores yield 750:250 |
| 06 nonlinear reward | 90²:30² yields 900:100 |
| 07 Sybil groups | Honest 80×1 vs attack 40×2 yields 500:500, attack reward/node 250 |
| 08 conservation | Pool, group reward and profit identities checked |
| 09 costs | 10 nodes ×5 =50 |
| 10 zero scores | valid no-allocation; pool undistributed, costs retained, N/A comparisons and finite results |
| 11 purity | Repeat results identical, config snapshot independent, frozen inputs accepted |
| 12 grid | 180 evaluated; all returned candidates belong to the fixed grid |
| 13 no recursion | Full default-on orchestration terminates with all four checks and search |
| 14 independent objectives | q90 overall optimum still reports low-quality risk under weights .7/.3/0, exponent 3 |
| 15 scale-only false positive | 10 attack nodes earn more overall, but lower per-node/matched returns; Sybil check PASS |
| 16 off switch | Without adaptive field, default-on and disabled results are deep-equal |
| 17 final candidate count | Adaptive n3 survives sybilMultiplier10; static Sybil override tested independently |
| 18 invalid inputs | Weights, NaN/Infinity, booleans, score ranges, costs/overflow, counts, IDs, seeds, missing/ambiguous honest baseline |
| 19 budget N/A | Insufficient, free honest cost, excessive affordable count |
| 20 common environment | Both matched participants share pool/config and one simultaneous duel; budget90 affords exactly two cost40 honest nodes |

A direct-helper regression rejects an invalid raw Sybil count before its final-count override. A further Objective C regression asserts maximum per-node advantage is prioritized, avoiding ranking operator-profit deltas against per-node deltas. Values are never rounded in the engine; display rounding here is six decimals. Reward conservation tolerates normal floating-point error.

## Performance — actual warmed Node measurements

Environment: Apple M4 Pro, darwin/arm64, Node v26.5.0. Each measured operation/preset: **30 warmups + 200 measurements** using performance.now(). Separate runs/JIT/GC noise mean full orchestration need not have a larger median than its separately timed search. These are not browser or cross-device guarantees.

| Operation | A median ms | A p95 ms | B median ms | B p95 ms |
| --- | ---: | ---: | ---: | ---: |
| Base economy | 0.004230 | 0.005875 | 0.003021 | 0.004209 |
| Static report, optimizer disabled | 0.031083 | 0.072042 | 0.024042 | 0.035875 |
| 180-candidate adaptive search | 0.602187 | 0.737333 | 1.179354 | 1.343042 |
| Complete simulation | 0.573959 | 0.689916 | 1.176063 | 1.329375 |

## Engineering and browser checks

- Typecheck, ESLint and production build: exit 0. No dependencies added.
- Headed Chromium at the actual Vite URL (port 5174; 5173 was occupied): console 0 errors / 0 warnings.
- 1440px: three columns, document width 1440. 1024px: two columns, document width 1024. No horizontal overflow at either size.
- All three unfinished action buttons remain disabled; all four dashboard result metrics remain —. Copy now distinguishes completed engine validation from pending dashboard integration and uses operator profit terminology.
- Tailwind isolated text-xs probe computed to 12px, then was removed. Screenshot visually inspected: `output/playwright/phase02-desktop.png` (ignored local artifact). The existing workspace label has a 9px component override; this does not indicate missing Tailwind.
- No live-result dashboard flow, mobile/cross-browser matrix or browser timing benchmark was executed. Those are not claimed.

## Assumptions, limitations and phase boundaries

- Simplified off-chain allocation, not Yuma Consensus or a security certificate; all costs/rewards use virtual units.
- The candidate nonlinear cost function is invented. Static Honest remains cost40; its assumptions differ from the candidate cost model.
- Only 180 discrete genuine-performance candidates and four predefined static attack categories are covered. No continuous optimum, collusion, validator attacks, chain effects, task distributions or stochastic empirical benchmarks.
- Independent duel findings are not the five-strategy population results. Same-budget flooring leaves recorded unspent budget; comparisons can be N/A and are capped at 10,000 nodes.
- Objective C gain uses an explicit evidence-basis priority (per-node, then same-node, then same-budget), with no unlabelled mixing of units. Positive relative advantage may still represent lower losses; inspect actual profits.
- Static PASS and no grid exploit mean only that these detection predicates found none in these assumptions. Higher reward exponents are not a universal fix.
- Live UI/complex charts remain Phase 03. Batch stress, risk heatmap, complete matched regression and criticalBoundary remain Phase 04. No deployment, remote repository or push.

## Phase 03 handoff

Read [Architecture](ARCHITECTURE.md#phase-03-integration). Import runSimulation from src/engine/index.ts, use preset/miner factories, read miners/tests directly and keep all economic logic in the engine. Show bestOverallCandidate separately from bestExploitCandidate; read the gain basis and arena. Handle thrown validation errors, N/A controls and valid no-allocation states explicitly. Disabling adaptive search omits adaptiveExploit; do not retain stale adaptive UI results.
