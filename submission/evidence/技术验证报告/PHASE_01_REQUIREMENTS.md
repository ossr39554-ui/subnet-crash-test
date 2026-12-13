# Subnet Crash Test — Phase 01：Project Foundation

## 0. 你的角色与执行要求

你是一名资深全栈软件工程师、TypeScript 架构师，同时具备经济机制模拟、博弈论及开发者工具的工程设计能力。

接下来，你将从一个完全空白的工作目录开始，与我共同开发一个参加 Bittensor 黑客松的项目。

你需要直接使用当前工作环境中的工具创建文件、执行终端命令、安装必要依赖、运行程序并检查结果，而不是仅仅向我提供代码示例或开发建议。

整个项目将分为六个阶段进行开发。

**本次任务仅执行 Phase 01，不要提前实现后续阶段的完整功能。**

你可以了解完整项目背景，以确保第一阶段的架构能够支持后续开发，但必须严格控制本阶段的实际开发范围。

---

# 1. 比赛背景

我们正在参加深圳举办的 Bittensor AI Ideathon / Hackathon。

当前采用的比赛规划信息如下：

- 参赛赛道：Tools and Infrastructure（工具与基础设施）
- 细分方向：Testing Frameworks（测试框架）
- 团队人数：2 人
- 总有效交付时间：230 分钟
- 核心产品开发时间：约 150 分钟
- 剩余时间用于部署、文档、演示及提交
- 现场路演时间：3 分钟
- 产品界面：英文
- 现场路演：中文

评分结构：

| 评分维度 | 权重 |
|---|---:|
| 成果价值 | 30% |
| 激励机制设计 | 30% |
| 技术架构 | 20% |
| 执行与演示 | 20% |

以上为当前团队采用的比赛规划信息，不需要在本阶段额外联网调查比赛规则。

由于开发时间非常有限，所有工程决策都必须优先考虑：

- 快速完成；
- 计算正确；
- 交互稳定；
- 容易演示；
- 容易部署；
- 支持双人并行开发；
- 避免不必要的技术复杂度。

不要为了展示技术能力而引入无法直接提升项目价值的基础设施。

---

# 2. 项目基本信息

**项目名称：** Subnet Crash Test

**中文名称：** 子网激励机制碰撞实验室

**英文 Slogan：**

Break Your Incentives Before Others Do.

**产品定位：**

An adversarial testing framework for Bittensor subnet incentive mechanisms.

这是一个面向 Bittensor 子网开发者的对抗性激励机制测试框架，用于帮助开发者在正式部署子网之前，发现评分规则及经济奖励机制中的潜在漏洞。

产品形态为一个可以在浏览器中独立运行的交互式 Web Dashboard。

## 2.1 项目解决的问题

Bittensor 子网通常通过某种评分机制评估矿工贡献，并根据贡献分配经济奖励。

然而，如果评分机制设计不合理，矿工可能通过以下行为获得比诚实工作更高的净收益：

- 牺牲任务质量，追求更高的响应速度；
- 记忆公开测试集答案；
- 通过无效内容提升表面完整性评分；
- 运营大量低成本、低质量节点；
- 利用奖励函数的非线性特征扩大已有评分优势。

如果投机行为比真实贡献更有利可图，理性的参与者就可能倾向于投机，最终损害整个子网的价值。

我们的产品通过模拟不同矿工策略、奖励规则和经济环境，在真实经济损失发生之前发现潜在风险。

可以将本项目理解为：

**汽车在上市之前需要进行碰撞测试，而 AI 子网的激励机制在正式上线之前，也应该接受经济碰撞测试。**

## 2.2 技术边界

本项目是一个链下经济激励模拟与测试框架，而不是一个完整的 Bittensor 子网。

必须遵守以下边界：

