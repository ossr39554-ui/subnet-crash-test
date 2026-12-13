import { localizeEngineText, statusLabel } from '../utils/presentation';
import { useState, type JSX } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  ScanLine,
} from 'lucide-react';
import type { ProfitComparison, TestResult, TestStatus } from '../engine/types';
import { formatNumber, formatSigned } from '../utils/format';
import { Panel } from './Panel';

interface RiskReportProps {
  tests: TestResult[];
  allocationStatus?: 'allocated' | 'none';
}

const STATUS_PRIORITY: Record<TestStatus, number> = {
  FAIL: 0,
  'N/A': 1,
  PASS: 2,
};

function renderDuelValue(comparison: ProfitComparison): JSX.Element {
  if (comparison.status === 'N/A') {
    return <span className="comparison-na">N/A — {localizeEngineText(comparison.reason)}</span>;
  }
  const adv = comparison.profitAdvantage ?? 0;
  return (
    <span className="comparison-available">
      <strong className={adv > 0 ? 'text-danger' : 'text-success'}>{formatSigned(adv)} 单位</strong>
      {comparison.attack && comparison.honest && (
        <span className="comparison-sub">
          （对抗方 {formatSigned(comparison.attack.totalProfit)} vs. 诚实方{' '}
          {formatSigned(comparison.honest.totalProfit)}
          {comparison.budget !== undefined ? ` · 预算 ${formatNumber(comparison.budget)}` : ''}
          {comparison.unspentHonestBudget !== undefined && comparison.unspentHonestBudget > 0
            ? ` · 未使用 ${formatNumber(comparison.unspentHonestBudget)}`
            : ''}
          )
        </span>
      )}
    </span>
  );
}

