import { useState, type ChangeEvent, type JSX } from 'react';
import { Grid3X3, Play } from 'lucide-react';
import type { BoundaryFinding, BoundaryScan, GainBasis, MechanismConfig, MinerStrategy, StressExperimentResult, StressTestResult, TestStatus } from '../engine';
import { formatNumber, formatPercent } from '../utils/format';
import { localizeEngineText } from '../utils/presentation';
import type { StressFramework } from './useStressFramework';
import { Panel } from './Panel';

interface Props {
  framework: StressFramework;
  config: MechanismConfig;
  miners: MinerStrategy[];
  baselineConfig: MechanismConfig;
  onApply: (experiment: StressExperimentResult) => void;
}
const BASIS_LABELS: Record<GainBasis, string> = { 'per-node': '每节点', 'same-node': '同节点对决·运营者', 'same-budget': '同预算对决·运营者' };
function gainLabel(item: StressExperimentResult): string {
  return `${formatNumber(item.exploitGain)} ${item.exploitGainBasis ? `（${BASIS_LABELS[item.exploitGainBasis]}）` : '（无合格优势）'}`;
}
function statusClass(item: StressExperimentResult): string {
  return item.status === 'FAIL' ? 'fail' : item.status === 'N/A' ? 'na' : item.honestLoss ? 'warning' : 'pass';
}
function tooltip(item: StressExperimentResult): string {
  return `n=${item.result.config.sybilMultiplier}, p=${item.result.config.rewardExponent} · ${item.status}\n诚实净利润 ${formatNumber(item.result.honestProfit)} · 投机奖励 ${item.result.allocationStatus === 'none' ? 'N/A' : formatPercent(item.result.adversarialRewardShare)}\n套利优势 ${gainLabel(item)}\n风险：${item.risks.map((risk: StressExperimentResult['risks'][number]): string => localizeEngineText(risk.name)).join('、') || '未发现静态风险'}`;
}
function Snapshot({ batch }: { batch: StressTestResult }): JSX.Element {
  const c = batch.configSnapshot;
  return <p className="scope-note">配置快照：权重 {c.accuracyWeight}/{c.speedWeight}/{c.completenessWeight} · Q≥{c.qualityThreshold} · p={c.rewardExponent} · 隐藏测试 {c.hiddenTestEnabled ? '开' : '关'} · 内容验证 {c.contentValidationEnabled ? '开' : '关'} · seed={c.seed}。批量覆盖 n、奖励池、双方成本倍率和表现扰动。</p>;
}
function ExperimentDetail({ item, onApply }: { item: StressExperimentResult; onApply: Props['onApply'] }): JSX.Element {
  return <div className="stress-detail" data-testid="experiment-detail">
    <div className="stress-toolbar"><strong>{item.status} · {item.scenario.id}</strong><button type="button" className="button" onClick={(): void => onApply(item)}>应用到主 Dashboard</button></div>
    <p>节点 {item.result.config.sybilMultiplier} · 奖励指数 {item.result.config.rewardExponent} · 奖励池 {item.scenario.rewardPool} · 对抗成本 ×{item.scenario.adversarialCostMultiplier} · 诚实成本 ×{item.scenario.honestCostMultiplier} · 表现扰动 {formatPercent(item.scenario.performancePerturbation)}</p>
    <p>诚实净利润 <b>{formatNumber(item.result.honestProfit)}</b> · 投机奖励 {item.result.allocationStatus === 'none' ? 'N/A' : formatPercent(item.result.adversarialRewardShare)} · 最大优势 {gainLabel(item)}</p>
    <ul>{item.risks.map((risk: StressExperimentResult['risks'][number]): JSX.Element => <li key={risk.id}>{risk.id} · {localizeEngineText(risk.name)}：{localizeEngineText(risk.recommendation)}</li>)}</ul>
    <details><summary>判定依据与修复建议</summary>{item.result.tests.map((test: StressExperimentResult['result']['tests'][number]): JSX.Element => <p key={test.id}>{test.id} {test.status}：{localizeEngineText(test.explanation)}<br />{localizeEngineText(test.recommendation)}</p>)}{item.reasons.map((reason: string): JSX.Element => <p key={reason}>{localizeEngineText(reason)}</p>)}</details>
    <p className="scope-note">应用操作会更新当前机制配置及本实验的成本、表现假设；可在顶部选择 A/B 恢复默认矿工。不会改写保存的基线。</p>
  </div>;
}
function BoundaryReadout({ label, finding, scan }: { label: string; finding: BoundaryFinding; scan: BoundaryScan }): JSX.Element {
  const point = finding.firstRisk;
  return <div className="boundary-card"><span>{label}</span><strong>{point ? point.value : '未发现'}</strong>
    {point ? <><p>{finding.riskAtScanStart ? '风险从扫描起点即存在' : `前一测试点 ${finding.previousPoint?.value}`} · {point.experiment.risks.map((risk: StressExperimentResult['risks'][number]): string => localizeEngineText(risk.name)).join('、')}</p>
      <p>前 → 触发 → 后：诚实利润 {finding.previousPoint ? formatNumber(finding.previousPoint.experiment.result.honestProfit) : '—'} → {formatNumber(point.experiment.result.honestProfit)} → {finding.nextPoint ? formatNumber(finding.nextPoint.experiment.result.honestProfit) : '—'}；优势 {finding.previousPoint ? gainLabel(finding.previousPoint.experiment) : '—'} → {gainLabel(point.experiment)} → {finding.nextPoint ? gainLabel(finding.nextPoint.experiment) : '—'}</p></> : <p>No critical failure detected within the tested range.</p>}
    <small>扫描 {scan.range[0]}–{scan.range[1]} · 步长 {scan.precision} · N/A {scan.notApplicablePoints}。离散实验发现，不是全局精确边界。</small>
  </div>;
}
function RegressionTable({ before, after }: { before: StressTestResult; after: StressTestResult }): JSX.Element {
  const metrics: { label: string; before: number | null; after: number | null; percent?: boolean }[] = [
    { label: '通过实验', before: before.passedExperiments, after: after.passedExperiments },
    { label: '失败实验', before: before.failedExperiments, after: after.failedExperiments },
    { label: 'N/A 实验', before: before.notApplicableExperiments, after: after.notApplicableExperiments },
    { label: '通过率', before: before.passRate, after: after.passRate, percent: true },
    { label: '最坏套利优势', before: before.worstCaseExploitGain, after: after.worstCaseExploitGain },
    { label: '最坏诚实净利润', before: before.worstCaseHonestProfit, after: after.worstCaseHonestProfit },
  ];
  return <div className="stress-table-wrap"><table className="stress-table"><thead><tr><th>指标</th><th>Before</th><th>After</th><th>Change</th></tr></thead><tbody>{metrics.map((metric: typeof metrics[number]): JSX.Element => {
    const comparable = metric.label !== '最坏套利优势' || before.worstCaseExploitGainBasis === after.worstCaseExploitGainBasis || before.worstCaseExploitGain === 0 || after.worstCaseExploitGain === 0;
    const delta = comparable && metric.before !== null && metric.after !== null ? metric.after - metric.before : null;
    const format = (value: number | null): string => value === null ? 'N/A' : metric.percent ? formatPercent(value) : formatNumber(value);
    return <tr key={metric.label}><th>{metric.label}</th><td>{format(metric.before)}</td><td>{format(metric.after)}</td><td>{delta === null ? 'N/A（不可比）' : `${delta > 0 ? '+' : ''}${metric.percent ? `${formatNumber(delta * 100)} pp` : formatNumber(delta)}`}</td></tr>;
  })}</tbody></table></div>;
}

