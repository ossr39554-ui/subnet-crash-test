# Development Status

## Global layout increment — verified 2026-12-13

Separated the full-viewport shell from the existing 1600px centered reading container; added minimum viewport height and reduced shared header/navigation/title spacing. Main content begins 68px earlier; diagnostic panel begins 90px earlier. No engine, presets, assumptions or business logic changed. Production Chromium: all five views at 1280×720, 1440×900, 1920×1080 and 2560×1440; expanded/batch views plus 390/320px checks passed measured overflow/size checks. Typecheck, lint, build and 58 engine tests pass. The reported right white band did not reproduce even before changes, so its specific cause remains unconfirmed. See [actual evidence and limitations](GLOBAL_LAYOUT_VERIFICATION.md). Phase 06 remains outside scope.

## Current version and scope

v0.9 — **Phase 05 — COMPLETE / RELEASE CANDIDATE READY** (`0.9.0-rc.1`).

Verified 2026-12-13 (Asia/Tokyo). No engine, cost formula, default miner, A/B preset or risk predicate changed. Fixed false single-scenario identity when applied experiment miners differ, and reset-baseline leakage of modified miners. Baselines now retain input miners; differing assumptions are explicit. Added direct batch-result scrolling, diagnostic anchors, automatic selected-experiment positioning, select/link focus styling and restrained KPI typography. Release labels updated.

Fresh actual results: static A 0/4 vs B 4/4; Standard Scan A 0/324 vs B 324/324; independent adaptive search A 59/180 qualifying vs B 0/180; matched A→B 324 FAIL→PASS, zero introduced/unresolved. A starts low-quality risk at n=1 and remains risky over p=1–5/0.25; B has no critical failure within those ranges. A pool=500 first honest loss n=11. All-zero allocation retains costs and produces N/A.

58 tests pass (original 56 retained + 2 regression cases). Engine validation, strict typecheck, lint, production build and diff checks pass. Production Chromium at 1440/1280/1024/390/320px across all five views: no horizontal page overflow or detected clipped core headings/buttons/numbers. Keyboard Tab, focus, sliders, switches, tooltips, heatmap Enter and chart-arrow tooltip checked. Two continuous automated core demo rehearsals without refresh; no app/console errors or warnings; no external requests.

Production JS: 102.98 kB app + 222.26 kB React + 443.93 kB chart/icon vendor; total 769.17 kB raw / 226.85 kB gzip. No >500 kB warning and no threshold increase/dependency additions. Splitting is cache isolation, not a large total payload reduction. Browser cold-cache loopback load 22.3 ms; device/Internet performance is untested. Node medians: single including adaptive 1.27/1.25 ms (A/B), 324 scan 10.06/9.45 ms; regression 19.65 ms. Browser batch compute 10–12 ms with scheduling wall times up to 270 ms; regression compute 17 ms / wall 479 ms. See detailed evidence and measurement limits.

[Phase 05 report](PHASE05_COMPLETION_REPORT.md), [engine record](PHASE05_VALIDATION_RESULTS.json), [browser record](PHASE05_BROWSER_RESULTS.json). Local commit and `v0.9.0-rc.1` tag requested; exact commit via `git log -1` / `git rev-parse v0.9.0-rc.1^{commit}`. No push, remote repository creation or deployment. Phase 06 requires explicit authorization.

## Historical Phase 03 record

The sections below describe the earlier Phase 03 delivery and its then-pending Phase 04 handoff. Their Phase 04 pending notes are historical and superseded by the current section above.

## UI recovery & refinement — verified 2026-12-13

Phase 03 UI increment complete; Phase 04 remains unimplemented. The dashboard is now Chinese-first,
with five views (总览、机制设计、矿工模拟、攻击诊断、对比分析), shared live configuration/results,
persistent view-switch interaction state, and progressive disclosure of diagnostic evidence.
Economic engine, assumptions, contracts and dependencies are unchanged.

Latest checks: typecheck, lint, 43 tests (original 40 + 3 presentation checks), engine validation,
production build and diff checks passed. Actual Chromium verification on production `vite preview`:
30 view/viewport combinations at 320/390/768/1280/1440/1920px, 20 interaction checks, 54 expanded
Tooltip boundary checks; no horizontal page overflow or detected visible-content overflow, and
0 page errors / console errors / warnings. Screenshots, limits and evidence are recorded in
[UI_RECOVERY_VERIFICATION.md](UI_RECOVERY_VERIFICATION.md).