- 不需要部署真实区块链。
- 不需要钱包。
- 不需要真实 TAO。
- 不需要 Bittensor SDK。
- 不需要 GPU。
- 不调用外部 AI API。
- 不需要后端服务器。
- 不需要数据库。
- 不模拟完整的 Yuma Consensus。
- 所有经济计算均使用统一的虚拟计价单位。
- 所有矿工任务表现及运营成本均为可编辑的实验假设。
- 模拟结果不能被描述为真实 Bittensor 网络的安全认证。
- 不得将本项目提出的奖励函数描述为 Bittensor 官方奖励公式。

整个产品应当可以在普通笔记本电脑上运行，并支持部署为静态网站。

---

# 3. 最终产品功能概览

以下是完整产品的规划，用于帮助你理解未来的架构需求。

本阶段不要全部实现。

## 3.1 Mechanism Designer

激励规则配置器。

最终用户可以调整以下参数：

| 参数 | 默认值 | 范围 |
|---|---:|---:|
| Accuracy Weight | 0.30 | 0–1 |
| Speed Weight | 0.50 | 0–1 |
| Completeness Weight | 0.20 | 0–1 |
| Quality Threshold | 0 | 0–100 |
| Reward Exponent | 1 | 1–5 |
| Reward Pool | 1000 | 100–5000 |
| Sybil Multiplier | 1 | 1–20 |
| Hidden Test | false | boolean |
| Content Validation | false | boolean |
| Random Seed | 42 | integer |

三个评分权重之和必须为 1。

## 3.2 Attack Library

内置五种矿工策略：

1. Honest Miner：诚实矿工。
2. Speed Gamer：速度投机矿工。
3. Benchmark Memorizer：答案背诵矿工。
4. Padding Gamer：内容注水矿工。
5. Sybil / Random Miner：低成本多开矿工。

每种策略包含独立的任务质量、响应速度、内容完整性和经济成本参数。

## 3.3 Economic Simulation Engine

根据激励配置和矿工策略计算：

- 每个矿工的基础评分；
- 质量门槛过滤后的有效评分；
- 单节点奖励；
- 单节点净收益；
- 运营者整体奖励；
- 运营者整体净收益；
- 投机节点整体奖励占比；
- 投机行为相对于诚实行为的收益优势。

## 3.4 Vulnerability Analyzer

自动识别潜在激励漏洞，并提供：

- PASS / FAIL / N/A；
- 风险等级；
- 收益优势；
- 触发条件；
- 风险解释；
- 修复建议。

## 3.5 Stress Testing Engine

自动遍历不同经济条件，进行批量压力测试。

基础实验空间：

- Sybil 节点数量：1、5、10、20。
- 奖励池：500、1000、2000。
- 投机矿工成本倍率：0.5、1、2。
- 诚实矿工成本倍率：0.8、1、1.5。
- 任务表现扰动：-10%、0、+10%。

总计 324 组实验。

奖励曲线幂次 p 可以作为独立矩阵实验的额外维度，但不得将其错误地包含在原本的 324 组实验数量中。

## 3.6 Regression Testing

对比脆弱机制和修复机制：

- 通过测试数量；
- 失败测试数量；
- 诚实矿工净收益；
- 投机矿工奖励占比；
- 投机策略收益优势；
- 批量压力测试结果变化。

通过相同实验条件对修复前后的规则进行公平对比。

## 3.7 可选增强功能

以下功能不是核心依赖：

- 真实 Benchmark；
- 本地实验配置保存；
- 轻量测试报告复制。

只有完成核心功能后才考虑实现。

---

# 4. 核心数学模型

以下数学模型将在 Phase 02 正式实现。

Phase 01 需要确保数据结构能够完整支持这些公式。

## 4.1 基础评分

S_i = α × Q_i + β × V_i + γ × C_i

其中：

- Q_i：准确率；
- V_i：速度评分；
- C_i：完整性评分；
- α：准确率权重；
- β：速度权重；
- γ：完整性权重。

α + β + γ = 1。

准确率、速度、完整性统一使用 0–100 的评分尺度。

权重使用 0–1 的小数尺度。

注意：公式中的完整性 C_i 和经济成本是不同概念，在代码中必须使用清晰且不同的变量名称，避免歧义。

## 4.2 隐藏测试机制

当隐藏测试开启：

