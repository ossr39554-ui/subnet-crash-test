# Subnet Crash Test 最终交付入口

**子网激励机制碰撞实验室** · Break Your Incentives Before Others Do.

团队：**极光实验室 Aurora Lab**｜作者：**Julian Sol（单人项目）**  
联系：WeChat **ChasingAurora888**｜版本：0.9.0-rc.1｜交付：2026-12-13（Asia/Tokyo）

本项目是 Bittensor 子网激励机制的链下对抗测试工具。输入规则与策略假设，观察评分、奖励、成本和低质量策略的经济优势。无需后端、钱包、API 密钥或链上部署。所有经济值均为虚拟单位，有限实验结果不是网络安全认证。

## 评委推荐查看顺序

1. [演示文稿 PDF](02_Presentation/演示文稿.pdf)：7 页正式 Deck，按约 3 分 30 秒讲解。另有 [可编辑 PPTX](02_Presentation/演示文稿.pptx)。
2. [项目方案 PDF](01_Project_Proposal/项目方案.pdf)：9 页，覆盖六个官方模块。另有 [Markdown 版](01_Project_Proposal/项目方案.md)。
3. [公开关键源码](https://github.com/ossr39554-ui/subnet-crash-test)：已公开，匿名可访问。按作者要求仅上传关键代码、测试、配置与运行说明。
4. [技术证据复现说明](04_Technical_Evidence/复现说明.md)：默认 A/B、324 场景、独立热力图、临界边界、自适应搜索与配对回归。

## 本地体验 MVP 与动画

在本 `submission/` 目录打开终端：

```sh
python3 -m http.server 8000
```

- MVP：<http://localhost:8000/05_Demo/MVP静态版/>
- 已有 HTML 动画：<http://localhost:8000/05_Demo/HTML演示/>

两者均自带本地运行资产，服务启动后不需要外网。不通过 file:// 双击加载应用。默认 A 展示风险，点击顶部批量压力测试，再选择候选 B，在对比分析运行匹配回归。输入变化后结果可能 Outdated，须重跑；刷新重置实验。

视频备用：[1080p MP4](05_Demo/演示视频_1080p_兼容版.mp4)，约 2 分 35 秒，已有配音；[4K MOV](05_Demo/演示视频_4K_原始成品.mov) 为原始成品。视频和 HTML 不替代正式 Deck。现场优先使用 PDF，视频音频需作者在投影设备上确认。

## 从源码运行与验证

进入 `03_MVP_Source_Code/项目完整源代码/`，Node 版本需满足 `^20.19.0 || >=22.12.0`：

```sh
npm ci
npm run typecheck
npm run lint
npm run test:engine
npm run validate:engine
npm run build
npm run dev
```

首次安装需要网络，后续本地运行无外部 API 依赖。无环境变量，`.env.example` 仅包含说明。完整步骤及动画源码构建见 [源码入口](03_MVP_Source_Code/README.md)。默认构建服务于网站根路径；打包提供的便携 MVP 额外以 `vite build --base=./` 生成，可在子目录本地演示。

## 目录用途

| 目录 | 内容 |
| --- | --- |
| 01_Project_Proposal | 六模块项目方案，Markdown 与 PDF |
| 02_Presentation | 正式中文 7 页 Deck，PPTX 与 PDF |
| 03_MVP_Source_Code | 可独立安装、运行、测试的完整源码及动画源码 |
| 04_Technical_Evidence | 历史阶段报告、原始/本次 JSON、648 行导出 CSV、图表和检查日志 |
| 05_Demo | 两种视频格式、HTML 动画、便携静态 MVP 与最新备用截图 |
| 06_Pitch | 约 3 分 30 秒讲稿、操作顺序、创新点和评委问答 |
| 07_Submission_Report.md | 官方要求对照、验证结果、限制与提交建议 |

## 在线提交状态

| 项目 | 状态与操作 |
| --- | --- |
| GitHub 公开关键源码 | https://github.com/ossr39554-ui/subnet-crash-test，已验证公开可读 |
| 方案在线文档 | 待人工上传：上传 `01_Project_Proposal/项目方案.pdf` 或 `.md` 到比赛平台/网盘，设“任何持链接者可查看，无需登录” |
| Deck 在线预览 | 待人工上传：如表单要求链接，上传 `02_Presentation/演示文稿.pdf` 并设公开只读；如支持附件，直接上传 PDF/PPTX |
| MVP 在线体验 | 尚未部署；公开源码已满足“原型、源码或提案公开链接”这一选项。仅本地 localhost 地址不可填写为线上链接 |

按作者要求 GitHub 只放关键代码，其余材料没有上传。ZIP 是统一备份与交付包，不代替公开源码链接。最终提交表单操作由作者完成。

## 结论与边界

本次 58 项工程自动化测试通过。默认静态检查 A 0/4、B 4/4；Standard Scan 的静态场景 PASS A 0/324、B 324/324；另一个独立搜索空间合格攻击 A 59/180、B 0/180。324 个回归配对均 FAIL→PASS，测试空间内无新增失败。Standard Scan 不运行自适应搜索。

隐藏测试和内容验证目前为实验开关，未实现真实检测服务、链上罚没、验证者防串谋、真实成本采集、Deep Scan 或真实子网适配。商业付费、收入与客户尚未验证。历史文档中的两人团队/旧阶段待实现描述保留为历史记录，以本入口和最终报告为准。
