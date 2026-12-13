import { localizeEngineText } from '../utils/presentation';
import { useState, type JSX } from 'react';
import { AlignLeft, BookOpen, Copy, Network, ShieldCheck, Zap, type LucideIcon } from 'lucide-react';
import type { MinerResult, MinerStrategy } from '../engine/types';
import { formatNumber, formatPercent, formatSigned } from '../utils/format';
import { Panel } from './Panel';

interface MinerNetworkProps {
  miners: MinerStrategy[];
  results: MinerResult[];
  totalDistributedReward: number;
  allocationStatus?: 'allocated' | 'none';
}

const STRATEGY_ICONS: Record<string, LucideIcon> = {
  honest: ShieldCheck,
  'speed-gamer': Zap,
  'benchmark-memorizer': BookOpen,
  'padding-gamer': AlignLeft,
  'sybil-random': Copy,
};

type NodeVisualState = 'honest' | 'adversarial' | 'ineligible';

function getVisualState(miner: MinerResult): NodeVisualState {
  if (!miner.eligible) return 'ineligible';
  return miner.type === 'honest' ? 'honest' : 'adversarial';
}

function getStateLabel(state: NodeVisualState): string {
  if (state === 'honest') return '诚实';
  if (state === 'adversarial') return '对抗';
  return '未达标';
}

export function MinerNetwork({
  miners,
  results,
  totalDistributedReward,
  allocationStatus,
}: MinerNetworkProps): JSX.Element {
  const [selectedId, setSelectedId] = useState<string>('honest');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeId = hoveredId ?? selectedId;
  const inspectedResult =
    results.find((item: MinerResult): boolean => item.minerId === activeId) ?? results[0];
  const inspectedMeta = miners.find(
    (item: MinerStrategy): boolean => item.id === inspectedResult?.minerId,
  );

  const totalNodes = results.reduce((sum: number, item: MinerResult): number => sum + item.nodeCount, 0);
  const eligibleNodes = results.reduce(
    (sum: number, item: MinerResult): number => sum + (item.eligible ? item.nodeCount : 0),
    0,
  );

  return (
    <Panel
      id="miners"
      title="矿工策略网络"
      subtitle="5 类静态策略 · 点击或悬停查看详情"
      icon={Network}
      label={`${eligibleNodes} / ${totalNodes} 合格节点`}
      labelTone={allocationStatus === 'none' ? 'warning' : 'neutral'}
      className="network-panel"
    >
      <div className="network-body">
        <div className="network-legend">
          <span className="legend-chip state-honest">
            <i />
            诚实
          </span>
          <span className="legend-chip state-adversarial">
            <i />
            对抗
          </span>
          <span className="legend-chip state-ineligible">
            <i />
            未达质量门槛
          </span>
          <span className="legend-right">
            已分配奖励： <code>{formatNumber(totalDistributedReward, 0)}</code> 虚拟单位
          </span>
        </div>

        <div className="strategy-network-grid" role="group" aria-label="静态矿工策略">
          {results.map((miner: MinerResult): JSX.Element => {
            const Icon = STRATEGY_ICONS[miner.minerId] ?? Network;
            const visualState = getVisualState(miner);
            const isSelected = activeId === miner.minerId;
            const rewardShare =
              totalDistributedReward > 0 ? miner.totalReward / totalDistributedReward : 0;
            const nodeIndices = Array.from(
              { length: miner.nodeCount },
              (_value: unknown, idx: number): number => idx,
            );

            return (
              <button
                key={miner.minerId}
                type="button"

                data-testid={`miner-node-${miner.minerId}`}
                className={`strategy-node-card state-${visualState} ${isSelected ? 'is-selected' : ''}`}
                onClick={(): void => setSelectedId(miner.minerId)}
                onMouseEnter={(): void => setHoveredId(miner.minerId)}
                onMouseLeave={(): void => setHoveredId(null)}
                onFocus={(): void => setHoveredId(miner.minerId)}
                onBlur={(): void => setHoveredId(null)}
                aria-pressed={selectedId === miner.minerId}
              >
                <div className="strategy-card-top">
                  <div className={`strategy-icon state-${visualState}`}>
                    <Icon size={15} aria-hidden="true" />
                  </div>
                  <div className="strategy-heading">
                    <div className="strategy-name-row">
                      <span className="strategy-name">{localizeEngineText(miner.name)}</span>
                      <span className={`node-status-tag state-${visualState}`}>
                        {getStateLabel(visualState)}
                      </span>
                    </div>
                    <div className="strategy-quick-metrics">
                      <span>准确率 {formatNumber(miner.effectiveAccuracy, 1)}%</span>
                      <span>评分 {formatNumber(miner.score, 1)}</span>
                      <span>奖励占比 {formatPercent(rewardShare, 1)}</span>
                    </div>
                  </div>
                  <div className="strategy-profit-col">
                    <span
                      className={`profit-figure ${
                        miner.totalProfit > 0
                          ? visualState === 'honest'
                            ? 'tone-success'
                            : 'tone-danger'
                          : miner.totalProfit < 0
                            ? 'tone-muted'
                            : ''
                      }`}
                    >
                      {formatSigned(miner.totalProfit)}
                    </span>
                    <span className="profit-caption">
                      {miner.nodeCount} 节点
                    </span>
                  </div>
                </div>

                <div
                  className="node-swarm"
                  aria-label={`${miner.nodeCount} 模拟 ${localizeEngineText(miner.name)} $节点`}
                >
                  {nodeIndices.map((idx: number): JSX.Element => (
                    <span
                      key={idx}
                      className={`swarm-dot state-${visualState}`}
                      title={`${localizeEngineText(miner.name)} #${idx + 1} · 利润 ${formatSigned(miner.profitPerNode)}`}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {inspectedResult && (
          <div className="node-inspector" data-testid="miner-inspector">
            <div className="inspector-header">
              <div>
                <span className="inspector-eyebrow">当前查看策略</span>
                <h3>{localizeEngineText(inspectedResult.name)}</h3>
              </div>
              <span className={`node-status-tag state-${getVisualState(inspectedResult)}`}>
                {getStateLabel(getVisualState(inspectedResult))}
                {!inspectedResult.eligible ? ' · 低于门槛' : ''}
              </span>
            </div>
            {inspectedMeta && <p className="inspector-desc">{localizeEngineText(inspectedMeta.description)}</p>}
            <dl className="inspector-grid">
              <div>
                <dt>有效准确率</dt>
                <dd>{formatNumber(inspectedResult.effectiveAccuracy, 1)}%</dd>
              </div>
              <div>
                <dt>有效评分</dt>
                <dd>{formatNumber(inspectedResult.score, 2)}</dd>
              </div>
              <div>
                <dt>节点数</dt>
                <dd>{inspectedResult.nodeCount}</dd>
              </div>
              <div>
                <dt>单节点奖励</dt>
                <dd>{formatNumber(inspectedResult.rewardPerNode)}</dd>
              </div>
              <div>
                <dt>单节点净利润</dt>
                <dd className={inspectedResult.profitPerNode < 0 ? 'text-neg' : 'text-pos'}>
                  {formatSigned(inspectedResult.profitPerNode)}
                </dd>
              </div>
              <div>
                <dt>运营者总净利润</dt>
                <dd className={inspectedResult.totalProfit < 0 ? 'text-neg' : 'text-pos'}>
                  {formatSigned(inspectedResult.totalProfit)}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </Panel>
  );
}