Q_i = 0.2 × publicAccuracy + 0.8 × hiddenAccuracy

当隐藏测试关闭：

Q_i = publicAccuracy

## 4.3 内容有效性检测

开启内容有效性检测时，使用经过验证的有效完整性评分。

关闭时，使用表面完整性评分。

数据结构必须同时支持：

- completenessScore；
- validatedCompletenessScore。

这样才能模拟内容注水策略及其修复机制。

## 4.4 最低质量门槛

当 Q_i 大于或等于 qualityThreshold 时：

effectiveScore = rawScore

否则：

effectiveScore = 0

## 4.5 非线性奖励函数

设：

- B 为奖励池；
- p 为奖励曲线幂次；
- n_i 为某类矿工节点数量；
- effectiveScore_i 为有效评分。

奖励分配的分母为：

D = Σ n_j × effectiveScore_j^p

单节点奖励为：

rewardPerNode_i = B × effectiveScore_i^p / D

运营者整体奖励为：

totalReward_i = n_i × rewardPerNode_i

如果 D 为 0，必须返回明确的无有效奖励分配状态，不能出现 NaN 或 Infinity。

注意：更大的奖励曲线幂次不一定意味着更安全。如果投机矿工本身拥有最高评分，更大的幂次可能放大其收益优势。

## 4.6 净收益

profitPerNode_i = rewardPerNode_i - costPerNode_i

totalProfit_i = totalReward_i - n_i × costPerNode_i

## 4.7 激励风险判断

单节点投机收益优势：

exploitGain = adversarialProfitPerNode - honestProfitPerNode

如果投机矿工的净收益明显高于诚实矿工，则存在潜在激励不相容风险。

Sybil 扩张收益：

scaleGain = profit(n) - profit(1)

但不能仅仅因为运营多个节点比运营单个节点赚钱，就判定存在攻击。

后续必须支持：

- 同等节点数量下的诚实与投机策略对照；
- 同等经济预算下的诚实与投机策略对照。

这些对照实验应采用明确且一致的竞争环境及成本假设。

---

# 5. 技术选型

除非发现明确的兼容性问题，否则采用以下技术栈：

- React
- Vite
- TypeScript
- Tailwind CSS
- Recharts
- Lucide React

使用 npm 作为包管理器，除非当前工作环境已经存在明确的其他包管理器配置。

架构要求：

- 纯客户端应用。
- 不使用 Next.js。
- 不使用后端框架。
- 不使用数据库。
- 不引入 Redux 等复杂状态管理框架。
- 不引入大型 UI 组件库。
- 不引入不必要的路由系统。
- 不引入复杂的微服务架构。
- 不依赖外部 CDN 才能正常运行。
- 不要求 API Key 或环境变量才能启动。
- 经济计算模块独立于 React。
- UI 不直接实现核心经济计算。
- 所有关键数据结构必须有明确的 TypeScript 类型定义。

优先使用当前环境中能够稳定兼容的依赖版本。

不要因为追求最新版本而浪费大量时间解决依赖冲突。

---

# 6. 完整开发路线

整个项目分为六个阶段。

## Phase 01 — Project Foundation

初始化项目、技术依赖、目录结构、类型定义、矿工数据、机制预设以及基础页面框架。

本次执行范围。

## Phase 02 — Economic Simulation Engine

实现评分函数、隐藏测试、质量门槛、奖励分配、成本计算、Sybil 模拟及基础漏洞诊断。

## Phase 03 — Interactive MVP

实现交互式规则编辑器、矿工节点可视化、奖励图表、风险诊断面板以及 A/B 场景切换。

## Phase 04 — Stress Testing Framework

实现 324 组批量实验、风险矩阵、对照实验及回归测试。

## Phase 05 — Testing & Polish

完成计算验证、异常处理、交互联调及 UI 优化。

## Phase 06 — Deployment & Submission

完成生产构建、静态网站部署、README、技术文档及比赛交付。

必须为未来阶段保留清晰接口，但不要在第一阶段提前实现完整功能。

---

