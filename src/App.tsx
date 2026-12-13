import { useMemo, useState, type JSX } from 'react';
import {
  AlertTriangle, ArrowUpRight, LayoutDashboard, SlidersHorizontal,
  Network, ScanLine, ArrowLeftRight, type LucideIcon,
} from 'lucide-react';
import { createDefaultMiners } from './data/miners';
import { createPresetConfig, MITIGATED_PRESET, VULNERABLE_PRESET } from './data/presets';
import { runSimulation } from './engine';
import type { MechanismConfig, MinerStrategy, SimulationResult, StressExperimentResult } from './engine/types';
import { AdaptiveExploitCard } from './components/AdaptiveExploitCard';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { MechanismEditor } from './components/MechanismEditor';
import { Metrics } from './components/Metrics';
import { MinerNetwork } from './components/MinerNetwork';
import {
  RegressionComparison,
  type BaselineSnapshot,
} from './components/RegressionComparison';
import { RewardChart } from './components/RewardChart';
import { RiskReport } from './components/RiskReport';
import { StressHeatmap } from './components/StressHeatmap';
import { useStressFramework } from './components/useStressFramework';
import { formatNumber, formatPercent } from './utils/format';
import { localizeEngineText } from './utils/presentation';
import { detectActivePreset, presetDisplayName, type ActivePresetId } from './utils/weights';

type ViewId = 'overview' | 'designer' | 'miners' | 'testing' | 'comparison';
interface WorkspaceView {
  id: ViewId;
  label: string;
  english: string;
  description: string;
  icon: LucideIcon;
}

const VIEWS: readonly WorkspaceView[] = [
  {
    id: 'overview', label: '总览', english: 'OVERVIEW', icon: LayoutDashboard,
    description: '在部署之前，发现激励机制中的薄弱环节。',
  },
  {
    id: 'designer', label: '机制设计', english: 'MECHANISM DESIGNER', icon: SlidersHorizontal,
    description: '调整评分与奖励规则，即时观察激励如何改变。',
  },
  {
    id: 'miners', label: '矿工模拟', english: 'MINER SIMULATION', icon: Network,
    description: '比较五类策略，理解谁在贡献价值、谁在获取奖励。',
  },
  {
    id: 'testing', label: '攻击诊断', english: 'ADVERSARIAL TESTING', icon: ScanLine,
    description: '从已知攻击到自适应搜索，追踪低质量策略的经济优势。',
  },
  {
    id: 'comparison', label: '对比分析', english: 'COMPARISON', icon: ArrowLeftRight,
    description: '冻结一个基线，用同一组策略检验机制的改进效果。',
  },
];

interface SimulationOutcome {
  result: SimulationResult | null;
  error: string | null;
}

function createBaselineSnapshot(
  label: string,
  config: MechanismConfig,
  miners: MinerStrategy[],
): BaselineSnapshot {
  const configCopy: MechanismConfig = { ...config };
  const minersCopy: MinerStrategy[] = miners.map(
    (miner: MinerStrategy): MinerStrategy => ({ ...miner }),
  );
  return {
    label,
    config: configCopy,
    miners: minersCopy,
    result: runSimulation(configCopy, minersCopy),
  };
}

