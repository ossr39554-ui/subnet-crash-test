# Subnet Crash Test

**子网激励机制碰撞实验室** — Break Your Incentives Before Others Do.

**极光实验室 Aurora Lab · Julian Sol（单人项目）**  
WeChat: ChasingAurora888

Bittensor 子网激励规则的链下对抗测试工具，提供经济仿真、公平资源比较、180候选独立搜索、324静态场景、热力图、临界边界和配对回归。全部输入是假设性性能/成本，奖励是虚拟单位，有限实验不构成真实网络安全认证。

## 参赛入口 / Submission

- **Project MVP:** https://ossr39554-ui.github.io/subnet-crash-test/
- **Ideathon Proposal:** [正式方案 PDF](https://ossr39554-ui.github.io/subnet-crash-test/proposal.pdf) · [Markdown](submission/proposal/项目方案.md)
- **Demo Deck + 中文讲解视频:** [统一路演入口](https://ossr39554-ui.github.io/subnet-crash-test/deck.html) · [路演 PDF](https://ossr39554-ui.github.io/subnet-crash-test/deck.pdf) · [可编辑 PPTX](submission/deck/演示文稿.pptx)
- **项目讲解视频:** [1080p MP4](https://github.com/ossr39554-ui/subnet-crash-test/releases/download/v0.9.0-submission/subnet-crash-test-demo.mp4)
- **原片及完整交付包:** [GitHub Release](https://github.com/ossr39554-ui/subnet-crash-test/releases/tag/v0.9.0-submission)
- **实验与技术证据:** [原始数据、图表和验证日志](submission/evidence/)
- **路演辅助材料:** [讲稿、演示顺序及问答](submission/pitch/)

## 本地运行与复现

Node.js `^20.19.0 || >=22.12.0`，npm，无需环境变量或密钥。

```sh
npm ci
npm run dev
```

```sh
npm run typecheck
npm run lint
npm run test:engine
npm run validate:engine
npm run build
npm run preview
```

首次安装需要网络，运行不依赖外部 API 或 CDN。默认 A 展示风险；点击批量压力测试，再切到候选 B，在对比分析运行批量回归。输入改变后旧批次标记 Outdated，刷新重置实验。Deep Scan 未实现。

当前58项测试通过。A/B默认静态0/4对4/4；324静态场景PASS为0对324；另一个独立180候选搜索空间合格攻击为59对0。Standard Scan关闭自适应搜索。

`src/engine/index.ts` 是纯函数引擎入口，`src/engine/types.ts` 定义契约。动画源码见 `presentation/`；原始私人配音和中间音轨不公开，成品视频保留在Release。完整实验复现说明见 `submission/evidence/复现说明.md`。

## 范围

无真实子网部署、TAO交易、真实隐藏测试服务或链上惩罚。商业模式与真实机制适配仍属规划。公开可读不等于另行授予开源许可证。