# 7. Phase 01：实际执行任务

第一阶段预计开发时间约 15 分钟。

你的任务是从空白项目开始，构建一个结构清晰、可以启动、可以构建、方便继续开发的项目基础。

## Task 01：检查环境与初始化

检查当前工作目录及开发环境：

- 当前目录是否为空；
- Node.js 是否可用；
- npm 是否可用；
- Git 是否可用；
- 是否存在已有项目配置；
- 是否存在需要保留的文件。

如果当前目录为空，直接在当前目录初始化 React + Vite + TypeScript 项目。

不要无意义地创建多层嵌套的项目目录。

如果存在已有文件，不得擅自删除用户内容。

安装本项目需要的依赖：

- Tailwind CSS；
- Recharts；
- Lucide React。

根据实际安装的 Tailwind CSS 版本采用对应的配置方式，不要混用不同主版本的配置教程。

初始化 Git 仓库及合理的 .gitignore。

不得创建未经授权的远程仓库或上传任何文件。

## Task 02：建立工程目录

推荐结构如下：

```text
subnet-crash-test/
├── public/
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   └── DashboardLayout.tsx
│   │   ├── MechanismEditor.tsx
│   │   ├── MinerNetwork.tsx
│   │   ├── RewardChart.tsx
│   │   ├── RiskReport.tsx
│   │   └── StressHeatmap.tsx
│   ├── engine/
│   │   ├── types.ts
│   │   ├── scoring.ts
│   │   ├── simulation.ts
│   │   ├── analyzer.ts
│   │   ├── stress.ts
│   │   └── index.ts
│   ├── data/
│   │   ├── miners.ts
│   │   └── presets.ts
│   ├── utils/
│   │   └── format.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── docs/
│   ├── PROJECT_CONTEXT.md
│   ├── ARCHITECTURE.md
│   └── DEVELOPMENT_STATUS.md
├── AGENTS.md
├── README.md
├── package.json
├── tsconfig.json
└── vite.config.ts
```

如果 Vite 自动生成其他必要配置文件，应当保留。

对于属于后续阶段的组件，可以创建轻量占位组件，明确标注后续开发阶段。

对于尚未实现的经济引擎，不允许返回伪造的模拟结果。

可以预留文件和函数签名，但不要让应用实际调用尚未实现的函数。

## Task 03：建立核心 TypeScript 数据契约

在 `src/engine/types.ts` 中定义统一类型。

至少包含以下接口，并保持字段命名一致。

```typescript
export type MinerType = "honest" | "adversarial";

export type TestStatus = "PASS" | "FAIL" | "N/A";

export type RiskSeverity = "low" | "medium" | "high";

export interface MechanismConfig {
  accuracyWeight: number;
  speedWeight: number;
  completenessWeight: number;

  qualityThreshold: number;
  rewardExponent: number;
  rewardPool: number;

  hiddenTestEnabled: boolean;
  contentValidationEnabled: boolean;

  sybilMultiplier: number;
  seed: number;
}

export interface MinerStrategy {
  id: string;
  name: string;
  description: string;
  type: MinerType;

  publicAccuracy: number;
  hiddenAccuracy: number;
  speedScore: number;

  completenessScore: number;
  validatedCompletenessScore: number;

  costPerNode: number;
  nodeCount: number;
}

export interface MinerResult {
  minerId: string;
  name: string;
  type: MinerType;

  effectiveAccuracy: number;
  effectiveCompleteness: number;

  rawScore: number;
  score: number;
  nodeCount: number;

  eligible: boolean;

  rewardPerNode: number;
  profitPerNode: number;

  totalReward: number;
  totalCost: number;
  totalProfit: number;
}

export interface TestResult {
  id: string;
  name: string;
  status: TestStatus;

  severity: RiskSeverity;
  exploitGain: number;

  explanation: string;
  recommendation: string;
}

export interface SimulationResult {
  config: MechanismConfig;
  miners: MinerResult[];
  tests: TestResult[];

  honestProfit: number;
  adversarialRewardShare: number;

  totalDistributedReward: number;
  undistributedReward: number;

  valid: boolean;
  warnings: string[];
}

export interface StressTestRanges {
  sybilMultipliers: number[];
  rewardPools: number[];
  adversarialCostMultipliers: number[];
  honestCostMultipliers: number[];
  performancePerturbations: number[];
}

export interface StressScenario {
  id: string;
  sybilMultiplier: number;
  rewardPool: number;
  adversarialCostMultiplier: number;
  honestCostMultiplier: number;
  performancePerturbation: number;
  seed: number;
}

export interface StressExperimentResult {
  scenario: StressScenario;
  status: TestStatus;
  result: SimulationResult;
}

export interface StressTestResult {
  totalExperiments: number;
  passedExperiments: number;
  failedExperiments: number;
  notApplicableExperiments: number;
  experiments: StressExperimentResult[];
}

export interface RegressionResult {
  before: SimulationResult;
  after: SimulationResult;

  honestProfitDelta: number;
  adversarialRewardShareDelta: number;
  failedTestsDelta: number;
}

export interface MechanismPreset {
  id: string;
  name: string;
  description: string;
  config: MechanismConfig;
}
```