export default function App(): JSX.Element {
  const [view, setView] = useState<ViewId>('overview');
  const [chartMode, setChartMode] = useState<'operator' | 'node'>('operator');
  const [miners, setMiners] = useState<MinerStrategy[]>((): MinerStrategy[] => createDefaultMiners());
  const [config, setConfig] = useState<MechanismConfig>((): MechanismConfig =>
    createPresetConfig(VULNERABLE_PRESET),
  );
  const [baseline, setBaseline] = useState<BaselineSnapshot>((): BaselineSnapshot =>
    createBaselineSnapshot(
      '脆弱机制 A',
      createPresetConfig(VULNERABLE_PRESET),
      createDefaultMiners(),
    ),
  );

  const stressFramework = useStressFramework(config, miners, baseline.config, baseline.label);

  const activePreset = useMemo(
    (): ActivePresetId => detectActivePreset(config),
    [config],
  );

  const simulation = useMemo<SimulationOutcome>((): SimulationOutcome => {
    try {
      const result = runSimulation(config, miners);
      return { result, error: null };
    } catch (caught: unknown) {
      const message =
        caught instanceof Error ? caught.message : '机制配置无效。';
      return { result: null, error: message };
    }
  }, [config, miners]);

  const handleSelectVulnerable = (): void => {
    setConfig(createPresetConfig(VULNERABLE_PRESET));
    setMiners(createDefaultMiners());
  };

  const handleSelectMitigated = (): void => {
    setConfig(createPresetConfig(MITIGATED_PRESET));
    setMiners(createDefaultMiners());
  };

  const handleResetConfig = (): void => {
    setConfig(createPresetConfig(VULNERABLE_PRESET));
    setMiners(createDefaultMiners());
  };

  const handleSaveBaseline = (): void => {
    if (!simulation.result) return;
    const label =
      activePreset === 'custom'
        ? `自定义 (Q≥${config.qualityThreshold}, p=${config.rewardExponent}, n=${config.sybilMultiplier})`
        : presetDisplayName(activePreset);
    setBaseline(createBaselineSnapshot(label, config, miners));
  };

  const handleResetBaseline = (): void => {
    setBaseline(
      createBaselineSnapshot(
        '脆弱机制 A',
        createPresetConfig(VULNERABLE_PRESET),
        createDefaultMiners(),
      ),
    );
  };

  const applyExperiment = (experiment: StressExperimentResult): void => {
    setConfig({ ...experiment.result.config });
    setMiners(experiment.inputMiners.map((miner: MinerStrategy): MinerStrategy => ({ ...miner })));
    navigate('overview');
  };

  const result = simulation.result;
  const currentView = VIEWS.find(
    (item: WorkspaceView): boolean => item.id === view,
  ) ?? VIEWS[0];
  const failedTests = result?.tests.filter(
    (test: SimulationResult['tests'][number]): boolean => test.status === 'FAIL',
  ) ?? [];
  const navigate = (next: ViewId): void => {
    setView(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  let overviewTitle = '等待有效配置';
  let overviewDescription = '请检查机制参数。';
  if (result) {
    if (result.allocationStatus === 'none') {
      overviewTitle = '奖励池未分配，静态检查暂不可比较';
      overviewDescription = `奖励池全部未分配，运营成本仍计入。诚实矿工净利润为 ${formatNumber(result.honestProfit)} 虚拟单位。`;
    } else {
      overviewTitle = failedTests.length > 0
        ? `发现 ${failedTests.length} 类静态攻击风险`
        : result.adaptiveExploit?.isExploitable
          ? '静态检查通过，自适应搜索仍发现漏洞'
          : '当前场景通过，搜索网格内未发现合格漏洞';
      overviewDescription = `对抗策略获得 ${formatPercent(result.adversarialRewardShare, 2)} 的已分配奖励；诚实矿工净利润为 ${formatNumber(result.honestProfit)} 虚拟单位。`;
    }
  }

  return (
    <DashboardLayout
      activePreset={activePreset}
      onSelectVulnerable={handleSelectVulnerable}
      onSelectMitigated={handleSelectMitigated}
      onReset={handleResetConfig}
      stressRunning={stressFramework.running}
      onRunStress={(): void => {
        navigate('testing');
        requestAnimationFrame((): void => document.getElementById('stress')?.scrollIntoView({ block: 'start' }));
        void stressFramework.runStress();
      }}
    >
      {simulation.error && (
        <div className="status-banner banner-error" role="alert">
          <AlertTriangle size={15} aria-hidden="true" />
          <div>
            <strong>配置校验失败：</strong> {localizeEngineText(simulation.error)}
          </div>
        </div>
      )}

      {result && result.warnings.length > 0 && (
        <div className="status-banner banner-warning" role="status" data-testid="simulation-warning">
          <AlertTriangle size={15} aria-hidden="true" />
          <div>
            <strong>模拟提示：</strong> {result.warnings.map(localizeEngineText).join(' ')}
          </div>
        </div>
      )}

      <nav className="view-nav" aria-label="工作区导航">
        {VIEWS.map((item: WorkspaceView): JSX.Element => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={view === item.id ? 'page' : undefined}
              onClick={(): void => navigate(item.id)}
            >
              <Icon size={16} aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className="page-heading">
        <div>
          <p className="eyebrow">{currentView.english}</p>
          <h1>{currentView.label}</h1>
          <p>{currentView.description}</p>
        </div>
        <span className="scenario-indicator"><span className={`status-dot ${result ? 'live' : ''}`} />{presetDisplayName(activePreset)} · 即时计算</span>
      </div>

      <div hidden={view !== 'overview'} className="view-content">
        <Metrics result={result} />
        <section className={`verdict-card ${result?.adaptiveExploit?.isExploitable || failedTests.length > 0 ? 'verdict-risk' : ''}`}>
          <div><p className="eyebrow">当前实验结论</p>
            <h2>{overviewTitle}</h2>
            <p>{overviewDescription} 所有结论仅适用于当前实验假设。</p>
          </div>
          <button type="button" className="button primary-button" onClick={(): void => navigate('testing')}>查看诊断<ArrowUpRight size={16} /></button>
        </section>
        <div className="overview-grid">
          {view === 'overview' && result && (
            <RewardChart
              miners={result.miners}
              adversarialRewardShare={result.adversarialRewardShare}
              totalDistributedReward={result.totalDistributedReward}
              undistributedReward={result.undistributedReward}
              allocationStatus={result.allocationStatus}
              viewMode={chartMode}
              onViewModeChange={setChartMode}
            />
          )}
          <aside className="experiment-guide">
            <p className="eyebrow">一次实验，看清激励</p><h2>让规则经得起对抗。</h2>
            <p>Bittensor 子网（Subnet）的链下实验沙盒。用可复现的策略检验奖励规则，再比较候选缓解方案。</p>
            <ol>
              <li><strong>观察脆弱机制 A</strong><span>先看对抗策略如何占据奖励池。</span></li>
              <li><strong>切换候选机制 B</strong><span>观察质量门槛与验证规则的影响。</span></li>
              <li><strong>对比优化效果</strong><span>保留基线，检查收益与风险的变化。</span></li>
            </ol>
            <button type="button" className="text-button" onClick={(): void => navigate('designer')}>调整机制参数<ArrowUpRight size={15} /></button>
            <div className="scope-note">本地计算 · 无需钱包<br />虚拟经济单位，非 TAO；不代表真实网络安全认证。</div>
          </aside>
        </div>
      </div>

      <div hidden={view !== 'designer'} className="view-content">
        <div className="designer-grid">
          <MechanismEditor config={config} activePreset={activePreset} onChange={setConfig} />
          <aside className="experiment-guide live-preview"><p className="eyebrow">实时反馈</p><h2>每次调整，即时重算。</h2>
            <dl className="preview-metrics">
              <div>
                <dt>诚实矿工净利润</dt>
                <dd>{result ? formatNumber(result.honestProfit) : '—'}</dd>
              </div>
              <div>
                <dt>对抗策略奖励占比</dt>
                <dd>{result && result.allocationStatus !== 'none'
                  ? formatPercent(result.adversarialRewardShare, 2) : '—'}</dd>
              </div>
              <div>
                <dt>静态检查未通过</dt>
                <dd>{result ? failedTests.length : '—'} / 4</dd>
              </div>
            </dl>
            <p>权重自动平衡为 100%。提高奖励指数并不必然降低风险，可能放大对抗策略已有的评分优势。</p>
            <button type="button" className="text-button" onClick={(): void => navigate('overview')}>查看奖励分布<ArrowUpRight size={15} /></button>
            <div className="scope-note">参数均为可编辑的实验假设，非真实网络数据。候选机制 B 仅在已记录的有界实验中评估。</div>
          </aside>
        </div>
      </div>
      <div hidden={view !== 'miners'} className="view-content">
        {result ? (
          <MinerNetwork
            miners={miners}
            results={result.miners}
            totalDistributedReward={result.totalDistributedReward}
            allocationStatus={result.allocationStatus}
          />
        ) : <p>请修正无效参数以查看矿工模拟。</p>}
      </div>
      <div hidden={view !== 'testing'} className="view-content">
        <nav className="section-shortcuts" aria-label="诊断模块导航">
          <a href="#risks">静态诊断</a><a href="#adaptive-title">自适应搜索 · 180 候选</a><a href="#stress">压力测试与临界点</a>
        </nav>
        <RiskReport tests={result ? result.tests : []} allocationStatus={result?.allocationStatus} />
        <AdaptiveExploitCard result={result?.adaptiveExploit} />

      </div>
      <div hidden={view !== 'comparison'} className="view-content">
        <RegressionComparison baseline={baseline} currentLabel={presetDisplayName(activePreset)} currentConfig={config}
          currentResult={result} currentMiners={miners} onSaveBaseline={handleSaveBaseline} onResetBaseline={handleResetBaseline} />
        <p className="scope-note">当前为单场景快照对比：基线与当前输入独立保存；矿工假设不同会明确提示。批量回归使用相同的当前初始矿工与环境网格，可在下方显式运行。</p>
      </div>
      <div hidden={view !== 'testing' && view !== 'comparison'} className="view-content">
        <StressHeatmap framework={stressFramework} config={config} miners={miners} baselineConfig={baseline.config} onApply={applyExperiment} />
      </div>
    </DashboardLayout>
  );
}
