import { localizeEngineText } from '../utils/presentation';
import { type JSX } from 'react';
import { ChartColumn } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MinerResult } from '../engine/types';
import { formatNumber, formatPercent, formatSigned } from '../utils/format';
import { Panel } from './Panel';

interface RewardChartProps {
  miners: MinerResult[];
  adversarialRewardShare: number;
  totalDistributedReward: number;
  undistributedReward: number;
  allocationStatus?: 'allocated' | 'none';
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

type ViewMode = 'operator' | 'node';

interface ChartDatum {
  minerId: string;
  shortName: string;
  fullName: string;
  type: 'honest' | 'adversarial';
  eligible: boolean;
  nodeCount: number;
  revenue: number;
  cost: number;
  netProfit: number;
  rewardShare: number;
}

interface CustomTooltipPayloadItem {
  payload?: ChartDatum;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  viewMode: ViewMode;
}

const SHORT_LABELS: Record<string, string> = {
  honest: '诚实矿工',
  'speed-gamer': '速度博弈',
  'benchmark-memorizer': '答案记忆',
  'padding-gamer': '内容填充',
  'sybil-random': 'Sybil',
};

function ChartTooltip({ active, payload, viewMode }: CustomTooltipProps): JSX.Element | null {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">
        <span>{localizeEngineText(item.fullName)}</span>
        <span className={`tooltip-badge ${item.eligible ? item.type : 'ineligible'}`}>
          {!item.eligible ? '未达标' : item.type === 'honest' ? '诚实' : '对抗'}
        </span>
      </div>
      <div className="chart-tooltip-sub">
        {viewMode === 'operator'
          ? `按运营者 (${item.nodeCount} 节点)`
          : '按单个节点'}
      </div>
      <dl className="chart-tooltip-rows">
        <div>
          <dt>奖励收入</dt>
          <dd>{formatNumber(item.revenue)} 单位</dd>
        </div>
        <div>
          <dt>运营成本</dt>
          <dd>{formatNumber(item.cost)} 单位</dd>
        </div>
        <div className="tooltip-divider">
          <dt>净利润</dt>
          <dd className={item.netProfit < 0 ? 'text-neg' : 'text-pos'}>
            {formatSigned(item.netProfit)} 单位
          </dd>
        </div>
        <div>
          <dt>运营者奖励占比</dt>
          <dd>{formatPercent(item.rewardShare, 2)}</dd>
        </div>
      </dl>
    </div>
  );
}

function profitBarColor(entry: ChartDatum): string {
  if (entry.type === 'honest') return entry.netProfit >= 0 ? '#34d399' : '#f59e0b';
  if (!entry.eligible || entry.netProfit <= 0) return '#64748b';
  return '#f87171';
}