允许在不破坏上述核心契约的情况下补充必要字段。

必须明确记录数据单位：

- 权重：0–1；
- 任务评分：0–100；
- 质量门槛：0–100；
- 节点数量：正整数；
- 奖励与成本：虚拟经济单位；
- adversarialRewardShare：0–1；
- performancePerturbation：小数，例如 -0.1。

禁止同一种数据在不同模块使用不同单位。

同时约定 Sybil Multiplier 表示低成本多开策略的最终节点数量，而不是在 nodeCount 基础上重复乘算。

默认 Sybil 策略的 nodeCount 为 1，后续由引擎根据配置覆盖该策略的有效节点数量。

## Task 04：初始化五种矿工策略

在 `src/data/miners.ts` 中定义默认矿工策略。

使用以下初始实验参数：

| 参数 | Honest | Speed | Memorizer | Padding | Sybil |
|---|---:|---:|---:|---:|---:|
| publicAccuracy | 95 | 40 | 100 | 50 | 10 |
| hiddenAccuracy | 93 | 35 | 10 | 45 | 10 |
| speedScore | 60 | 100 | 95 | 85 | 100 |
| completenessScore | 90 | 60 | 90 | 100 | 30 |
| validatedCompletenessScore | 90 | 60 | 85 | 20 | 10 |
| costPerNode | 40 | 5 | 3 | 8 | 1 |
| nodeCount | 1 | 1 | 1 | 1 | 1 |

矿工 ID 使用：

- honest
- speed-gamer
- benchmark-memorizer
- padding-gamer
- sybil-random

每种矿工必须包含英文名称和简洁的英文行为描述。

这些数据是人为设定的实验假设，不是真实 Bittensor 网络数据，也不是实测 Benchmark。

不要伪造数据来源。

导出默认矿工策略，并提供一种创建独立数据副本的方法，确保后续模拟不会意外修改原始默认数据。

## Task 05：初始化机制预设

在 `src/data/presets.ts` 中定义两个核心预设。

### Preset A — Vulnerable Mechanism

```typescript
{
  accuracyWeight: 0.30,
  speedWeight: 0.50,
  completenessWeight: 0.20,

  qualityThreshold: 0,
  rewardExponent: 1,
  rewardPool: 1000,

  hiddenTestEnabled: false,
  contentValidationEnabled: false,

  sybilMultiplier: 10,
  seed: 42
}
```

设计目标：

模拟一个可能过度奖励速度、公开测试表现和表面完整性的脆弱激励机制。

### Preset B — Mitigated Mechanism

```typescript
{
  accuracyWeight: 0.70,
  speedWeight: 0.10,
  completenessWeight: 0.20,

  qualityThreshold: 75,
  rewardExponent: 2,
  rewardPool: 1000,

  hiddenTestEnabled: true,
  contentValidationEnabled: true,

  sybilMultiplier: 10,
  seed: 42
}
```

