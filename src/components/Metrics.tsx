import type { JSX } from 'react';
import { CircleCheck, Coins, Crosshair, ShieldAlert } from 'lucide-react';
import type { SimulationResult, TestResult } from '../engine/types';
import { formatGainBasis, formatNumber, formatPercent } from '../utils/format';

interface MetricsProps {
  result: SimulationResult | null;
}

type Tone = 'success' | 'danger' | 'warning' | 'neutral';

export function Metrics({ result }: MetricsProps): JSX.Element {
  if (!result) {
    return (
      <section className="metrics" aria-label="模拟指标">
        <div className="metric tone-neutral">
          <div className="metric-label">
            <span>静态检查通过</span>
            <CircleCheck size={15} aria-hidden="true" />
          </div>
          <div className="metric-value">—</div>
          <p className="metric-detail">等待有效配置</p>
        </div>
        <div className="metric tone-neutral">
          <div className="metric-label">
            <span>诚实矿工净利润</span>
            <Coins size={15} aria-hidden="true" />
          </div>
          <div className="metric-value">—</div>
          <p className="metric-detail">运营者总净利润（虚拟单位）</p>
        </div>
        <div className="metric tone-neutral">
          <div className="metric-label">
            <span>对抗策略奖励占比</span>
            <ShieldAlert size={15} aria-hidden="true" />
          </div>
          <div className="metric-value">—</div>
          <p className="metric-detail">占已分配奖励池的比例</p>
        </div>
        <div className="metric tone-neutral">
          <div className="metric-label">
            <span>自适应漏洞搜索</span>
            <Crosshair size={15} aria-hidden="true" />
          </div>
          <div className="metric-value metric-value-status">尚未评估</div>
          <p className="metric-detail">等待搜索 180 个候选策略</p>
        </div>
      </section>
    );
  }

  const totalTests = result.tests.length;
  const passedCount = result.tests.filter((t: TestResult): boolean => t.status === 'PASS').length;
  const failedCount = result.tests.filter((t: TestResult): boolean => t.status === 'FAIL').length;
  const naCount = result.tests.filter((t: TestResult): boolean => t.status === 'N/A').length;

  const noAllocation = result.allocationStatus === 'none';

  const testsTone: Tone =
    naCount === totalTests ? 'neutral' : failedCount > 0 ? 'danger' : passedCount === totalTests ? 'success' : 'warning';

  const testsDetail =
    naCount === totalTests
      ? `${naCount} 不适用 · 诚实对照未获正奖励`
      : failedCount > 0
        ? `${failedCount} 项未通过 · ${passedCount} 项通过${naCount > 0 ? ` · ${naCount} N/A` : ''}`
        : `当前场景 ${passedCount} 项全部通过`;

  const honestTone: Tone =
    result.honestProfit <= 0
      ? 'danger'
      : failedCount === 0 && !result.adaptiveExploit?.isExploitable
        ? 'success'
        : 'warning';

  const honestPerNode = result.honestProfitPerNode ?? result.honestProfit;
  const honestDetail = `运营者总利润 · 每节点 ${formatNumber(honestPerNode)} 虚拟单位`;

  const shareTone: Tone = noAllocation
    ? 'neutral'
    : result.adversarialRewardShare > 0.25
      ? 'danger'
      : result.adversarialRewardShare > 0
        ? 'warning'
        : 'success';

  const shareDisplay = noAllocation ? 'N/A' : formatPercent(result.adversarialRewardShare, 2);
  const shareDetail = noAllocation
    ? `未分配奖励 · 剩余 ${formatNumber(result.undistributedReward, 0)}`
    : `已分配 ${formatNumber(result.totalDistributedReward, 0)} 虚拟单位`;

  const adaptive = result.adaptiveExploit;
  let adaptiveValue = '尚未评估';
  let adaptiveTone: Tone = 'neutral';
  let adaptiveDetail = '自适应搜索未启用或不可用';

  if (adaptive) {
    const evaluated = adaptive.evaluatedCandidates ?? 180;
    const qualifying = adaptive.qualifyingExploitCount ?? 0;
    if (adaptive.isExploitable) {
      adaptiveValue = '发现漏洞';
      adaptiveTone = 'danger';
      const gain = adaptive.maxLowQualityExploitGain ?? 0;
      const basis = formatGainBasis(adaptive.maxLowQualityExploitGainBasis);
      adaptiveDetail = `${qualifying} / ${evaluated} 个候选 · 最大 +${formatNumber(gain)} (${basis})`;
    } else {
      adaptiveValue = '未发现合格漏洞';
      adaptiveTone = 'success';
      adaptiveDetail = `已评估网格中 0 / ${evaluated} 个候选`;
    }
  }

  return (
    <section className="metrics" aria-label="模拟指标">
      <div className={`metric tone-${testsTone}`} data-testid="metric-tests-passed">
        <div className="metric-label">
          <span>静态检查通过</span>
          <CircleCheck size={15} aria-hidden="true" />
        </div>
        <div className="metric-value">
          {naCount === totalTests ? 'N/A' : `${passedCount} / ${totalTests}`}
        </div>
        <p className="metric-detail">{testsDetail}</p>
      </div>

      <div className={`metric tone-${honestTone}`} data-testid="metric-honest-profit">
        <div className="metric-label">
          <span>诚实矿工净利润</span>
          <Coins size={15} aria-hidden="true" />
        </div>
        <div className="metric-value">{formatNumber(result.honestProfit)}</div>
        <p className="metric-detail">{honestDetail}</p>
      </div>

      <div className={`metric tone-${shareTone}`} data-testid="metric-adversarial-share">
        <div className="metric-label">
          <span>对抗策略奖励占比</span>
          <ShieldAlert size={15} aria-hidden="true" />
        </div>
        <div className="metric-value">{shareDisplay}</div>
        <p className="metric-detail">{shareDetail}</p>
      </div>

      <div className={`metric tone-${adaptiveTone}`} data-testid="metric-adaptive-status">
        <div className="metric-label">
          <span>自适应漏洞搜索</span>
          <Crosshair size={15} aria-hidden="true" />
        </div>
        <div className="metric-value metric-value-status">{adaptiveValue}</div>
        <p className="metric-detail">{adaptiveDetail}</p>
      </div>
    </section>
  );
}
