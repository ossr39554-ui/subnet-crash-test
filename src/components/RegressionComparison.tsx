import type { JSX } from 'react';
import { ArrowLeftRight, ArrowRight, BookmarkPlus, RotateCcw } from 'lucide-react';
import type { MechanismConfig, MinerStrategy, SimulationResult, TestResult } from '../engine/types';
import {
  formatGainBasis,
  formatNumber,
  formatPercent,
  formatPercentPointsDelta,
  formatSigned,
} from '../utils/format.js';
import { configsMatch } from '../utils/weights.js';
import { Panel } from './Panel.js';

export interface BaselineSnapshot {
  label: string;
  config: MechanismConfig;
  result: SimulationResult;
  miners: MinerStrategy[];
}

interface RegressionComparisonProps {
  baseline: BaselineSnapshot;
  currentLabel: string;
  currentConfig: MechanismConfig;
  currentMiners: MinerStrategy[];
  currentResult: SimulationResult | null;
  onSaveBaseline: () => void;
  onResetBaseline: () => void;
}

function countPassed(tests: TestResult[]): number {
  return tests.filter((test: TestResult): boolean => test.status === 'PASS').length;
}

function adaptiveLabel(result: SimulationResult): string {
  if (!result.adaptiveExploit) return '尚未评估';
  const count = result.adaptiveExploit.qualifyingExploitCount ?? 0;
  return result.adaptiveExploit.isExploitable
    ? `发现漏洞 (${count})`
    : '未发现合格漏洞';
}