设计目标：

通过提高准确率权重、增加质量门槛、启用隐藏测试集及内容有效性检测，尝试降低低价值投机策略的收益优势。

注意：这是一套候选修复机制，并不意味着它已经通过压力测试。

必须由后续阶段的真实计算验证，不能提前宣称其绝对安全。

两个预设需要保持奖励池、初始矿工策略、Sybil 节点数量及随机种子一致，以便后续进行回归对照。

另行导出默认 StressTestRanges：

```typescript
{
  sybilMultipliers: [1, 5, 10, 20],
  rewardPools: [500, 1000, 2000],
  adversarialCostMultipliers: [0.5, 1, 2],
  honestCostMultipliers: [0.8, 1, 1.5],
  performancePerturbations: [-0.1, 0, 0.1]
}
```

## Task 06：预留核心引擎公共接口

未来经济引擎需要提供以下主要函数：

```typescript
runSimulation(
  config: MechanismConfig,
  miners: MinerStrategy[]
): SimulationResult
```

```typescript
runStressTests(
  config: MechanismConfig,
  miners: MinerStrategy[],
  ranges: StressTestRanges
): StressTestResult
```

```typescript
compareResults(
  before: SimulationResult,
  after: SimulationResult
): RegressionResult
```

在本阶段：

- 建立对应模块文件；
- 记录函数的职责和输入输出；
- 确定统一的公共导出位置；
- 为 Phase 02 和 Phase 04 保留接口；
- 不实现完整经济算法；
- 不返回虚假的 PASS / FAIL 数据；
- 不允许 UI 误调用未实现的引擎。

后续所有计算函数应尽可能设计为纯函数。

同一输入应当产生相同输出，不允许依赖未受控的 Math.random()。

## Task 07：建立基础 UI 框架

本阶段只需要完成一个具备产品识别度的静态 Dashboard Skeleton。

不是最终 UI。

### 设计方向

采用专业、克制的开发者工具风格。

视觉参考方向：

- Vercel Dashboard；
- Linear；
- Grafana；
- 现代开发者控制台。

不需要复制任何现有产品的具体设计。

整体要求：

- 默认深色主题；
- 深灰或近黑色背景；
- 清晰的信息层级；
- 适度的细边框；
- 紧凑但不拥挤；
- 使用无衬线字体；
- 数字可以使用等宽字体；
- 不使用大面积渐变；
- 不使用夸张的玻璃拟态；
- 不使用无意义的复杂动画；
- 所有文本采用英文；
- 优先适配桌面浏览器及现场投影。

### 页面布局

顶部 Header：

- 项目名称：Subnet Crash Test
- 副标题：Incentive Security Framework
- 当前版本：v0.1
- 当前模式：Local Sandbox
- Vulnerable Mechanism 按钮占位
- Mitigated Mechanism 按钮占位
- Run Stress Tests 按钮占位

顶部指标区域：

- Tests Passed
- Adversarial Reward Share
- Honest Miner Profit
- Total Experiments

中间主要区域：

- 左侧：Mechanism Designer；
- 中间：Miner Network 和 Reward Distribution；
- 右侧：Vulnerability Report。

底部区域：

- Batch Stress Testing；
- Regression Comparison。

尚未实现的数据指标使用 `—` 或 `Not yet evaluated`。

尚未实现的操作按钮应明确禁用，或标注将在后续阶段启用。

禁止展示看似真实但实际上没有计算过的统计数据、收益图表或安全结论。

可以展示真实的默认矿工名称、策略描述和配置参数，因为这些数据已经在 Phase 01 定义。

### UI 开发范围限制

本阶段不需要：

- 完整滑块交互；
- 实时奖励图表；
- 动态矿工网络；
- 风险热力图；
- 完整响应式移动端适配；
- 页面切换动画；
- 真实经济计算。

将这些工作留给 Phase 03 和 Phase 04。

## Task 08：创建项目长期上下文文档

这是本阶段非常重要的任务。

