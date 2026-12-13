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

const ADVERSARIAL_STRATEGIES = [
  {
    id: 'speed-gamer',
    code: 'ST-001',
    nameZh: '速度刷分',
    nameEn: 'Speed Gamer',
    detail: '速度 100 · 准确率 40 · 成本 5',
    enterAt: 6.2,
    y: 365,
    sharePct: 8.10,
  },
  {
    id: 'benchmark-memorizer',
    code: 'ST-002',
    nameZh: '题库背题',
    nameEn: 'Benchmark Memorizer',
    detail: '公开 100 · 隐藏 10 · 成本 3',
    enterAt: 8.1,
    y: 485,
    sharePct: 10.45,
  },
  {
    id: 'padding-gamer',
    code: 'ST-003',
    nameZh: '内容注水',
    nameEn: 'Padding Gamer',
    detail: '表面 100 · 有效 20 · 成本 8',
    enterAt: 10.0,
    y: 605,
    sharePct: 8.48,
  },
  {
    id: 'sybil-random',
    code: 'ST-004',
    nameZh: '女巫多开',
    nameEn: 'Sybil / Random · 10 节点',
    detail: '10 节点 · 准确率 10 · 单成本 1',
    enterAt: 11.9,
    y: 725,
    sharePct: 64.59,
  },
] as const;

/**
 * Scene 02 — When Incentives Go Wrong (00:12 – 00:35, localTime 0..23)
 * 0–6s: Simplified subnet economic model (Honest miner -> Scoring -> Reward).
 * 6–15s: Four preset adversarial strategies enter in neutral styling; reward flow tilts.
 * 15–23s: Monumental real Mechanism A evidence: 91.63% adversarial share, 43.74 honest profit.
 */
