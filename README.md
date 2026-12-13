# Subnet Crash Test

**子网激励机制碰撞实验室** · Break Your Incentives Before Others Do.

作者：Julian Sol｜极光实验室 Aurora Lab（单人项目）

浏览器内的 Bittensor 子网激励规则链下测试原型。提供机制编辑、五类策略仿真、四项静态诊断、公平资源对照、180 候选独立搜索、324 场景 Standard Scan、边界/热力图和配对回归。

## Run

Node.js `^20.19.0 || >=22.12.0` and npm.

```sh
npm ci
npm run dev
```

打开 Vite 输出的本地 URL。无需 .env、密钥、后端、钱包或外部 API。首次安装依赖需要网络，应用运行后无 CDN 依赖。

## Verify

```sh
npm run typecheck
npm run lint
npm run test:engine
npm run validate:engine
npm run build
npm run preview
```

`npm run validate:engine -- --record` 生成完整 A/B 与压力实验 JSON 到 docs/。先运行 test:engine 后，也可 `node output/tests/scripts/validate-release.js` 生成紧凑发布记录。默认验证仅打印结果。

## Use

1. 默认机制 A 查看静态风险和独立自适应搜索。
2. 在机制设计编辑权重、质量门槛、奖励指数及实验假设。
3. 点击批量压力测试运行 324 个静态场景及独立边界/热力图。
4. 切到候选缓解机制 B，在对比分析运行同条件批量回归。
5. 输入变更后旧批次标为 Outdated，需重跑；刷新不保存实验。Deep Scan 未实现。

## Boundaries

全部性能和成本为可编辑实验假设，奖励/利润为虚拟单位。非官方 Bittensor / Yuma 公式，无真实网络部署。A/B：静态 0/4 对 4/4，324 场景 PASS 0 对 324，另一个独立 180 候选空间合格攻击 59 对 0。仅是有限模型结果，不构成真实网络安全认证、连续空间最优或市场验证。

React + Vite + strict TypeScript + Tailwind v4 + Recharts。`src/engine/types.ts` 为契约，`src/engine/index.ts` 为公开入口。纯函数、确定性、输入不变；UI 不复制经济逻辑。Standard Scan 关闭自适应搜索。

此公开仓库按作者要求只保留关键代码、测试、配置与运行说明。正式方案、Deck、视频和完整证据在独立交付包中，不在此仓库。公开可读不等于另行授予开源许可证。