export function RegressionComparison({
  baseline,
  currentLabel,
  currentConfig,
  currentMiners,
  currentResult,
  onSaveBaseline,
  onResetBaseline,
}: RegressionComparisonProps): JSX.Element {
  const sameMiners = JSON.stringify(baseline.miners) === JSON.stringify(currentMiners);
  const isIdentical = currentResult !== null && sameMiners && configsMatch(baseline.config, currentConfig);

  const beforePassed = countPassed(baseline.result.tests);
  const afterPassed = currentResult ? countPassed(currentResult.tests) : 0;
  const passedDelta = afterPassed - beforePassed;

  const beforeHonest = baseline.result.honestProfit;
  const afterHonest = currentResult ? currentResult.honestProfit : 0;
  const honestDelta = afterHonest - beforeHonest;

  const beforeShare = baseline.result.adversarialRewardShare;
  const afterShare = currentResult ? currentResult.adversarialRewardShare : 0;
  const shareDelta = afterShare - beforeShare;

  const beforeMaxGain = baseline.result.adaptiveExploit?.maxLowQualityExploitGain ?? 0;
  const afterMaxGain = currentResult?.adaptiveExploit?.maxLowQualityExploitGain ?? 0;
  const beforeBasis = baseline.result.adaptiveExploit?.maxLowQualityExploitGainBasis;
  const afterBasis = currentResult?.adaptiveExploit?.maxLowQualityExploitGainBasis;
  const gainDelta = afterMaxGain - beforeMaxGain;
  const comparableBases = !beforeBasis || !afterBasis || beforeBasis === afterBasis;

  const beforeAdaptiveFlag = baseline.result.adaptiveExploit?.isExploitable;
  const afterAdaptiveFlag = currentResult?.adaptiveExploit?.isExploitable;
  const adaptiveTransitionTone =
    beforeAdaptiveFlag === true && afterAdaptiveFlag === false
      ? 'delta-good'
      : beforeAdaptiveFlag === false && afterAdaptiveFlag === true
        ? 'delta-bad'
        : 'delta-neutral';

  const adaptiveTransitionLabel =
    beforeAdaptiveFlag === true && afterAdaptiveFlag === false
      ? '当前网格未再检出合格漏洞'
      : beforeAdaptiveFlag === false && afterAdaptiveFlag === true
        ? '风险回归'
        : '无变化';

  return (
    <Panel
      id="regression"
      title="机制前后对比"
      subtitle="独立输入快照的单场景对比 · 下方可运行匹配批量回归"
      icon={ArrowLeftRight}
      label="单场景回归"
      labelTone="accent"
      headerAction={
        <div className="regression-actions">
          <button
            type="button"
            className="button button-sm"
            onClick={onSaveBaseline}
            disabled={!currentResult}
            title="将当前机制与计算结果保存为独立基线快照"
          >
            <BookmarkPlus size={12} aria-hidden="true" />
            <span>保存当前为基线</span>
          </button>
          <button
            type="button"
            className="button button-sm"
            onClick={onResetBaseline}
            title="恢复脆弱机制 A 为回归基线"
          >
            <RotateCcw size={12} aria-hidden="true" />
            <span>重置基线</span>
          </button>
        </div>
      }
      className="regression-panel"
    >
      <div className="regression-body">
        <div className="regression-pair-bar">
          <div className="pair-endpoints">
            <span className="endpoint-chip">
              <span className="endpoint-role">基线</span>
              <strong>{baseline.label}</strong>
            </span>
            <ArrowRight size={14} className="pair-arrow" aria-hidden="true" />
            <span className="endpoint-chip current">
              <span className="endpoint-role">当前</span>
              <strong>{currentLabel}</strong>
            </span>
          </div>
          {isIdentical && (
            <span className="identical-hint">
              当前与基线相同，可切换候选机制 B 或调整参数进行对比
            </span>
          )}
        </div>

        {!sameMiners && <p className="status-banner banner-warning" role="status">矿工假设不同：成本或表现已改变，以下差异同时包含输入变化，不能单独归因于机制修复。批量回归会统一使用当前矿工。</p>}

        {currentResult ? (
          <div className="regression-grid" data-testid="regression-metrics">
            <div className="regression-cell">
              <span className="reg-label">静态检查通过</span>
              <div className="reg-values">
                <span>
                  {beforePassed}/{baseline.result.tests.length}
                </span>
                <ArrowRight size={12} aria-hidden="true" />
                <strong>
                  {afterPassed}/{currentResult.tests.length}
                </strong>
              </div>
              <span
                className={`reg-delta ${
                  passedDelta > 0
                    ? 'delta-good'
                    : passedDelta < 0
                      ? 'delta-bad'
                      : 'delta-neutral'
                }`}
              >
                {passedDelta > 0 ? `+${passedDelta}` : passedDelta} 项检查
              </span>
            </div>

            <div className="regression-cell">
              <span className="reg-label">诚实矿工净利润</span>
              <div className="reg-values">
                <span>{formatNumber(beforeHonest)}</span>
                <ArrowRight size={12} aria-hidden="true" />
                <strong>{formatNumber(afterHonest)}</strong>
              </div>
              <span
                className={`reg-delta ${
                  honestDelta > 1e-6
                    ? 'delta-good'
                    : honestDelta < -1e-6
                      ? 'delta-bad'
                      : 'delta-neutral'
                }`}
              >
                {formatSigned(honestDelta)} 虚拟单位
              </span>
            </div>

            <div className="regression-cell">
              <span className="reg-label">对抗策略奖励占比</span>
              <div className="reg-values">
                <span>
                  {baseline.result.allocationStatus === 'none'
                    ? 'N/A'
                    : formatPercent(beforeShare, 2)}
                </span>
                <ArrowRight size={12} aria-hidden="true" />
                <strong>
                  {currentResult.allocationStatus === 'none'
                    ? 'N/A'
                    : formatPercent(afterShare, 2)}
                </strong>
              </div>
              <span
                className={`reg-delta ${
                  currentResult.allocationStatus === 'none' ||
                  baseline.result.allocationStatus === 'none'
                    ? 'delta-neutral'
                    : shareDelta < -1e-6
                      ? 'delta-good'
                      : shareDelta > 1e-6
                        ? 'delta-bad'
                        : 'delta-neutral'
                }`}
              >
                {currentResult.allocationStatus === 'none' ||
                baseline.result.allocationStatus === 'none'
                  ? '不适用（未分配奖励）'
                  : formatPercentPointsDelta(shareDelta, 2)}
              </span>
            </div>

            <div className="regression-cell">
              <span className="reg-label">低质量漏洞最大优势</span>
              <div className="reg-values">
                <span>{formatNumber(beforeMaxGain)}</span>
                <ArrowRight size={12} aria-hidden="true" />
                <strong>{formatNumber(afterMaxGain)}</strong>
              </div>
              <span
                className={`reg-delta ${
                  !comparableBases
                    ? 'delta-neutral'
                    : gainDelta < -1e-6
                      ? 'delta-good'
                      : gainDelta > 1e-6
                        ? 'delta-bad'
                        : 'delta-neutral'
                }`}
              >
                {comparableBases
                  ? `${formatSigned(gainDelta)} 单位${
                      afterBasis
                        ? ` (${formatGainBasis(afterBasis)})`
                        : beforeBasis
                          ? ` （原依据：${formatGainBasis(beforeBasis)})`
                          : ''
                    }`
                  : `依据： ${formatGainBasis(beforeBasis)} → ${formatGainBasis(afterBasis)}`}
              </span>
            </div>

            <div className="regression-cell">
              <span className="reg-label">自适应漏洞搜索</span>
              <div className="reg-values reg-values-wrap">
                <span>{adaptiveLabel(baseline.result)}</span>
                <ArrowRight size={12} aria-hidden="true" />
                <strong>{adaptiveLabel(currentResult)}</strong>
              </div>
              <span className={`reg-delta ${adaptiveTransitionTone}`}>
                {adaptiveTransitionLabel}
              </span>
            </div>
          </div>
        ) : (
          <p className="regression-error">
            当前配置无效，请修正参数后查看变化。
          </p>
        )}
      </div>
    </Panel>
  );
}