The following Phase 03 implementation and original verification notes are retained as history.

## Completed in Phase 03

- Upgraded the static Phase 01/02 dashboard shell into a complete, interactive, real-time off-chain economic security console powered exclusively by the verified Phase 02 engine (`runSimulation` from `src/engine/index.ts`).
- Preserved all Phase 02 engine math, validation, default miner assumptions (`src/data/miners.ts`), frozen A/B presets (`src/data/presets.ts`), and Phase 04 stubs (`runStressTests`, `compareResults`) with zero economic logic duplicated in the UI.
- Implemented unified React state management in `src/App.tsx`: `config` (defaults to Vulnerable Mechanism A), `miners`, derived `activePreset` (`Vulnerable Mechanism A` / `Mitigated Mechanism B` / `Custom Mechanism`), memoized `runSimulation(config, miners)` with explicit `try/catch` validation error handling and `allocationStatus === 'none'` / warning banners, and an isolated deep-copied single-scenario `baseline` snapshot.
- Implemented **Header & Scenario Controls** (`src/components/layout/Header.tsx`): brand & slogan, `Local Sandbox` status, `Vulnerable Mechanism A`, `Mitigated Mechanism B`, `Reset Configuration`, live active-mechanism status pill, and disabled `Run Stress Tests` button labeled `Phase 04 Pending`.
- Implemented **Key Metrics** (`src/components/Metrics.tsx`): live `Static Tests Passed`, `Honest Miner Profit` (operator total + per-node subtitle), `Adversarial Reward Share`, and `Adaptive Exploit Status` (`Exploit Found` / `No Qualifying Exploit Found` / `Not Evaluated`, never claiming "Safe" or "Certified Secure").
- Implemented **Mechanism Designer** (`src/components/MechanismEditor.tsx` + `src/utils/weights.ts`): interactive controls for all 9 parameters (`Accuracy Weight`, `Speed Weight`, `Completeness Weight` with deterministic non-negative 100% sum constraint and stacked distribution bar, `Quality Threshold`, `Reward Exponent`, `Reward Pool`, `Sybil Node Count`, `Hidden Test`, `Content Validation`), plus hover/focus tooltips including the explicit warning that higher `Reward Exponent` is not automatically safer.
- Implemented **Miner Network** (`src/components/MinerNetwork.tsx`): five static strategies with dynamic 1–20 Sybil node dots, real-data `Honest` / `Adversarial` / `Ineligible` visual states, and click/hover Node Inspector displaying effective accuracy, effective score, node count, reward/node, net profit/node, and operator total profit.
- Implemented **Reward & Profit Distribution** (`src/components/RewardChart.tsx`): Recharts horizontal bar visualizations with `Per Operator` / `Per Node` toggle, Honest vs. Adversarial reward pool capture bar, Net Profit bar chart supporting negative values with a `0` reference line, and Revenue vs. Operating Cost breakdown chart with custom tooltips.
- Implemented **Vulnerability Report** (`src/components/RiskReport.tsx`): live `ST-001`..`ST-004` diagnostics sorted with failed checks first, PASS/FAIL/N/A and severity badges, per-node profit advantage, explanation, mitigation recommendation, and expandable Fair Resource Comparisons drawer (per-node, same-node duel, same-budget duel with explicit N/A reasons, and scaling gain).
- Implemented **Adaptive Exploit Finder** (`src/components/AdaptiveExploitCard.tsx`): prominent full-width showcase displaying `180 CANDIDATE STRATEGIES EVALUATED`, `Independent Search Arena: Honest vs. Adaptive Strategy`, and three clearly separated cards — **A. Best Overall Strategy**, **B. Best Low-Quality Strategy**, and **C. Discovered Exploit** — each with a compact 4-parameter bar profile and fair duel comparisons, without conflating overall optimum and exploit optimum.
- Implemented **Regression Comparison** (`src/components/RegressionComparison.tsx`): explicitly labeled `Single-scenario Regression` comparing baseline vs. current across static tests passed, honest profit, adversarial reward share, max low-quality exploit gain, and adaptive exploit status, with `Save Current as Baseline` (deep-copied snapshot isolation) and `Reset Baseline`.
- Retained **Batch Stress Testing — Reserved for Phase 04** (`src/components/StressHeatmap.tsx`) showing `Total Experiments: Not yet run (0 / 324 planned)` and footer disclaimer.

