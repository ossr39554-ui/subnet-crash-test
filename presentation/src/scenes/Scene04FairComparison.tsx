import type { JSX } from 'react';
import {
  beatEnvelope,
  easeInOutCubic,
  easeOutCubic,
  easeOutQuart,
  lerp,
  progress,
} from '../animations';
import { EXPERIMENT_RESULTS } from '../data/experiment-results';
import { COLORS, FONTS } from '../design-tokens';
import { SceneHeader } from '../components/Primitives';

interface SceneProps {
  localTime: number;
}

/**
 * Scene 04 — Is It Really an Exploit? (00:48 – 01:05, localTime 0..17)
 * 0–5s: 1 honest node vs 10-node operator -> "收益更高，就一定是漏洞吗？"
 * 5–13s: Three fair resource comparison experiments: Per-node, Same-node duel, Same-budget duel.
 * 13–17s: Net Profit = Reward - Cost & concluding principle.
 */
export function Scene04FairComparison({ localTime }: SceneProps): JSX.Element {
  const sceneIn = easeOutCubic(progress(localTime, 0, 0.6));
  const sceneOut = 1 - easeInOutCubic(progress(localTime, 16.3, 17.0));

  const part1Opacity = beatEnvelope(localTime, 0.0, 0.7, 4.6, 5.3);
  const part2Opacity = beatEnvelope(localTime, 5.1, 5.8, 12.4, 13.1);
  const part3Opacity = beatEnvelope(localTime, 12.9, 13.7, 16.3, 17.0);

  // Real ST-004 Sybil comparison values from live engine (Mechanism A)
  const st004 = EXPERIMENT_RESULTS.staticPopulation.A.tests[3];
  const honestA = EXPERIMENT_RESULTS.staticPopulation.A.miners[0];
  const sybilA = EXPERIMENT_RESULTS.staticPopulation.A.miners[4];

  // Progress for each of the 3 comparison cards
  const c1 = easeOutCubic(progress(localTime, 5.5, 6.4));
  const c2 = easeOutCubic(progress(localTime, 7.6, 8.5));
  const c3 = easeOutCubic(progress(localTime, 9.7, 10.6));

  const eqT = easeOutQuart(progress(localTime, 13.1, 14.2));

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: sceneOut }}>
      <SceneHeader
        code="04"
        label="IS IT REALLY AN EXPLOIT?"
        rightLabel="FAIR RESOURCE COMPARISON · SCALE VS. EXPLOIT"
        opacity={sceneIn}
      />

      {/* PART 1 (0–5s): 1 Honest Node vs 10-Node Operator */}
      {part1Opacity > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '130px 120px 104px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: part1Opacity,
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 120px 1fr',
              alignItems: 'center',
              marginTop: 48,
            }}
          >
            {/* Left: Single Honest Node */}
            <div
              style={{
                padding: '44px 48px',
                borderRadius: 20,
                background: COLORS.surface,
                border: `1px solid ${COLORS.borderStrong}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 28,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 32, fontWeight: 600, color: COLORS.textPrimary }}>
                  诚实矿工
                </span>
                <span className="mono" style={{ fontSize: 24, color: COLORS.textMuted }}>
                  1 节点 · 成本 40
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, height: 84 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 10,
                    border: `2px solid ${COLORS.textPrimary}`,
                    background: COLORS.surfaceElevated,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <div style={{ width: 16, height: 16, borderRadius: 3, background: COLORS.textPrimary }} />
                </div>
                <span style={{ fontSize: 24, color: COLORS.textSecondary }}>单一算子节点</span>
              </div>
              <div>
                <div style={{ fontSize: 20, color: COLORS.textMuted, fontFamily: FONTS.mono }}>
                  算子总净收益（机制 A 实测）
                </div>
                <div
                  className="mono"
                  style={{ fontSize: 64, fontWeight: 600, color: COLORS.textPrimary, marginTop: 8 }}
                >
                  {honestA.totalProfit.toFixed(2)}
                </div>
              </div>
            </div>

            <div
              className="mono"
              style={{ textAlign: 'center', fontSize: 34, color: COLORS.textMuted, fontWeight: 600 }}
            >
              VS
            </div>

            {/* Right: 10-Node Operator */}
            <div
              style={{
                padding: '44px 48px',
                borderRadius: 20,
                background: COLORS.surface,
                border: `1px solid ${COLORS.accentBorder}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 28,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 32, fontWeight: 600, color: COLORS.textPrimary }}>
                  多节点算子（女巫多开）
                </span>
                <span className="mono" style={{ fontSize: 24, color: COLORS.accent }}>
                  10 节点 · 总成本 10
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, height: 84, flexWrap: 'wrap' }}>
                {Array.from({ length: 10 }).map((_: unknown, idx: number): JSX.Element => {
                  const pop = easeOutCubic(progress(localTime, 0.6 + idx * 0.12, 1.0 + idx * 0.12));
                  return (
                    <div
                      key={idx}
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: '50%',
                        border: `2px solid ${COLORS.accent}`,
                        background: COLORS.accentSoft,
                        opacity: pop,
                        transform: `scale(${lerp(0.6, 1, pop)})`,
                      }}
                    />
                  );
                })}
              </div>
              <div>
                <div style={{ fontSize: 20, color: COLORS.textMuted, fontFamily: FONTS.mono }}>
                  算子总净收益（机制 A 实测）
                </div>
                <div
                  className="mono"
                  style={{ fontSize: 64, fontWeight: 600, color: COLORS.accent, marginTop: 8 }}
                >
                  {sybilA.totalProfit.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* Core Question */}
          <div style={{ textAlign: 'center' }}>
            <h2
              style={{
                fontSize: 74,
                fontWeight: 600,
                color: COLORS.textPrimary,
                letterSpacing: '-0.01em',
              }}
            >
              收益更高，就一定是漏洞吗？
            </h2>
            <p style={{ fontSize: 28, color: COLORS.textSecondary, marginTop: 14 }}>
              多节点算子的总收益，不能直接等同于经济激励漏洞。
            </p>
          </div>
        </div>
      ) : null}

      {/* PART 2 (5–13s): Three Fair Resource Controls */}
      {part2Opacity > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '126px 120px 88px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: part2Opacity,
          }}
        >
          <div>
            <h2 style={{ fontSize: 56, fontWeight: 600, color: COLORS.textPrimary }}>
              三重公平资源对照，区分「规模优势」与「激励漏洞」
            </h2>
            <p style={{ fontSize: 26, color: COLORS.textSecondary, marginTop: 10 }}>
              所有对决共享相同奖励池与配置，仅在可比资源条件下判定是否存在套利优势。
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 28,
              alignItems: 'stretch',
            }}
          >
            {/* Control 1: Per-node */}
            <div
              style={{
                padding: '36px 34px',
                borderRadius: 18,
                background: COLORS.surface,
                border: `1px solid ${COLORS.borderStrong}`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                height: 510,
                opacity: c1,
                transform: `translateY(${lerp(28, 0, c1)}px)`,
              }}
            >
              <div>
                <div className="mono" style={{ fontSize: 20, color: COLORS.accent, letterSpacing: '0.08em' }}>
                  01 / PER-NODE CONTROL
                </div>
                <div style={{ fontSize: 36, fontWeight: 600, color: COLORS.textPrimary, marginTop: 10 }}>
                  单节点对照
                </div>
                <p style={{ fontSize: 24, color: COLORS.textSecondary, marginTop: 12, lineHeight: 1.5 }}>
                  消除节点数量差异，直接对比单个诚实节点与单个对抗节点的净利润。
                </p>
              </div>

              {/* Geometric 1 vs 1 diagram */}
              <div
                style={{
                  padding: '22px 24px',
                  borderRadius: 12,
                  background: COLORS.bg,
                  border: `1px solid ${COLORS.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-around',
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <div style={{ width: 28, height: 28, margin: '0 auto 8px', borderRadius: 6, background: COLORS.textPrimary }} />
                  <span className="mono" style={{ fontSize: 18, color: COLORS.textSecondary }}>1 诚实</span>
                </div>
                <span className="mono" style={{ fontSize: 22, color: COLORS.textMuted }}>vs</span>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ width: 28, height: 28, margin: '0 auto 8px', borderRadius: '50%', background: COLORS.risk }} />
                  <span className="mono" style={{ fontSize: 18, color: COLORS.risk }}>1 对抗</span>
                </div>
              </div>

              <div>
                <div className="mono" style={{ fontSize: 19, color: COLORS.textMuted }}>
                  机制 A · ST-004 实测单节点优势
                </div>
                <div className="mono" style={{ fontSize: 44, fontWeight: 700, color: COLORS.risk, marginTop: 6 }}>
                  {`+${st004.perNodeAdvantage.toFixed(2)}`}
                </div>
              </div>
            </div>

            {/* Control 2: Same-node duel */}
            <div
              style={{
                padding: '36px 34px',
                borderRadius: 18,
                background: COLORS.surface,
                border: `1px solid ${COLORS.borderStrong}`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                height: 510,
                opacity: c2,
                transform: `translateY(${lerp(28, 0, c2)}px)`,
              }}
            >
              <div>
                <div className="mono" style={{ fontSize: 20, color: COLORS.accent, letterSpacing: '0.08em' }}>
                  02 / SAME-NODE DUEL
                </div>
                <div style={{ fontSize: 36, fontWeight: 600, color: COLORS.textPrimary, marginTop: 10 }}>
                  同节点数量对决
                </div>
                <p style={{ fontSize: 24, color: COLORS.textSecondary, marginTop: 12, lineHeight: 1.5 }}>
                  双方均部署相同的 n 个节点，在独立共享奖励池中同步竞争。
                </p>
              </div>

              {/* Geometric n vs n diagram */}
              <div
                style={{
                  padding: '22px 24px',
                  borderRadius: 12,
                  background: COLORS.bg,
                  border: `1px solid ${COLORS.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-around',
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <div style={{ display: 'flex', gap: 5, justifyContent: 'center', marginBottom: 8 }}>
                    {Array.from({ length: 5 }).map((_: unknown, i: number): JSX.Element => (
                      <div key={i} style={{ width: 12, height: 12, borderRadius: 3, background: COLORS.textPrimary }} />
                    ))}
                  </div>
                  <span className="mono" style={{ fontSize: 18, color: COLORS.textSecondary }}>n = 10</span>
                </div>
                <span className="mono" style={{ fontSize: 22, color: COLORS.textMuted }}>vs</span>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ display: 'flex', gap: 5, justifyContent: 'center', marginBottom: 8 }}>
                    {Array.from({ length: 5 }).map((_: unknown, i: number): JSX.Element => (
                      <div key={i} style={{ width: 12, height: 12, borderRadius: '50%', background: COLORS.risk }} />
                    ))}
                  </div>
                  <span className="mono" style={{ fontSize: 18, color: COLORS.risk }}>n = 10</span>
                </div>
              </div>

              <div>
                <div className="mono" style={{ fontSize: 19, color: COLORS.textMuted }}>
                  机制 A · ST-004 独立对决优势
                </div>
                <div className="mono" style={{ fontSize: 44, fontWeight: 700, color: COLORS.risk, marginTop: 6 }}>
                  {`+${(st004.sameNodeAdvantage ?? 0).toFixed(2)}`}
                </div>
              </div>
            </div>

            {/* Control 3: Same-budget duel */}
            <div
              style={{
                padding: '36px 34px',
                borderRadius: 18,
                background: COLORS.surface,
                border: `1px solid ${COLORS.borderStrong}`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                height: 510,
                opacity: c3,
                transform: `translateY(${lerp(28, 0, c3)}px)`,
              }}
            >
              <div>
                <div className="mono" style={{ fontSize: 20, color: COLORS.accent, letterSpacing: '0.08em' }}>
                  03 / SAME-BUDGET DUEL
                </div>
                <div style={{ fontSize: 36, fontWeight: 600, color: COLORS.textPrimary, marginTop: 10 }}>
                  同预算对决
                </div>
                <p style={{ fontSize: 24, color: COLORS.textSecondary, marginTop: 12, lineHeight: 1.5 }}>
                  固定双方总投入成本，按向下取整计算诚实方可负担节点数；预算不足严格标为 N/A。
                </p>
              </div>

              {/* Cost budget bar diagram */}
              <div
                style={{
                  padding: '20px 22px',
                  borderRadius: 12,
                  background: COLORS.bg,
                  border: `1px solid ${COLORS.border}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontFamily: FONTS.mono }}>
                  <span style={{ color: COLORS.textSecondary }}>预算上限 B_cost</span>
                  <span style={{ color: COLORS.accent }}>floor(Budget / Cost)</span>
                </div>
                <div style={{ height: 10, borderRadius: 5, background: COLORS.surfaceElevated, overflow: 'hidden' }}>
                  <div style={{ width: '72%', height: '100%', background: COLORS.accent }} />
                </div>
              </div>

              <div>
                <div className="mono" style={{ fontSize: 19, color: COLORS.textMuted }}>
                  机制 A · ST-004（预算 10 &lt; 诚实成本 40）
                </div>
                <div className="mono" style={{ fontSize: 36, fontWeight: 600, color: COLORS.textSecondary, marginTop: 10 }}>
                  N/A · 不强行越界对照
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 22,
              color: COLORS.textMuted,
              fontFamily: FONTS.mono,
            }}
          >
            <span>仅凭「规模扩张总收益」无法判定漏洞 — 必须存在可比条件下的净收益优势</span>
            <span>单位：虚拟经济单位</span>
          </div>
        </div>
      ) : null}

      {/* PART 3 (13–17s): Net Profit = Reward - Cost */}
      {part3Opacity > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '120px 140px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 44,
            opacity: part3Opacity,
          }}
        >
          <div
            className="mono"
            style={{
              fontSize: 24,
              color: COLORS.accent,
              letterSpacing: '0.14em',
            }}
          >
            ECONOMIC FUNDAMENTAL
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 32,
              padding: '38px 68px',
              borderRadius: 24,
              background: COLORS.surface,
              border: `1px solid ${COLORS.borderStrong}`,
              transform: `scale(${lerp(0.94, 1, eqT)})`,
            }}
          >
            <span style={{ fontSize: 82, fontWeight: 700, color: COLORS.textPrimary }}>净收益</span>
            <span className="mono" style={{ fontSize: 72, color: COLORS.accent }}>=</span>
            <span style={{ fontSize: 82, fontWeight: 600, color: COLORS.textPrimary }}>奖励</span>
            <span className="mono" style={{ fontSize: 72, color: COLORS.textMuted }}>−</span>
            <span style={{ fontSize: 82, fontWeight: 600, color: COLORS.textSecondary }}>成本</span>
          </div>

          <p
            style={{
              fontSize: 38,
              fontWeight: 500,
              color: COLORS.textSecondary,
              textAlign: 'center',
              maxWidth: 1560,
              lineHeight: 1.45,
            }}
          >
            真正重要的，不只是获得多少奖励，而是在可比条件下是否存在经济优势。
          </p>
        </div>
      ) : null}
    </div>
  );
}