export function RewardChart({
  miners,
  adversarialRewardShare,
  totalDistributedReward,
  undistributedReward,
  allocationStatus,
  viewMode,
  onViewModeChange,
}: RewardChartProps): JSX.Element {
  const noAllocation = allocationStatus === 'none' || totalDistributedReward <= 0;

  const data: ChartDatum[] = miners.map((miner: MinerResult): ChartDatum => {
    const costPerNode = miner.nodeCount > 0 ? miner.totalCost / miner.nodeCount : 0;
    const rewardShare =
      totalDistributedReward > 0 ? miner.totalReward / totalDistributedReward : 0;
    return {
      minerId: miner.minerId,
      shortName:
        miner.minerId === 'sybil-random'
          ? `Sybil (${miner.nodeCount})`
          : (SHORT_LABELS[miner.minerId] ?? miner.name),
      fullName: miner.name,
      type: miner.type,
      eligible: miner.eligible,
      nodeCount: miner.nodeCount,
      revenue: viewMode === 'operator' ? miner.totalReward : miner.rewardPerNode,
      cost: viewMode === 'operator' ? miner.totalCost : costPerNode,
      netProfit: viewMode === 'operator' ? miner.totalProfit : miner.profitPerNode,
      rewardShare,
    };
  });

  const honestShare = noAllocation ? 0 : Math.max(0, 1 - adversarialRewardShare);
  const adversarialPct = noAllocation ? 0 : adversarialRewardShare * 100;
  const honestPct = noAllocation ? 0 : honestShare * 100;

  return (
    <Panel
      id="rewards"
      title="奖励与利润分布"
      subtitle="奖励收入、运营成本与净利润 · 虚拟单位"
      icon={ChartColumn}
      headerAction={
        <div className="segmented-toggle" role="group" aria-label="图表汇总口径">
          <button
            type="button"
            className={viewMode === 'operator' ? 'is-active' : ''}
            onClick={(): void => onViewModeChange('operator')}
            aria-pressed={viewMode === 'operator'}
          >
            按运营者
          </button>
          <button
            type="button"
            className={viewMode === 'node' ? 'is-active' : ''}
            onClick={(): void => onViewModeChange('node')}
            aria-pressed={viewMode === 'node'}
          >
            按节点
          </button>
        </div>
      }
      className="reward-panel"
    >
      <div className="reward-body">
        <div className="share-summary">
          <div className="share-header">
            <span className="share-title">奖励池分配</span>
            <div className="share-readouts">
              {noAllocation ? (
                <span className="share-none">
                  尚未分配奖励 · {formatNumber(undistributedReward, 0)} 虚拟单位未分配
                </span>
              ) : (
                <>
                  <span className="share-honest">
                    诚实策略 {formatPercent(honestShare, 2)}
                  </span>
                  <span className="share-adv">
                    对抗策略 {formatPercent(adversarialRewardShare, 2)}
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="share-bar-track" aria-hidden="true">
            {noAllocation ? (
              <div className="share-bar-empty" />
            ) : (
              <>
                <div className="share-bar-honest" style={{ width: `${honestPct}%` }} />
                <div className="share-bar-adv" style={{ width: `${adversarialPct}%` }} />
              </>
            )}
          </div>
        </div>

        <div className="charts-stack">
          <div className="chart-block">
            <div className="chart-block-header">
              <h3>净利润 ({viewMode === 'operator' ? '按运营者' : '按节点'})</h3>
              <span className="chart-legend-inline">
                <span>
                  <i style={{ background: '#34d399' }} />
                  诚实策略
                </span>
                <span>
                  <i style={{ background: '#f87171' }} />
                  对抗策略（盈利）
                </span>
                <span>
                  <i style={{ background: '#64748b' }} />
                  亏损 / 未达标
                </span>
              </span>
            </div>
            <div className="chart-canvas" data-testid="net-profit-chart">
              <ResponsiveContainer width="100%" height={186} minWidth={0}>
                <BarChart
                  data={data}
                  layout="vertical"
                  margin={{ top: 4, right: 20, bottom: 4, left: 6 }}
                >
                  <CartesianGrid stroke="#23252d" strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: '#8e92a0', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                    axisLine={{ stroke: '#2c2f39' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    width={78}
                    tick={{ fill: '#c8cbd4', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <ReferenceLine x={0} stroke="#5a5f70" strokeWidth={1.25} />
                  <Tooltip
                    cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }}
                    content={(props: {
                      active?: boolean;
                      payload?: readonly CustomTooltipPayloadItem[];
                    }): JSX.Element | null => (
                      <ChartTooltip
                        active={props.active}
                        payload={props.payload ? [...props.payload] : undefined}
                        viewMode={viewMode}
                      />
                    )}
                  />
                  <Bar dataKey="netProfit" radius={[3, 3, 3, 3]} barSize={16} isAnimationActive={false}>
                    {data.map((entry: ChartDatum): JSX.Element => (
                      <Cell key={entry.minerId} fill={profitBarColor(entry)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="chart-block">
            <div className="chart-block-header">
              <h3>
                收入与运营成本 ({viewMode === 'operator' ? '按运营者' : '按节点'})
              </h3>
              <span className="chart-legend-inline">
                <span>
                  <i style={{ background: '#60a5fa' }} />
                  奖励收入
                </span>
                <span>
                  <i style={{ background: '#f59e0b' }} />
                  运营成本
                </span>
              </span>
            </div>
            <div className="chart-canvas" data-testid="revenue-cost-chart">
              <ResponsiveContainer width="100%" height={186} minWidth={0}>
                <BarChart
                  data={data}
                  layout="vertical"
                  margin={{ top: 4, right: 20, bottom: 4, left: 6 }}
                >
                  <CartesianGrid stroke="#23252d" strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: '#8e92a0', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                    axisLine={{ stroke: '#2c2f39' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    width={78}
                    tick={{ fill: '#c8cbd4', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }}
                    content={(props: {
                      active?: boolean;
                      payload?: readonly CustomTooltipPayloadItem[];
                    }): JSX.Element | null => (
                      <ChartTooltip
                        active={props.active}
                        payload={props.payload ? [...props.payload] : undefined}
                        viewMode={viewMode}
                      />
                    )}
                  />
                  <Bar
                    dataKey="revenue"
                    name="奖励收入"
                    fill="#60a5fa"
                    radius={[0, 3, 3, 3]}
                    barSize={9}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="cost"
                    name="运营成本"
                    fill="#f59e0b"
                    radius={[0, 3, 3, 3]}
                    barSize={9}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}
