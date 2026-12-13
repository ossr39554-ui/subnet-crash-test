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

const STRESS_DIMENSIONS = [
  { name: '女巫节点数量', values: '1 · 5 · 10 · 20', count: 4, pos: 0.72 },
  { name: '奖励池规模', values: '500 · 1000 · 2000', count: 3, pos: 0.50 },
  { name: '投机成本倍率', values: '0.5× · 1.0× · 2.0×', count: 3, pos: 0.30 },
  { name: '诚实成本倍率', values: '0.8× · 1.0× · 1.5×', count: 3, pos: 0.85 },
  { name: '任务表现扰动', values: '−10% · 0% · +10%', count: 3, pos: 0.25 },
] as const;

/**
 * Scene 06 — Push the Mechanism to Its Limits (01:35 – 02:00, localTime 0..25)
 * 0–7s: 5 experimental variable rails expanding into 4×3×3×3×3 = 324 combinations.
 * 7–15s: 18×18 visual matrix of 324 Standard Scan scenarios -> 324 / 324 FAIL (Mechanism A).
 * 15–25s: Critical Boundary SVG curve (pool=500, n=1..20) with zero-line & n=11 first honest loss.
 */
export function Scene06BatchStressAndBoundary({ localTime }: SceneProps): JSX.Element {
  const sceneIn = easeOutCubic(progress(localTime, 0, 0.6));
  const sceneOut = 1 - easeInOutCubic(progress(localTime, 24.3, 25.0));

  const part1Op = beatEnvelope(localTime, 0.0, 0.7, 6.4, 7.1);
  const part2Op = beatEnvelope(localTime, 6.9, 7.6, 14.4, 15.1);
  const part3Op = beatEnvelope(localTime, 14.9, 15.6, 24.3, 25.0);

  // Part 2: 324 Standard Scan wave across 18×18 grid (localTime 7.8..12.0)
  const statusesA = EXPERIMENT_RESULTS.batchStress.A.statuses;
  const waveT = easeInOutCubic(progress(localTime, 7.8, 11.8));
  const scanned324 = Math.round(waveT * 324);

  // Part 3: Critical Boundary curve (pool = 500, n = 1..20)
  const curve = EXPERIMENT_RESULTS.criticalBoundary.pool500Curve;
  const drawT = easeOutQuart(progress(localTime, 15.8, 19.6));
  const markerOp = easeOutCubic(progress(localTime, 19.4, 20.4));
  const bridgeOp = easeOutCubic(progress(localTime, 22.0, 23.0));

  // SVG chart bounds inside 1680×540 plot container
  const plotLeft = 110;
  const plotRight = 1580;
  const plotTop = 52;
  const plotBottom = 468;
  const yMin = -25;
  const yMax = 72;

  const xForN = (n: number): number => plotLeft + ((n - 1) / 19) * (plotRight - plotLeft);
  const yForProfit = (p: number): number =>
    plotBottom - ((p - yMin) / (yMax - yMin)) * (plotBottom - plotTop);

  const zeroY = yForProfit(0);
  const pointsSvg = curve.map((pt: (typeof curve)[number]): string => `${xForN(pt.n).toFixed(1)},${yForProfit(pt.honestProfit).toFixed(1)}`);
  const fullPathD = `M ${pointsSvg.join(' L ')}`;

  const n11 = curve[10]; // n = 11
  const n10 = curve[9]; // n = 10
  const n11X = xForN(n11.n);
  const n11Y = yForProfit(n11.honestProfit);

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: sceneOut }}>
      <SceneHeader
        code="06"
        label="PUSH THE MECHANISM TO ITS LIMITS"
        rightLabel={localTime < 15 ? 'STANDARD SCAN · 324 STATIC SCENARIOS' : 'CRITICAL BOUNDARY · EXHAUSTIVE SCAN'}
        opacity={sceneIn}
      />

      {/* PART 1 (0–7s): Five Variable Rails -> 324 Scenarios */}
      {part1Op > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '132px 120px 92px',
            display: 'grid',
            gridTemplateColumns: '1fr 540px',
            gap: 80,
            alignItems: 'center',
            opacity: part1Op,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
            <h2 style={{ fontSize: 54, fontWeight: 600, color: COLORS.textPrimary, marginBottom: 8 }}>
              从单一场景，扩展至五维经济压力组合
            </h2>

            {STRESS_DIMENSIONS.map((dim: (typeof STRESS_DIMENSIONS)[number], idx: number): JSX.Element => {
              const enter = easeOutCubic(progress(localTime, 0.5 + idx * 0.65, 1.3 + idx * 0.65));
              const railSlide = easeInOutCubic(progress(localTime, 0.8 + idx * 0.65, 2.2 + idx * 0.65));
              return (
                <div
                  key={dim.name}
                  style={{
                    padding: '22px 28px',
                    borderRadius: 14,
                    background: COLORS.surface,
                    border: `1px solid ${COLORS.border}`,
                    opacity: enter,
                    transform: `translateX(${lerp(-24, 0, enter)}px)`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <span style={{ fontSize: 28, fontWeight: 600, color: COLORS.textPrimary }}>{dim.name}</span>
                    <span className="mono" style={{ fontSize: 22, color: COLORS.accent }}>
                      {`${dim.values}  (×${dim.count})`}
                    </span>
                  </div>
                  <div style={{ position: 'relative', height: 6, borderRadius: 3, background: COLORS.bg }}>
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${lerp(18, dim.pos * 100, railSlide)}%`,
                        background: COLORS.accent,
                        borderRadius: 3,
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        left: `${lerp(18, dim.pos * 100, railSlide)}%`,
                        top: -5,
                        width: 16,
                        height: 16,
                        marginLeft: -8,
                        borderRadius: '50%',
                        background: COLORS.textPrimary,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Combinatorial Expansion Readout */}
          <div
            style={{
              padding: '54px 48px',
              borderRadius: 22,
              background: COLORS.surface,
              border: `1px solid ${COLORS.borderStrong}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 24,
            }}
          >
            <div className="mono" style={{ fontSize: 22, color: COLORS.textMuted, letterSpacing: '0.08em' }}>
              CARTESIAN PRODUCT
            </div>
            <div className="mono" style={{ fontSize: 32, color: COLORS.accent, fontWeight: 600 }}>
              4 × 3 × 3 × 3 × 3
            </div>
            <div
              className="mono"
              style={{
                fontSize: 168,
                fontWeight: 700,
                lineHeight: 0.95,
                color: COLORS.textPrimary,
              }}
            >
              {Math.round(lerp(1, 324, easeOutQuart(progress(localTime, 3.4, 5.4))))}
            </div>
            <div style={{ fontSize: 32, fontWeight: 500, color: COLORS.textSecondary }}>
              组独立压力测试场景
            </div>
            <div style={{ fontSize: 21, color: COLORS.textMuted, lineHeight: 1.5 }}>
              保持相同初始矿工画像与固定种子，
              <br />
              覆盖成本变化、奖励池规模与表现扰动。
            </div>
          </div>
        </div>
      ) : null}

      {/* PART 2 (7–15s): 18×18 Matrix Standard Scan -> 324 / 324 FAIL */}
      {part2Op > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '116px 120px 84px',
            display: 'grid',
            gridTemplateColumns: '1fr 700px',
            gap: 80,
            alignItems: 'center',
            opacity: part2Op,
          }}
        >
          {/* Left: Monumental Failure Readout */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div
              style={{
                display: 'inline-flex',
                alignSelf: 'flex-start',
                padding: '8px 18px',
                borderRadius: 999,
                background: COLORS.riskSoft,
                border: `1px solid ${COLORS.riskBorder}`,
                fontFamily: FONTS.mono,
                fontSize: 21,
                color: COLORS.risk,
                fontWeight: 600,
              }}
            >
              STANDARD SCAN · MECHANISM A
            </div>

            <div
              className="mono"
              style={{
                fontSize: 128,
                fontWeight: 700,
                lineHeight: 0.98,
                letterSpacing: '-0.04em',
                color: COLORS.risk,
                whiteSpace: 'nowrap',
              }}
            >
              {`${scanned324} / 324`}
            </div>

            <div style={{ fontSize: 40, fontWeight: 600, color: COLORS.textPrimary }}>
              标准压力测试失败
            </div>

            <p style={{ fontSize: 25, color: COLORS.textSecondary, lineHeight: 1.55 }}>
              在全部 324 组预定义静态压力场景中，脆弱机制 A 均存在至少一项合格低质量套利风险；其中{' '}
              <span className="mono" style={{ color: COLORS.textPrimary, fontWeight: 600 }}>
                {EXPERIMENT_RESULTS.batchStress.A.honestLossCount}
              </span>{' '}
              组同时触发诚实矿工亏损警告。
            </p>

            <div
              style={{
                padding: '16px 20px',
                borderRadius: 12,
                background: COLORS.surface,
                border: `1px solid ${COLORS.border}`,
                fontSize: 20,
                color: COLORS.textMuted,
                fontFamily: FONTS.mono,
                lineHeight: 1.5,
              }}
            >
              仅针对预定义攻击策略与指定扫描范围（不含自适应搜索）
              <br />
              右侧 18 × 18 仅作 324 个实验单元的视觉排列
            </div>
          </div>

          {/* Right: 18 × 18 Crisp Matrix (Exact 324 Real Statuses) */}
          <div
            style={{
              width: 700,
              padding: 26,
              borderRadius: 20,
              background: COLORS.surface,
              border: `1px solid ${COLORS.borderStrong}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: 18, color: COLORS.textMuted }}>
              <span>18 × 18 EXPERIMENT MATRIX (VISUAL LAYOUT)</span>
              <span style={{ color: COLORS.risk }}>PASS RATE: 0%</span>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(18, 1fr)',
                gap: 6,
              }}
            >
              {statusesA.map((status: string, idx: number): JSX.Element => {
                const row = Math.floor(idx / 18);
                const col = idx % 18;
                const diagOrder = (row + col) / 34; // 0..1 diagonal wave
                const active = waveT >= diagOrder * 0.96 + 0.01;
                const isFail = status === 'FAIL';
                return (
                  <div
                    key={idx}
                    style={{
                      aspectRatio: '1 / 1',
                      borderRadius: 5,
                      background: active ? (isFail ? COLORS.risk : COLORS.success) : '#171C24',
                      border: `1px solid ${active ? (isFail ? 'rgba(230,107,112,0.85)' : COLORS.success) : COLORS.border}`,
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* PART 3 (15–25s): Critical Boundary Curve (Pool = 500, n = 1..20 -> n = 11 First Honest Loss) */}
      {part3Op > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '116px 120px 76px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: part3Op,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div>
              <h2 style={{ fontSize: 52, fontWeight: 600, color: COLORS.textPrimary }}>
                临界边界分析：女巫节点扩张与诚实矿工净收益
              </h2>
              <p className="mono" style={{ fontSize: 22, color: COLORS.textSecondary, marginTop: 10 }}>
                指定条件：机制 A · 奖励池 B = 500 · 标准成本 · 无扰动（虚拟经济单位）
              </p>
            </div>
            <div
              style={{
                padding: '14px 26px',
                borderRadius: 14,
                background: COLORS.riskSoft,
                border: `1px solid ${COLORS.riskBorder}`,
                opacity: markerOp,
                textAlign: 'right',
              }}
            >
              <div className="mono" style={{ fontSize: 44, fontWeight: 700, color: COLORS.risk, lineHeight: 1 }}>
                n = 11
              </div>
              <div style={{ fontSize: 20, color: COLORS.textPrimary, marginTop: 6 }}>
                该条件下诚实矿工首次亏损
              </div>
            </div>
          </div>

          {/* Precision SVG Curve Plotted Directly From Live Engine Data */}
          <div
            style={{
              width: 1680,
              height: 540,
              borderRadius: 20,
              background: COLORS.surface,
              border: `1px solid ${COLORS.borderStrong}`,
              position: 'relative',
            }}
          >
            <svg width="1680" height="540" viewBox="0 0 1680 540">
              <defs>
                <clipPath id="boundary-clip">
                  <rect
                    x={plotLeft - 10}
                    y={0}
                    width={(plotRight - plotLeft + 30) * drawT}
                    height={540}
                  />
                </clipPath>
              </defs>

              {/* Horizontal Grid Lines & Y-Axis Labels */}
              {[60, 40, 20, 0, -20].map((val: number): JSX.Element => {
                const y = yForProfit(val);
                const isZero = val === 0;
                return (
                  <g key={val}>
                    <line
                      x1={plotLeft}
                      y1={y}
                      x2={plotRight}
                      y2={y}
                      stroke={isZero ? COLORS.risk : COLORS.border}
                      strokeWidth={isZero ? 2 : 1}
                      strokeDasharray={isZero ? '8 7' : undefined}
                      opacity={isZero ? 0.9 : 0.75}
                    />
                    <text
                      x={plotLeft - 18}
                      y={y + 7}
                      textAnchor="end"
                      fill={isZero ? COLORS.risk : COLORS.textMuted}
                      fontFamily={FONTS.mono}
                      fontSize="20"
                      fontWeight={isZero ? '600' : '400'}
                    >
                      {val === 0 ? '0.0' : val > 0 ? `+${val}` : `${val}`}
                    </text>
                  </g>
                );
              })}

              {/* Loss Zone Subtle Tint below y = 0 */}
              <rect
                x={plotLeft}
                y={zeroY}
                width={plotRight - plotLeft}
                height={plotBottom - zeroY}
                fill="rgba(230, 107, 112, 0.06)"
              />
              <text
                x={plotRight - 14}
                y={zeroY - 12}
                textAnchor="end"
                fill={COLORS.risk}
                fontFamily={FONTS.mono}
                fontSize="19"
              >
                ZERO PROFIT LINE (0.00)
              </text>

              {/* X-Axis Labels (n = 1..20) */}
              {[1, 5, 10, 11, 15, 20].map((n: number): JSX.Element => (
                <g key={n}>
                  <line
                    x1={xForN(n)}
                    y1={plotBottom}
                    x2={xForN(n)}
                    y2={plotBottom + 10}
                    stroke={n === 11 ? COLORS.risk : COLORS.borderStrong}
                    strokeWidth={n === 11 ? 2 : 1.5}
                  />
                  <text
                    x={xForN(n)}
                    y={plotBottom + 38}
                    textAnchor="middle"
                    fill={n === 11 ? COLORS.risk : COLORS.textSecondary}
                    fontFamily={FONTS.mono}
                    fontSize="21"
                    fontWeight={n === 11 ? '700' : '400'}
                  >
                    {`n=${n}`}
                  </text>
                </g>
              ))}

              {/* Animated Real Curve & Discrete Tested Points */}
              <g clipPath="url(#boundary-clip)">
                <path
                  d={fullPathD}
                  fill="none"
                  stroke={COLORS.accent}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {curve.map((pt: (typeof curve)[number]): JSX.Element => (
                  <circle
                    key={pt.n}
                    cx={xForN(pt.n)}
                    cy={yForProfit(pt.honestProfit)}
                    r={pt.n === 11 ? 8 : 5}
                    fill={pt.honestLoss ? COLORS.risk : COLORS.textPrimary}
                    stroke={COLORS.bg}
                    strokeWidth="2"
                  />
                ))}
              </g>

              {/* Critical Threshold Vertical Callout at n = 11 */}
              <g opacity={markerOp}>
                <line
                  x1={n11X}
                  y1={plotTop}
                  x2={n11X}
                  y2={plotBottom}
                  stroke={COLORS.risk}
                  strokeWidth="2"
                  strokeDasharray="6 6"
                />
                <circle cx={n11X} cy={n11Y} r="14" fill="none" stroke={COLORS.risk} strokeWidth="2.2" />
                <g transform={`translate(${n11X + 24}, ${plotTop + 18})`}>
                  <rect
                    x="0"
                    y="0"
                    width="548"
                    height="116"
                    rx="12"
                    fill={COLORS.bg}
                    stroke={COLORS.riskBorder}
                    strokeWidth="1.5"
                  />
                  <text x="22" y="38" fill={COLORS.risk} fontFamily={FONTS.mono} fontSize="22" fontWeight="700">
                    {`n = 10 → +${n10.honestProfit.toFixed(2)}   |   n = 11 → ${n11.honestProfit.toFixed(2)}`}
                  </text>
                  <text x="22" y="70" fill={COLORS.textPrimary} fontSize="22">
                    诚实矿工净收益首次跌破零线
                  </text>
                  <text x="22" y="98" fill={COLORS.textMuted} fontFamily={FONTS.mono} fontSize="18">
                    注：低质量套利风险在 n = 1 已存在（独立于亏损点）
                  </text>
                </g>
              </g>
            </svg>
          </div>

          <div
            style={{
              textAlign: 'center',
              opacity: bridgeOp,
              transform: `translateY(${lerp(12, 0, bridgeOp)}px)`,
            }}
          >
            <p style={{ fontSize: 40, fontWeight: 600, color: COLORS.textPrimary }}>
              找到问题之后，还需要证明修复有效。
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