export function RiskReport({ tests, allocationStatus }: RiskReportProps): JSX.Element {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string): void => {
    setExpandedIds((prev: Record<string, boolean>): Record<string, boolean> => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const sortedTests = [...tests].sort((a: TestResult, b: TestResult): number => {
    const diff = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });

  const failedCount = tests.filter((t: TestResult): boolean => t.status === 'FAIL').length;
  const passedCount = tests.filter((t: TestResult): boolean => t.status === 'PASS').length;
  const naCount = tests.filter((t: TestResult): boolean => t.status === 'N/A').length;

  const badgeText =
    naCount === tests.length
      ? `${naCount} N/A`
      : failedCount > 0
        ? `${failedCount} 未通过 · ${passedCount} 通过`
        : `${passedCount} / ${tests.length} 通过`;

  const badgeTone =
    naCount === tests.length ? 'neutral' : failedCount > 0 ? 'danger' : 'success';

  return (
    <Panel
      id="risks"
      title="漏洞诊断报告"
      subtitle="4 类静态攻击检查 · 优先展示风险"
      icon={ScanLine}
      label={badgeText}
      labelTone={badgeTone}
      className="risk-panel"
    >
      <div className="risk-body">
        {allocationStatus === 'none' && (
          <div className="risk-inline-warning" role="status">
            <AlertTriangle size={14} aria-hidden="true" />
            <span>
              分配分母为零（D = 0），诚实对照未获正奖励，静态检查暂不适用。
            </span>
          </div>
        )}

        <div className="risk-list">
          {sortedTests.map((test: TestResult): JSX.Element => {
            const isExpanded = Boolean(expandedIds[test.id]);
            const statusClass =
              test.status === 'FAIL'
                ? 'status-fail'
                : test.status === 'PASS'
                  ? 'status-pass'
                  : 'status-na';

            return (
              <article
                key={test.id}
                className={`risk-item ${statusClass}`}
                data-testid={`risk-check-${test.id}`}
              >
                <div className="risk-item-header">
                  <div className="risk-item-title">
                    {test.status === 'FAIL' ? (
                      <AlertTriangle size={14} className="icon-fail" aria-hidden="true" />
                    ) : test.status === 'PASS' ? (
                      <CheckCircle2 size={14} className="icon-pass" aria-hidden="true" />
                    ) : (
                      <HelpCircle size={14} className="icon-na" aria-hidden="true" />
                    )}
                    <code className="check-id">{test.id}</code>
                    <h3>{localizeEngineText(test.name)}</h3>
                  </div>

                  <div className="risk-badges">
                    <span className={`severity-tag sev-${test.severity}`}>
                      {test.severity === 'high' ? '高风险' : test.severity === 'medium' ? '中风险' : '低风险'}
                    </span>
                    <span className={`status-pill ${statusClass}`}>{statusLabel(test.status)}</span>
                  </div>
                </div>

                <div className="risk-gain-row">
                  <span>单节点利润优势</span>
                  <code
                    className={
                      test.status === 'N/A'
                        ? 'tone-muted'
                        : test.exploitGain > 0
                          ? 'text-danger'
                          : 'text-success'
                    }
                  >
                    {test.status === 'N/A'
                      ? 'N/A'
                      : `${formatSigned(test.exploitGain)} 虚拟单位 / 节点`}
                  </code>
                </div>

                <div className="risk-recommendation">
                  <span className="rec-label">缓解建议：</span>
                  <span>{localizeEngineText(test.recommendation)}</span>
                </div>

                <button
                  type="button"
                  className="comparisons-toggle"
                  onClick={(): void => toggleExpand(test.id)}
                  aria-expanded={isExpanded}
                >
                  {isExpanded ? (
                    <ChevronDown size={13} aria-hidden="true" />
                  ) : (
                    <ChevronRight size={13} aria-hidden="true" />
                  )}
                  <span>
                    {test.comparisons
                      ? '公平资源对比与诊断依据'
                      : '不可比较的原因'}
                  </span>
                  {test.comparisons && test.comparisons.qualifyingMetrics.length > 0 && (
                    <span className="qualifying-chip">
                      {test.comparisons.qualifyingMetrics.map(localizeEngineText).join('、')}
                    </span>
                  )}
                </button>

                {isExpanded && (
                  <div className="comparisons-drawer">
                <p className="risk-explanation">{localizeEngineText(test.explanation)}</p>


                    {test.comparisons ? (
                      <dl className="comparison-rows">
                        <div>
                          <dt>按节点比较（静态群体）</dt>
                          <dd>
                            {test.comparisons.perNodeComparable ? (
                              <strong
                                className={
                                  test.comparisons.perNodeProfitAdvantage > 0
                                    ? 'text-danger'
                                    : 'text-success'
                                }
                              >
                                {formatSigned(test.comparisons.perNodeProfitAdvantage)} 单位 / 节点
                              </strong>
                            ) : (
                              <span className="comparison-na">
                                N/A — 当前群体中的诚实对照不可比较
                              </span>
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt>同节点数比较（独立对决）</dt>
                          <dd>{renderDuelValue(test.comparisons.sameNode)}</dd>
                        </div>
                        <div>
                          <dt>同预算比较（独立对决）</dt>
                          <dd>{renderDuelValue(test.comparisons.sameBudget)}</dd>
                        </div>
                        <div>
                          <dt>扩张收益（n 节点与 1 节点）</dt>
                          <dd>
                            <span className="comparison-available">
                              <code>{formatSigned(test.comparisons.scaleGain)} 单位</code>
                              <span className="comparison-sub">
                                （仅有规模扩张收益，不能证明存在漏洞）
                              </span>
                            </span>
                          </dd>
                        </div>
                      </dl>
                    ) : (
                      <p className="comparison-na">
                        对比不可用： {localizeEngineText(test.explanation)}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <div className="risk-footnote">
          通过仅表示当前场景未发现满足判定条件的低质量经济优势，不代表普遍安全认证。
        </div>
      </div>
    </Panel>
  );
}