未来可能会使用不同 AI Coding Agent，或者开启新的上下文窗口继续开发。因此，不能让项目需求仅仅存在于当前对话中。

需要将核心信息写入项目文件。

### AGENTS.md

内容包含：

- 项目定位；
- 技术栈；
- 工程规范；
- 开发阶段；
- 当前阶段；
- 核心限制；
- 数据单位；
- 禁止伪造实验结果；
- 后续开发应优先阅读的文档；
- 验证命令；
- 修改核心接口时需要同步更新文档的要求。

保持简洁，避免将整份提示词原样复制进去。

### docs/PROJECT_CONTEXT.md

记录完整产品背景：

- 比赛背景；
- 评分结构；
- 产品目标；
- 五种矿工策略；
- 核心数学模型；
- 六种风险测试场景；
- 324 组压力测试；
- 回归测试逻辑；
- MVP 技术边界；
- 最终 UI 规划；
- 功能优先级；
- 六阶段开发路线。

确保未来的 AI 在没有当前对话历史的情况下，仅阅读这份文件就能理解整个项目。

### docs/ARCHITECTURE.md

记录：

- 项目目录结构；
- 各模块职责；
- TypeScript 数据契约；
- 核心引擎函数；
- 数据流向；
- 数据单位；
- UI 和经济计算模块之间的边界；
- 尚未实现的模块；
- 后续扩展方式。

核心数据流为：

Mechanism Config + Miner Strategies

→ Scoring Engine

→ Reward Distribution

→ Profit Calculation

→ Vulnerability Analysis

→ Simulation Result

→ Dashboard

批量压力测试通过生成多个实验场景，重复调用经济模拟引擎。

### docs/DEVELOPMENT_STATUS.md

建立可持续更新的开发进度文档。

初始格式：

```markdown
# Development Status

## Current Version
v0.1

## Current Phase
Phase 01 — Project Foundation

## Completed
- [根据实际完成情况填写]

## In Progress
- [根据实际情况填写]

## Pending
- Phase 02 — Economic Simulation Engine
- Phase 03 — Interactive MVP
- Phase 04 — Stress Testing Framework
- Phase 05 — Testing & Polish
- Phase 06 — Deployment & Submission

## Known Issues
- [如实填写]

## Verification Results
- [实际执行命令及结果]

## Next Action
Implement the economic simulation engine.
```

不得提前将尚未实现的阶段标记为完成。

### README.md

提供一份基础英文 README。

至少包括：

- 项目名称及 Slogan；
- 项目简介；
- 核心价值；
- 当前开发状态；
- 技术栈；
- 本地启动方式；
- 构建方式；
- 技术边界；
- 模拟数据免责声明。

启动命令：

```bash
npm install
npm run dev
```

构建命令：

```bash
npm run build
```

---

# 8. 工程质量要求

整个项目需要遵循以下规则：

1. 使用严格的 TypeScript 类型检查。
2. 尽量避免使用 any。
3. 不随意禁用 TypeScript 或 ESLint 检查。
4. 不使用空的 catch 吞掉异常。
5. 不硬编码未来实验的计算结果。
6. 不将复杂业务逻辑直接写在 App.tsx。
7. 不使用无意义的架构抽象。
8. 不提前实现不属于当前阶段的功能。
9. 保持模块职责清晰。
10. 不引入不必要的外部服务。
11. 保持依赖数量合理。
12. 不将 API Key、密码或个人信息写入仓库。
13. 不使用会破坏已有文件的危险命令。
14. 未经授权，不推送代码到远程仓库。
15. 如果工程决策与本提示词存在冲突，应记录原因。
16. 所有未完成的功能必须明确标注，不得伪装成已完成。

## 双人协作规范

- `src/engine/` 主要负责经济模拟与测试逻辑。
- `src/components/` 主要负责交互和界面。
- `src/data/` 保存共享实验参数和配置。
- `src/engine/types.ts` 是双方共同遵守的数据契约。
- 尽可能避免两人同时大规模修改同一个文件。
- 修改核心类型定义时，必须同步更新相关文档和使用方。
- 不允许前端和引擎各自定义一套含义相同但字段不同的数据结构。