export function StressHeatmap({ framework, config, miners, baselineConfig, onApply }: Props): JSX.Element {
  const [filter, setFilter] = useState<TestStatus | 'ALL'>('ALL');
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState<StressExperimentResult | null>(null);
  const [sort, setSort] = useState<'gain' | 'honest'>('gain');
  const { report, regression, running } = framework;
  const outdated = report !== null && (JSON.stringify(report.batch.configSnapshot) !== JSON.stringify(config) || JSON.stringify(report.batch.minersSnapshot) !== JSON.stringify(miners));
  const regressionOutdated = regression !== null && (JSON.stringify(regression.result.after.configSnapshot) !== JSON.stringify(config)
    || JSON.stringify(regression.result.after.minersSnapshot) !== JSON.stringify(miners)
    || JSON.stringify({ ...baselineConfig, seed: config.seed }) !== JSON.stringify(regression.result.before.configSnapshot));
  const basisRank = (basis: GainBasis | null): number => basis === 'per-node' ? 0 : basis === 'same-node' ? 1 : basis === 'same-budget' ? 2 : 3;
  const experiments = report ? [...report.batch.experiments].filter((item: StressExperimentResult): boolean => filter === 'ALL' || item.status === filter).sort((a: StressExperimentResult, b: StressExperimentResult): number => sort === 'honest' ? a.result.honestProfit - b.result.honestProfit : basisRank(a.exploitGainBasis) - basisRank(b.exploitGainBasis) || b.exploitGain - a.exploitGain) : [];
  const selectExperiment = (item: StressExperimentResult): void => {
    setSelected(item);
    requestAnimationFrame((): void => document.querySelector('[data-selected-experiment]')?.scrollIntoView({ block: 'center' }));
  };
  const batch = report?.batch;
  const displayedSelection = selected && report && (report.batch.experiments.includes(selected) || report.matrix.cells.includes(selected)) ? selected : null;
  return <Panel id="stress" title="批量压力测试" subtitle="Stress Testing · Critical Boundary · Matched Regression" icon={Grid3X3} label={outdated ? 'Outdated' : 'Standard Scan'} labelTone={outdated ? 'neutral' : 'success'} className="stress-panel">
    <div className="stress-content">
      <div className="stress-toolbar"><button type="button" className="button stress-button" disabled={running} onClick={(): void => { void framework.runStress(); }}><Play size={13} />Run Stress Tests</button><span role="status">{framework.progress || '尚未运行'}</span></div>
      <p className="scope-note">Standard Scan evaluates predefined adversarial strategies. 静态攻击压力测试，不运行自适应寻优。Deep Scan 尚未实现；本结果不能证明 Adaptive Exploit 安全。所有金额为虚拟单位。</p>
      {framework.error && <p role="alert" className="stress-error">{framework.error}</p>}
      {outdated && <p className="status-banner banner-warning" data-testid="stress-outdated">Outdated · 当前配置或矿工假设已改变；下方保留上次扫描快照，请重新运行。</p>}
      {report && batch ? <>
        <Snapshot batch={batch} />
        <div className="stress-kpis" data-testid="stress-summary">
          <div><span>Total Experiments</span><strong>{batch.totalExperiments}</strong></div>
          <div><span>Pass Rate</span><strong>{batch.passRate === null ? 'N/A' : formatPercent(batch.passRate)}</strong><small>PASS / (PASS + FAIL) = {batch.passedExperiments}/{batch.passRateDenominator}</small></div>
          <div><span>Failed Experiments</span><strong>{batch.failedExperiments}</strong><small>N/A {batch.notApplicableExperiments} · PASS {batch.passedExperiments}</small></div>
          <div><span>Worst-case Exploit Gain</span><strong>{formatNumber(batch.worstCaseExploitGain)}</strong><small>{batch.worstCaseExploitGainBasis ? BASIS_LABELS[batch.worstCaseExploitGainBasis] : '未发现合格优势'}</small></div>
        </div>
        <div className="stress-rate" role="img" aria-label={`PASS ${batch.passedExperiments}, FAIL ${batch.failedExperiments}, N/A ${batch.notApplicableExperiments}`}>{(['PASS', 'FAIL', 'N/A'] as const).map((status: TestStatus): JSX.Element => <span key={status} className={`rate-${status === 'N/A' ? 'na' : status.toLowerCase()}`} style={{ width: `${100 * batch.experiments.filter((item: StressExperimentResult): boolean => item.status === status).length / batch.totalExperiments}%` }} />)}</div>
        <p>最坏诚实净利润 {formatNumber(batch.worstCaseHonestProfit)} · 诚实亏损实验 {batch.honestLossExperiments}（独立经济警告，不计入 FAIL） · 最常见漏洞 {batch.mostFrequentVulnerability ? `${localizeEngineText(batch.mostFrequentVulnerability.name)} (${batch.mostFrequentVulnerability.count})` : '未发现'}</p>
        <p className="scope-note">PASS 要求四项静态检测均适用且通过；任一 FAIL 则 FAIL；剩余不完整判断为 N/A。最大优势优先按每节点、再同节点、再同预算依据选择，同依据内取最大值，不能跨依据直接比较。</p>
        <details><summary>最危险实验 · {batch.worstCaseScenario?.scenario.id}</summary>{batch.worstCaseScenario && <ExperimentDetail item={batch.worstCaseScenario} onApply={onApply} />}</details>
        <h3>Critical Boundary · 临界条件</h3>
        <div className="boundary-grid"><BoundaryReadout label="Critical Sybil Node Count · 低质量套利" finding={report.boundary.sybil.lowQualityExploit} scan={report.boundary.sybil} /><BoundaryReadout label="Honest Miner Loss Threshold · 节点扫描" finding={report.boundary.sybil.honestLoss} scan={report.boundary.sybil} /><BoundaryReadout label="Reward Curve · 首个风险" finding={report.boundary.rewardCurve.anyRisk} scan={report.boundary.rewardCurve} /></div>
        <div data-testid="reward-risk-ranges"><p>Reward Curve Risk Range：{report.boundary.rewardCurve.anyRisk.intervals.map((interval: { start: number; end: number }): string => `[${interval.start}, ${interval.end}]`).join('、') || '测试范围内未发现'} · 多个风险区间：{report.boundary.rewardCurve.anyRisk.multipleRiskIntervals ? '是' : '否'}</p>
          <p>低质量套利区间：{report.boundary.rewardCurve.lowQualityExploit.intervals.map((interval: { start: number; end: number }): string => `[${interval.start}, ${interval.end}]`).join('、') || '未发现'}；诚实亏损区间：{report.boundary.rewardCurve.honestLoss.intervals.map((interval: { start: number; end: number }): string => `[${interval.start}, ${interval.end}]`).join('、') || '未发现'}</p>
          <p>未发现风险的离散区间：{report.boundary.rewardCurve.noRiskIntervals.map((interval: { start: number; end: number }): string => `[${interval.start}, ${interval.end}]`).join('、') || '无'}；N/A 区间：{report.boundary.rewardCurve.notApplicableIntervals.map((interval: { start: number; end: number }): string => `[${interval.start}, ${interval.end}]`).join('、') || '无'}。区间仅连接连续测试点，不推断点间安全。</p>
        </div>
        <h3>Risk Heatmap · 独立 20 个实验</h3><p className="scope-note">X：Reward Exponent；Y：Sybil Node Count。其余参数保持扫描快照值。点击查看详情，再应用参数更新当前配置。</p>
        <div className="risk-matrix" role="group" aria-label="风险热力图"><span>n / p</span>{report.matrix.rewardExponents.map((p: number): JSX.Element => <strong key={p}>{p}</strong>)}{report.matrix.sybilCounts.map((n: number): JSX.Element => <div key={n} className="matrix-row"><strong>{n}</strong>{report.matrix.cells.filter((item: StressExperimentResult): boolean => item.scenario.sybilMultiplier === n).map((cell: StressExperimentResult): JSX.Element => <button type="button" key={cell.scenario.id} className={`risk-cell ${statusClass(cell)}`} title={tooltip(cell)} aria-label={tooltip(cell)} onClick={(): void => selectExperiment(cell)}>{cell.status === 'PASS' && cell.honestLoss ? '⚠ 警告' : cell.status}</button>)}</div>)}</div>
        <p className="scope-note">绿色 PASS · 红色 FAIL · 黄色 经济警告 · 灰色 N/A；N/A 附带亏损仍显示 N/A，详情保留警告。热力图与临界扫描不计入 324 场景统计。</p>
        {displayedSelection && <div data-selected-experiment><ExperimentDetail item={displayedSelection} onApply={onApply} /></div>}
        <h3>Experiment Explorer · 实验查看</h3><div className="stress-toolbar"><label>状态 <select aria-label="筛选实验状态" value={filter} onChange={(event: ChangeEvent<HTMLSelectElement>): void => setFilter(event.target.value as TestStatus | 'ALL')}>{['ALL', 'PASS', 'FAIL', 'N/A'].map((status: string): JSX.Element => <option key={status}>{status}</option>)}</select></label><label>排序 <select aria-label="实验排序" value={sort} onChange={(event: ChangeEvent<HTMLSelectElement>): void => setSort(event.target.value as 'gain' | 'honest')}><option value="gain">最大套利优势（依据分组）</option><option value="honest">最低诚实净利润</option></select></label><span>{experiments.length} 个匹配实验</span></div>
        <div className="stress-table-wrap"><table className="stress-table"><thead><tr><th>实验 ID</th><th>状态</th><th>诚实净利润</th><th>套利优势</th><th>详情</th></tr></thead><tbody>{experiments.slice(0, expanded ? undefined : 8).map((item: StressExperimentResult): JSX.Element => <tr key={item.scenario.id}><td>{item.scenario.id}</td><td>{item.status}{item.honestLoss ? ' · 亏损' : ''}</td><td>{formatNumber(item.result.honestProfit)}</td><td>{gainLabel(item)}</td><td><button className="text-button" type="button" onClick={(): void => selectExperiment(item)}>查看实验</button></td></tr>)}</tbody></table></div><button type="button" className="text-button" onClick={(): void => setExpanded(!expanded)}>{expanded ? '收起实验' : '展开全部匹配实验'}</button>
        <p className="scope-note">实际计算：批量 {formatNumber(report.timings.batchMs)} ms · 热力图 {formatNumber(report.timings.matrixMs)} ms · 临界扫描 {formatNumber(report.timings.boundaryMs)} ms · 总墙钟 {formatNumber(report.timings.wallMs)} ms · 最大 12 场景分片 {formatNumber(report.timings.maxChunkMs)} ms。</p>
      </> : <p>点击运行，生成 324 组批量实验、20 格独立热力图、1–20 节点和 p=1–5（步长 0.25）临界扫描。</p>}
      <h3>Batch Regression · 批量回归</h3><button type="button" className="button" disabled={running} onClick={(): void => { void framework.runRegression(); }}>运行批量回归 · Baseline vs Current</button>
      <p className="scope-note">使用「对比分析」保存的 Baseline 与当前机制。双方共用当前初始矿工和当前 seed；324 网格覆盖原配置中的节点数、奖励池、双方成本倍率和表现扰动。只比较权重、质量门槛、奖励指数和两项验证开关。</p>
      {regressionOutdated && <p className="status-banner banner-warning" data-testid="regression-outdated">Outdated · 基线、当前配置或矿工假设已改变；下方为上次回归快照。</p>}
      {regression && <div data-testid="batch-regression"><p>Baseline：{regression.baselineLabel} → 当前快照 · seed={regression.result.conditions.seed}</p><Snapshot batch={regression.result.before} /><Snapshot batch={regression.result.after} /><RegressionTable before={regression.result.before} after={regression.result.after} />
        <p>优势依据：Before {regression.result.before.worstCaseExploitGainBasis ?? '无'} → After {regression.result.after.worstCaseExploitGainBasis ?? '无'}。通过率分母：{regression.result.before.passRateDenominator} → {regression.result.after.passRateDenominator}；N/A 单独记录。</p>
        <div className="transition-grid">{Object.entries(regression.result.transitionCounts).map(([transition, count]: [string, number]): JSX.Element => <div key={transition}><span>{transition}</span><strong>{count}</strong></div>)}</div>
        <p>已修复 {regression.result.fixed.length} · 新增风险 {regression.result.introduced.length} · 未解决 {regression.result.unresolved.length} · 涉及 N/A {regression.result.involvingNA.length}。整体通过率提升不代表全部漏洞已修复。</p>
        {([['新增风险', regression.result.introduced], ['仍存在的漏洞', regression.result.unresolved], ['涉及 N/A', regression.result.involvingNA]] as const).map(([label, pairs]: readonly [string, typeof regression.result.transitions]): JSX.Element => <details key={label}><summary>{label}（{pairs.length}）</summary>{pairs.slice(0, 12).map((pair: typeof pairs[number]): JSX.Element => <ExperimentDetail key={pair.id} item={pair.after} onApply={onApply} />)}{pairs.length > 12 && <p>以上展示前 12 个，完整结果已保存在本次回归内存中。</p>}</details>)}
        <p className="scope-note">回归计算 {formatNumber(regression.computeMs)} ms · 墙钟 {formatNumber(regression.wallMs)} ms · 最大分片 {formatNumber(regression.maxChunkMs)} ms。</p></div>}
    </div>
  </Panel>;
}