## Actual verification (original Phase 03 run)

| Check | Result |
| --- | --- |
| `npm run test:engine` | **40 passed, 0 failed, 0 skipped** |
| `npm run validate:engine` | Exit 0; A/B outputs match Phase 02 baseline |
| `npm run typecheck` | Exit 0 (`tsc -b --pretty false`) |
| `npm run lint` | Exit 0 (`eslint .`, 0 warnings / 0 errors) |
| `npm run build` | Exit 0 (`vite build`, `dist/` generated) |
| Live desktop browser (1440×900 & 1024×768) | Verified at `http://localhost:5173/`: initial Vulnerable A, Sybil node inspector & slider 10→20, linked weight sum 100%, Per Node / Per Operator toggle, ST-004 fair comparison expansion, Mitigated B switch, Regression baseline snapshot isolation, extreme `Quality Threshold = 100` + `Hidden Test = ON` (`D = 0` warning & `N/A`), Reset Configuration, Recharts SVG rendering, and zero horizontal overflow at both 1440px and 1024px |

## Verified A/B live UI readouts

| Metric | Vulnerable Mechanism A | Mitigated Mechanism B |
| --- | ---: | ---: |
| Static Tests Passed | `0 / 4` | `4 / 4` |
| Honest Miner Profit | `43.74` | `960.00` |
| Adversarial Reward Share | `91.63%` | `0.00%` |
| Adaptive Exploit Status | `Exploit Found` (`59 / 180`) | `No Qualifying Exploit Found` (`0 / 180`) |
| Best Overall Strategy (`q/v/c/n`) | `10% / 70 / 100 / 10n` (`+825.17 u`) | `90% / 100 / 100 / 3n` (`+624.25 u`) |
| Best Low-Quality Strategy | `10% / 70 / 100 / 10n` (`+825.17 u`) | `10% / 40 / 30 / 1n` (`-3.08 u`) |
| Discovered Exploit (`q/v/c/n`) | `50% / 100 / 100 / 1n` (`+75.13 u`, `per-node`) | None (`No qualifying low-quality exploit found...`) |
| Single-scenario Regression (A → B) | Baseline | `+4 checks`, `+916.26 units`, `-91.63 pp`, `-75.13 u`, `Resolved in grid` |

## Known limitations and future scope

- Simplified off-chain economic model and hypothetical cost assumptions; results do not constitute a security audit of the live Bittensor network.
- Production JS bundle includes Recharts in the main chunk (latest UI build: ~744.57 kB raw / ~220.48 kB gzip); optional code splitting can be addressed in Phase 05 polish.
- Original Phase 03 browser verification in the sandbox webview observed 3 `IndexSizeError: Failed to execute 'setEnd' on 'Range'` events only when Playwright's automated `locator.fill(...)` targeted `<input type="range">` elements; normal UI interactions, preset switches, toggles, charts, and layout resizes produced 0 app errors.
- `runStressTests` and `compareResults` remain explicit Phase 04 stubs; 324-scenario batch stress testing, critical boundary detection, batch risk heatmap, and full multi-scenario matched regression remain Phase 04.

## Phase 04 handoff

Phase 04 can plug directly into `src/engine/stress.ts` (`runStressTests`) and `src/engine/analyzer.ts` (`compareResults`), enable the `Run Stress Tests` button in `src/components/layout/Header.tsx`, and replace the `StressHeatmap` placeholder with the 324-scenario stress grid, critical boundary readout, and batch risk heatmap. Use `runSimulation(config, miners, { includeAdaptiveExploit: false })` or `simulateEconomics` where appropriate for fast batch execution.

## Phase history

- **Phase 01 (complete):** Project foundation, shared contracts, frozen presets/miners, stub boundaries, static dashboard shell, and continuity docs.
- **Phase 02 (complete):** Economic simulation engine, validation, four static checks, fair resource comparisons, integrated 180-candidate adaptive search, and 40 unit tests (`23989d2`).
- **Phase 03 (complete):** Interactive dashboard MVP with live engine wiring, Recharts distributions, dynamic Miner Network, Vulnerability Report with fair comparisons, Adaptive Exploit Finder showcase, and single-scenario Regression Comparison.