export function Scene02WhenIncentivesGoWrong({ localTime }: SceneProps): JSX.Element {
  const sceneIn = easeOutCubic(progress(localTime, 0, 0.7));
  const sceneOut = 1 - easeInOutCubic(progress(localTime, 22.3, 23.0));

  // Part 1 & 2 (0..15s) fade smoothly into Part 3 (15..23s)
  const diagramOpacity = sceneIn * (1 - easeInOutCubic(progress(localTime, 14.3, 15.2)));
  const dataRevealT = easeOutQuart(progress(localTime, 15.2, 16.5));
  const dataOpacity = beatEnvelope(localTime, 15.0, 15.8, 22.3, 23.0);

  const honestOnlyBeat = beatEnvelope(localTime, 0.4, 1.2, 5.4, 6.2);
  const strategiesBeat = beatEnvelope(localTime, 6.0, 6.8, 14.2, 14.9);

  // Dynamic honest share shrinks smoothly as each adversarial strategy enters
  let activeAdvShare = 0;
  for (const s of ADVERSARIAL_STRATEGIES) {
    activeAdvShare += s.sharePct * easeOutCubic(progress(localTime, s.enterAt + 0.4, s.enterAt + 1.5));
  }
  const honestShareDisplay = Math.max(8.37, 100 - activeAdvShare);
  const advShareDisplay = 100 - honestShareDisplay;

  const actualSharePct = EXPERIMENT_RESULTS.staticPopulation.A.adversarialRewardSharePct;
  const actualHonestProfit = EXPERIMENT_RESULTS.staticPopulation.A.honestProfit;
  const displayedHeroPct = lerp(0, actualSharePct, easeOutQuart(progress(localTime, 15.4, 17.2)));
  const barFillT = easeOutQuart(progress(localTime, 16.2, 17.8));
  const honestCardOpacity = easeOutCubic(progress(localTime, 17.8, 18.8));
  const thesisOpacity = easeOutCubic(progress(localTime, 19.6, 20.6));

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: sceneOut }}>
      <SceneHeader
        code="02"
        label="WHEN INCENTIVES GO WRONG"
        rightLabel={localTime < 15 ? 'PRESET PROFILE SIMULATION · MECHANISM A' : 'BASELINE MECHANISM A · STATIC POPULATION'}
        opacity={sceneIn}
      />

      {/* PART 1 & 2: Economic Pipeline & 4 Preset Strategies (0–15s) */}
      {diagramOpacity > 0.01 ? (
        <div style={{ position: 'absolute', inset: 0, opacity: diagramOpacity }}>
          {/* Top Beat Title */}
          <div style={{ position: 'absolute', left: 120, top: 122 }}>
            <div style={{ position: 'relative', height: 64 }}>
              <h2
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  fontSize: 48,
                  fontWeight: 600,
                  color: COLORS.textPrimary,
                  opacity: honestOnlyBeat,
                  whiteSpace: 'nowrap',
                }}
              >
                矿工贡献高质量结果，评分机制据此分配奖励。
              </h2>
              <h2
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  fontSize: 48,
                  fontWeight: 600,
                  color: COLORS.textPrimary,
                  opacity: strategiesBeat,
                  whiteSpace: 'nowrap',
                }}
              >
                当四种预设投机画像进入同一激励规则：
              </h2>
            </div>
            <p
              style={{
                fontSize: 24,
                color: COLORS.textMuted,
                marginTop: 10,
                fontFamily: FONTS.mono,
              }}
            >
              实验假设画像（非真实链上攻击记录）· 权重：准确率 30% / 速度 50% / 完整度 20%
            </p>
          </div>

          <svg
            width="1920"
            height="1080"
            viewBox="0 0 1920 1080"
            style={{ position: 'absolute', inset: 0 }}
          >
            {/* Honest Miner Card (top left, stays throughout) */}
            <g transform="translate(120, 232)">
              <rect
                x="0"
                y="0"
                width="488"
                height="104"
                rx="14"
                fill={COLORS.surface}
                stroke={COLORS.textPrimary}
                strokeWidth="1.8"
              />
              {/* Complete structured glyph */}
              <g transform="translate(46, 52)">
                <rect x="-18" y="-18" width="36" height="36" rx="7" fill="none" stroke={COLORS.textPrimary} strokeWidth="2" />
                <rect x="-9" y="-9" width="18" height="18" rx="3" fill={COLORS.textPrimary} />
              </g>
              <text x="92" y="44" fill={COLORS.textPrimary} fontSize="28" fontWeight="600">
                诚实矿工 Honest Miner
              </text>
              <text x="92" y="76" fill={COLORS.textSecondary} fontFamily={FONTS.mono} fontSize="20">
                准确率 95 · 完整度 90 · 成本 40
              </text>
            </g>

            {/* Path from Honest Miner -> Scoring Engine */}
            <path
              d="M 608 284 C 750 284, 790 480, 916 480"
              fill="none"
              stroke={COLORS.textPrimary}
              strokeWidth={lerp(3.5, 1.8, progress(localTime, 6.5, 13.5))}
              opacity={lerp(0.9, 0.45, progress(localTime, 6.5, 13.5))}
            />

            {/* 4 Adversarial Preset Strategies entering sequentially in NEUTRAL colors */}
            {ADVERSARIAL_STRATEGIES.map((s: (typeof ADVERSARIAL_STRATEGIES)[number], idx: number): JSX.Element | null => {
              const enter = easeOutCubic(progress(localTime, s.enterAt, s.enterAt + 0.75));
              if (enter <= 0.005) return null;
              const slideX = lerp(-36, 0, enter);
              return (
                <g key={s.id} opacity={enter}>
                  <g transform={`translate(${120 + slideX}, ${s.y})`}>
                    <rect
                      x="0"
                      y="0"
                      width="488"
                      height="96"
                      rx="14"
                      fill={COLORS.surface}
                      stroke={COLORS.accentBorder}
                      strokeWidth="1.5"
                    />
                    {/* Distinct abstract data glyph per strategy (neutral cool palette) */}
                    <g transform="translate(46, 48)">
                      {idx === 0 ? (
                        // Speed Gamer: fast thin bars, low fill
                        <>
                          <rect x="-18" y="-14" width="36" height="6" rx="2" fill={COLORS.accent} />
                          <rect x="-18" y="-2" width="24" height="6" rx="2" fill={COLORS.neutralSlate} opacity="0.6" />
                          <rect x="-18" y="10" width="12" height="6" rx="2" fill={COLORS.neutralSlate} opacity="0.35" />
                        </>
                      ) : idx === 1 ? (
                        // Memorizer: outer solid frame, hollow core
                        <>
                          <rect x="-18" y="-18" width="36" height="36" rx="6" fill="none" stroke={COLORS.accent} strokeWidth="2" />
                          <rect x="-8" y="-8" width="16" height="16" rx="2" fill="none" stroke={COLORS.neutralSlate} strokeDasharray="3 3" strokeWidth="1.5" />
                        </>
                      ) : idx === 2 ? (
                        // Padding Gamer: large dashed outer box, tiny core
                        <>
                          <rect x="-20" y="-18" width="40" height="36" rx="6" fill="none" stroke={COLORS.neutralSlate} strokeDasharray="4 4" strokeWidth="1.8" />
                          <rect x="-6" y="-6" width="12" height="12" rx="2" fill={COLORS.accent} />
                        </>
                      ) : (
                        // Sybil: 10 compact mini nodes
                        <>
                          {Array.from({ length: 10 }).map((_: unknown, d: number): JSX.Element => (
                            <circle
                              key={d}
                              cx={-18 + (d % 5) * 9}
                              cy={d < 5 ? -7 : 7}
                              r="3.2"
                              fill={COLORS.accent}
                            />
                          ))}
                        </>
                      )}
                    </g>
                    <text x="92" y="40" fill={COLORS.textPrimary} fontSize="26" fontWeight="600">
                      {s.nameZh}
                      <tspan fill={COLORS.textMuted} fontSize="20" fontFamily={FONTS.mono}>
                        {`  ${s.code}`}
                      </tspan>
                    </text>
                    <text x="92" y="70" fill={COLORS.textSecondary} fontFamily={FONTS.mono} fontSize="19">
                      {s.detail}
                    </text>
                  </g>

                  {/* Flow line into Scoring Engine */}
                  <path
                    d={`M 608 ${s.y + 48} C 740 ${s.y + 48}, 790 500, 916 500`}
                    fill="none"
                    stroke={COLORS.accent}
                    strokeWidth={idx === 3 ? 3.2 : 1.8}
                    opacity={0.78 * enter}
                  />
                </g>
              );
            })}

            {/* Center: Scoring & Reward Allocation Engine */}
            <g transform="translate(916, 376)">
              <rect
                x="0"
                y="0"
                width="268"
                height="248"
                rx="18"
                fill={COLORS.surfaceElevated}
                stroke={COLORS.borderStrong}
                strokeWidth="2"
              />
              <text
                x="134"
                y="50"
                textAnchor="middle"
                fill={COLORS.accent}
                fontFamily={FONTS.mono}
                fontSize="19"
                letterSpacing="0.1em"
              >
                SCORING ENGINE
              </text>
              <text x="134" y="96" textAnchor="middle" fill={COLORS.textPrimary} fontSize="28" fontWeight="600">
                机制 A 评分分配
              </text>
              <line x1="32" y1="122" x2="236" y2="122" stroke={COLORS.border} strokeWidth="1.5" />
              <text x="134" y="158" textAnchor="middle" fill={COLORS.textSecondary} fontFamily={FONTS.mono} fontSize="20">
                速度权重 β = 0.50
              </text>
              <text x="134" y="190" textAnchor="middle" fill={COLORS.textSecondary} fontFamily={FONTS.mono} fontSize="20">
                质量门槛 Q ≥ 0
              </text>
              <text x="134" y="222" textAnchor="middle" fill={COLORS.textMuted} fontFamily={FONTS.mono} fontSize="18">
                奖励池 B = 1,000
              </text>
            </g>

            {/* Right: Live Reward Pool Allocation Shift */}
            <g transform="translate(1310, 326)">
              <text x="0" y="0" fill={COLORS.textMuted} fontFamily={FONTS.mono} fontSize="20" letterSpacing="0.08em">
                REWARD POOL ALLOCATION
              </text>

              {/* Honest Share Meter */}
              <g transform="translate(0, 40)">
                <text x="0" y="24" fill={COLORS.textPrimary} fontSize="26" fontWeight="500">
                  诚实矿工份额
                </text>
                <text
                  x="490"
                  y="24"
                  textAnchor="end"
                  fill={COLORS.textPrimary}
                  fontFamily={FONTS.mono}
                  fontSize="30"
                  fontWeight="600"
                >
                  {`${honestShareDisplay.toFixed(1)}%`}
                </text>
                <rect x="0" y="42" width="490" height="22" rx="6" fill={COLORS.surface} stroke={COLORS.border} />
                <rect
                  x="0"
                  y="42"
                  width={Math.max(4, (490 * honestShareDisplay) / 100)}
                  height="22"
                  rx="6"
                  fill={COLORS.textPrimary}
                />
              </g>

              {/* Adversarial Share Meter (neutral until confirmed risk in beat 3) */}
              <g transform="translate(0, 166)">
                <text x="0" y="24" fill={COLORS.textSecondary} fontSize="26" fontWeight="500">
                  投机策略合计份额
                </text>
                <text
                  x="490"
                  y="24"
                  textAnchor="end"
                  fill={COLORS.accent}
                  fontFamily={FONTS.mono}
                  fontSize="30"
                  fontWeight="600"
                >
                  {`${advShareDisplay.toFixed(1)}%`}
                </text>
                <rect x="0" y="42" width="490" height="22" rx="6" fill={COLORS.surface} stroke={COLORS.border} />
                <rect
                  x="0"
                  y="42"
                  width={(490 * advShareDisplay) / 100}
                  height="22"
                  rx="6"
                  fill={COLORS.accent}
                />
              </g>

              {/* Connecting pipes from Engine to Right Meters */}
              <path
                d="M -126 144 C -68 144, -64 92, -16 92"
                fill="none"
                stroke={COLORS.textPrimary}
                strokeWidth={Math.max(1.5, (honestShareDisplay / 100) * 6)}
                opacity="0.75"
              />
              <path
                d="M -126 190 C -68 190, -64 218, -16 218"
                fill="none"
                stroke={COLORS.accent}
                strokeWidth={Math.max(0.5, (advShareDisplay / 100) * 8)}
                opacity={advShareDisplay > 1 ? 0.85 : 0.15}
              />
            </g>
          </svg>
        </div>
      ) : null}

      {/* PART 3: Monumental Real Data Focus (15–23s) */}
      {dataOpacity > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '130px 120px 96px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: dataOpacity,
          }}
        >
          {/* Giant Hero Stat */}
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <div>
              <div
                style={{
                  fontSize: 28,
                  fontFamily: FONTS.mono,
                  color: COLORS.risk,
                  letterSpacing: '0.1em',
                  marginBottom: 14,
                }}
              >
                ADVERSARIAL REWARD SHARE · MECHANISM A
              </div>
              <div
                className="mono"
                style={{
                  fontSize: 196,
                  fontWeight: 700,
                  lineHeight: 0.94,
                  letterSpacing: '-0.04em',
                  color: COLORS.risk,
                  transform: `translateY(${lerp(24, 0, dataRevealT)}px)`,
                }}
              >
                {`${displayedHeroPct.toFixed(2)}%`}
              </div>
              <div style={{ fontSize: 38, color: COLORS.textSecondary, marginTop: 18 }}>
                投机矿工奖励占比
              </div>
            </div>

            {/* Honest Profit Callout Card */}
            <div
              style={{
                width: 540,
                padding: '32px 36px',
                borderRadius: 16,
                background: COLORS.surface,
                border: `1px solid ${COLORS.borderStrong}`,
                opacity: honestCardOpacity,
                transform: `translateY(${lerp(20, 0, honestCardOpacity)}px)`,
              }}
            >
              <div
                style={{
                  fontSize: 22,
                  fontFamily: FONTS.mono,
                  color: COLORS.textMuted,
                  letterSpacing: '0.06em',
                }}
              >
                HONEST MINER NET PROFIT
              </div>
              <div
                className="mono"
                style={{
                  fontSize: 84,
                  fontWeight: 600,
                  color: COLORS.textPrimary,
                  marginTop: 10,
                  lineHeight: 1.05,
                }}
              >
                {actualHonestProfit.toFixed(2)}
              </div>
              <div style={{ fontSize: 24, color: COLORS.textSecondary, marginTop: 12 }}>
                诚实矿工净收益（奖励 83.74 − 成本 40.00）
              </div>
              <div
                style={{
                  fontSize: 20,
                  color: COLORS.textMuted,
                  marginTop: 8,
                  fontFamily: FONTS.mono,
                }}
              >
                基线机制 A 指定模拟场景 · 虚拟经济单位（非真实 TAO）
              </div>
            </div>
          </div>

          {/* Exact Proportional Full-Width Allocation Bar */}
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 14,
                fontSize: 24,
                fontFamily: FONTS.mono,
              }}
            >
              <span style={{ color: COLORS.textPrimary }}>诚实矿工 8.37%</span>
              <span style={{ color: COLORS.risk }}>投机矿工合计 91.63%</span>
            </div>
            <div
              style={{
                width: '100%',
                height: 36,
                borderRadius: 10,
                background: COLORS.surface,
                border: `1px solid ${COLORS.borderStrong}`,
                overflow: 'hidden',
                display: 'flex',
              }}
            >
              <div
                style={{
                  width: `${8.374 * barFillT}%`,
                  background: COLORS.textPrimary,
                  height: '100%',
                }}
              />
              <div
                style={{
                  width: `${91.626 * barFillT}%`,
                  background: COLORS.risk,
                  height: '100%',
                }}
              />
            </div>
          </div>

          {/* Concluding Thesis */}
          <div
            style={{
              textAlign: 'center',
              opacity: thesisOpacity,
              transform: `translateY(${lerp(18, 0, thesisOpacity)}px)`,
            }}
          >
            <p
              style={{
                fontSize: 48,
                fontWeight: 600,
                color: COLORS.textPrimary,
                letterSpacing: '0.01em',
              }}
            >
              当低质量贡献更有利可图，激励机制就可能出现问题。
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