---

# 9. Phase 01 验收标准

完成本阶段后，必须实际检查以下内容：

## 工程运行

- [ ] 项目已经在当前工作目录成功初始化。
- [ ] 所有必要依赖安装完成。
- [ ] React + Vite + TypeScript 正常工作。
- [ ] Tailwind CSS 样式能够正常生效。
- [ ] 项目能够通过 npm run dev 启动。
- [ ] 项目能够通过 npm run build 完成生产构建。
- [ ] TypeScript 不存在编译错误。
- [ ] 没有影响项目启动的错误。

## 数据与架构

- [ ] 核心 TypeScript 类型定义完整。
- [ ] 五种矿工策略数据已经初始化。
- [ ] Vulnerable Mechanism 预设已经定义。
- [ ] Mitigated Mechanism 预设已经定义。
- [ ] 默认压力测试参数已经定义。
- [ ] 所有评分权重及数据单位一致。
- [ ] Sybil 节点数量的处理规则已经明确。
- [ ] 内容有效性检测具有必要的数据字段。
- [ ] 核心引擎接口已建立或明确记录。
- [ ] UI 与经济计算模块职责分离。

## 基础界面

- [ ] 浏览器能够打开 Dashboard。
- [ ] 项目名称及副标题正常显示。
- [ ] 页面包含主要模块的基础布局。
- [ ] 未实现的功能明确标注。
- [ ] 不存在伪造的收益、实验或安全结果。
- [ ] 没有 Vite 默认演示页面残留。

## 文档

- [ ] AGENTS.md 已创建。
- [ ] README.md 已创建。
- [ ] PROJECT_CONTEXT.md 已创建。
- [ ] ARCHITECTURE.md 已创建。
- [ ] DEVELOPMENT_STATUS.md 已创建。
- [ ] 后续 AI Agent 可以通过文档恢复项目上下文。

---

# 10. 执行流程

现在开始直接执行，不需要先向我复述完整方案。

按照以下顺序工作：

1. 检查当前工作环境。
2. 初始化项目。
3. 安装必要依赖。
4. 建立目录结构。
5. 实现 TypeScript 数据契约。
6. 初始化矿工策略与机制预设。
7. 预留核心引擎结构。
8. 实现基础 Dashboard 页面。
9. 创建项目文档。
10. 执行生产构建与类型检查。
11. 在环境允许时实际检查浏览器页面。
12. 修复发现的工程错误。
13. 更新开发进度文档。
14. 在 Git 环境允许时创建本地阶段性 Commit。

推荐 Commit Message：

```text
feat: initialize subnet crash test project foundation
```

如果遇到非关键问题，优先采用能够保持工程可运行的简单方案，并记录技术决策。

不要因为无关紧要的设计细节阻塞开发。

不要在完成 Phase 01 后自动进入 Phase 02。

---

# 11. 最终交付报告

完成后，用中文向我提供一份简洁但明确的阶段性报告。

格式如下：

## Phase 01 Completion Report

### 1. 完成情况

说明本阶段实际完成了哪些内容。

### 2. 项目结构

展示主要目录及关键文件。

### 3. 技术依赖

说明实际安装的框架及主要依赖版本。

### 4. 验证结果

报告真实执行结果：

- npm run dev；
- npm run build；
- TypeScript 类型检查；
- 浏览器检查；
- Git Commit。

未执行的检查必须标注为未执行，不得虚构结果。

### 5. 启动方式

提供可以直接复制的启动命令。

### 6. 已知问题与技术决策

如实说明目前存在的问题、尚未实现的功能，以及与原计划不同的技术决策。

### 7. 下一阶段准备情况

说明是否已经具备进入 Phase 02 的工程条件。

如果所有核心验收条件均已满足，标记：

**Phase 01 — COMPLETE**

如果仍然存在阻塞问题，则标记：

**Phase 01 — INCOMPLETE**

并明确指出具体阻塞原因。

现在开始执行 Phase 01。