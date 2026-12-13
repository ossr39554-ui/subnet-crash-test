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

const RULE_CHANGES = [
  { label: '准确率权重 α / 速度权重 β', from: '30% / 50%', to: '70% / 10%', note: '以真实质量取代速度导向' },
  { label: '最低质量门槛 Q_min', from: '0', to: '75', note: '低准确率策略失去奖励资格' },
  { label: '隐藏测试集 Hidden Test', from: 'OFF', to: 'ON', note: '沙盒模型：0.2 公开 + 0.8 隐藏准确率' },
  { label: '内容有效性检测 Validation', from: 'OFF', to: 'ON', note: '沙盒模型：采用有效完整度评分' },
  { label: '奖励指数 p', from: '1.0', to: '2.0', note: '配合门槛放大高质量得分区分度' },
] as const;

/**
 * Scene 07 — Repair. Retest. Verify. (02:00 – 02:30, localTime 0..30) — VISUAL CLIMAX
 * 0–7s: Mechanism A -> Candidate Mitigated Mechanism B (5 real parameter shifts).
 * 7–16s: Three clean sequential single-scenario beats: 43.74->960.00, 91.63%->0%, 0/4->4/4.
 * 16–24s: CLIMAX — Same 324 matrix sweeps Red -> Green (0/324 -> 324/324 PASS, FAIL -> PASS).
 * 24–30s: Separate Adaptive Exploit Finder single-scenario beat: 59 -> 0.
 */
export function Scene07RepairRetestVerify({ localTime }: SceneProps): JSX.Element {
  const sceneIn = easeOutCubic(progress(localTime, 0, 0.6));
  const sceneOut = 1 - easeInOutCubic(progress(localTime, 29.3, 30.0));

  const part1Op = beatEnvelope(localTime, 0.0, 0.6, 6.4, 7.1);
  // 3 sequential beats inside 7..16s (each 3s, clean uncrowded focus)
  const beat2aOp = beatEnvelope(localTime, 6.9, 7.5, 9.6, 10.1);
  const beat2bOp = beatEnvelope(localTime, 9.9, 10.5, 12.6, 13.1);
  const beat2cOp = beatEnvelope(localTime, 12.9, 13.5, 15.6, 16.1);
  // Climax 324 Matrix (16..24s)
  const part3Op = beatEnvelope(localTime, 15.9, 16.6, 23.4, 24.1);
  // Separate Adaptive Search result (24..30s)
  const part4Op = beatEnvelope(localTime, 23.9, 24.6, 29.3, 30.0);

  // Beat 2a: Honest profit 43.74 -> 960.00
  const lift1T = easeOutQuart(progress(localTime, 7.5, 9.1));
  const honestBefore = EXPERIMENT_RESULTS.staticPopulation.A.honestProfit;
  const honestAfter = EXPERIMENT_RESULTS.staticPopulation.B.honestProfit;
  const honestNow = lerp(honestBefore, honestAfter, lift1T);

  // Beat 2b: Adversarial share 91.63% -> 0%
  const lift2T = easeOutQuart(progress(localTime, 10.5, 12.1));
  const shareNow = lerp(EXPERIMENT_RESULTS.staticPopulation.A.adversarialRewardSharePct, 0, lift2T);

  // Beat 2c: Static checks 0/4 -> 4/4
  const checksPassT = progress(localTime, 13.4, 15.0);
  const passedChecks = Math.min(4, Math.floor(checksPassT * 4.4));

  // Part 3: Climax 324 Red -> Green sweep (localTime 17.6..21.2)
  const sweepT = easeInOutCubic(progress(localTime, 17.6, 21.2));
  const statusesB = EXPERIMENT_RESULTS.batchStress.B.statuses;
  const passed324 = Math.round(sweepT * 324);
  const climaxBannerOp = easeOutCubic(progress(localTime, 20.8, 21.7));

  // Part 4: Independent Adaptive 59 -> 0 (localTime 24.6..26.4)
  const adaptT = easeOutQuart(progress(localTime, 24.6, 26.2));
  const adaptCountNow = Math.round(lerp(59, 0, adaptT));

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: sceneOut }}>
      <SceneHeader
        code="07"
        label="REPAIR · RETEST · VERIFY"
        rightLabel={
          localTime < 7
            ? 'MECHANISM A → CANDIDATE MECHANISM B'
            : localTime < 16
              ? 'SINGLE-SCENARIO A/B REGRESSION'
              : localTime < 24
                ? 'MATCHED BATCH REGRESSION · 324 SCENARIOS'
                : 'ADAPTIVE SEARCH · SINGLE SCENARIO'
        }
        opacity={sceneIn}
      />

      {/* PART 1 (0–7s): Mechanism A -> B Parameter Transformation */}
      {part1Op > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '122px 120px 104px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: part1Op,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div>
              <h2 style={{ fontSize: 54, fontWeight: 600, color: COLORS.textPrimary }}>
                调整评分与奖励规则：切换至候选缓解机制 B
              </h2>
              <p style={{ fontSize: 24, color: COLORS.textSecondary, marginTop: 10 }}>
                五项参数协同调整并整体评估（未做单项消融归因；隐藏测试与内容验证为沙盒实验模型）
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: FONTS.mono, fontSize: 22 }}>
              <span style={{ color: COLORS.risk }}>机制 A</span>
              <span style={{ color: COLORS.textMuted }}>→</span>
              <span style={{ color: COLORS.success, fontWeight: 700 }}>候选机制 B</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {RULE_CHANGES.map((rule: (typeof RULE_CHANGES)[number], idx: number): JSX.Element => {
              const switchT = easeOutCubic(progress(localTime, 1.1 + idx * 0.72, 1.9 + idx * 0.72));
              return (
                <div
                  key={rule.label}
                  style={{
                    padding: '24px 32px',
                    borderRadius: 16,
                    background: COLORS.surface,
                    border: `1px solid ${switchT > 0.6 ? COLORS.successBorder : COLORS.border}`,
                    display: 'grid',
                    gridTemplateColumns: '420px 1fr 480px',
                    alignItems: 'center',
                    gap: 24,
                  }}
                >
                  <div style={{ fontSize: 27, fontWeight: 600, color: COLORS.textPrimary }}>
                    {rule.label}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 22, fontFamily: FONTS.mono }}>
                    <span style={{ fontSize: 28, color: COLORS.textMuted, textDecoration: switchT > 0.5 ? 'line-through' : 'none' }}>
                      {rule.from}
                    </span>
                    <span style={{ fontSize: 26, color: COLORS.textMuted }}>→</span>
                    <span
                      style={{
                        fontSize: 32,
                        fontWeight: 700,
                        color: COLORS.success,
                        opacity: lerp(0.25, 1, switchT),
                        transform: `translateX(${lerp(-10, 0, switchT)}px)`,
                      }}
                    >
                      {rule.to}
                    </span>
                  </div>
                  <div style={{ fontSize: 22, color: COLORS.textSecondary, textAlign: 'right' }}>
                    {rule.note}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* PART 2A (7–10s): Honest Profit 43.74 -> 960.00 */}
      {beat2aOp > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '140px 140px 110px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 42,
            opacity: beat2aOp,
          }}
        >
          <div className="mono" style={{ fontSize: 24, color: COLORS.accent, letterSpacing: '0.1em' }}>
            A → B SINGLE-SCENARIO VERIFICATION · 01 / 03
          </div>
          <div style={{ fontSize: 44, fontWeight: 500, color: COLORS.textSecondary }}>
            诚实矿工净收益（虚拟经济单位）
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 40 }}>
            <span className="mono" style={{ fontSize: 108, fontWeight: 500, color: COLORS.textMuted }}>
              43.74
            </span>
            <span className="mono" style={{ fontSize: 88, color: COLORS.textMuted }}>
              →
            </span>
            <span
              className="mono"
              style={{
                fontSize: 186,
                fontWeight: 700,
                lineHeight: 0.95,
                letterSpacing: '-0.04em',
                color: COLORS.success,
              }}
            >
              {honestNow.toFixed(2)}
            </span>
          </div>
          {/* Proportional bar (scale max 1000) */}
          <div style={{ width: '100%', height: 30, borderRadius: 10, background: COLORS.surface, border: `1px solid ${COLORS.border}`, overflow: 'hidden' }}>
            <div style={{ width: `${(honestNow / 1000) * 100}%`, height: '100%', background: COLORS.success, borderRadius: 8 }} />
          </div>
        </div>
      ) : null}

      {/* PART 2B (10–13s): Adversarial Reward Share 91.63% -> 0% */}
      {beat2bOp > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '140px 140px 110px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 42,
            opacity: beat2bOp,
          }}
        >
          <div className="mono" style={{ fontSize: 24, color: COLORS.accent, letterSpacing: '0.1em' }}>
            A → B SINGLE-SCENARIO VERIFICATION · 02 / 03
          </div>
          <div style={{ fontSize: 44, fontWeight: 500, color: COLORS.textSecondary }}>
            投机矿工奖励占比
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 40 }}>
            <span className="mono" style={{ fontSize: 108, fontWeight: 500, color: COLORS.risk, opacity: 0.55 }}>
              91.63%
            </span>
            <span className="mono" style={{ fontSize: 88, color: COLORS.textMuted }}>
              →
            </span>
            <span
              className="mono"
              style={{
                fontSize: 186,
                fontWeight: 700,
                lineHeight: 0.95,
                letterSpacing: '-0.04em',
                color: shareNow < 2 ? COLORS.success : COLORS.risk,
              }}
            >
              {`${shareNow < 0.05 ? '0' : shareNow.toFixed(2)}%`}
            </span>
          </div>
          <div style={{ width: '100%', height: 30, borderRadius: 10, background: COLORS.surface, border: `1px solid ${COLORS.border}`, overflow: 'hidden' }}>
            <div style={{ width: `${shareNow}%`, height: '100%', background: COLORS.risk, borderRadius: 8 }} />
          </div>
        </div>
      ) : null}

      {/* PART 2C (13–16s): Static Checks 0/4 -> 4/4 */}
      {beat2cOp > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '136px 140px 110px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 40,
            opacity: beat2cOp,
          }}
        >
          <div className="mono" style={{ fontSize: 24, color: COLORS.accent, letterSpacing: '0.1em' }}>
            A → B SINGLE-SCENARIO VERIFICATION · 03 / 03
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <div style={{ fontSize: 44, fontWeight: 500, color: COLORS.textSecondary }}>
              静态对抗检查通过数
            </div>
            <div className="mono" style={{ fontSize: 136, fontWeight: 700, lineHeight: 0.95 }}>
              <span style={{ color: COLORS.textMuted, fontSize: 84 }}>0 / 4</span>
              <span style={{ color: COLORS.textMuted, fontSize: 72, margin: '0 26px' }}>→</span>
              <span style={{ color: COLORS.success }}>{`${passedChecks} / 4`}</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 22 }}>
            {[
              { id: 'ST-001', name: '速度刷分' },
              { id: 'ST-002', name: '题库背题' },
              { id: 'ST-003', name: '内容注水' },
              { id: 'ST-004', name: '女巫多开' },
            ].map((chk: { id: string; name: string }, idx: number): JSX.Element => {
              const isPass = idx < passedChecks;
              return (
                <div
                  key={chk.id}
                  style={{
                    padding: '28px 26px',
                    borderRadius: 16,
                    background: isPass ? COLORS.successSoft : COLORS.riskSoft,
                    border: `1px solid ${isPass ? COLORS.successBorder : COLORS.riskBorder}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: 20 }}>
                    <span style={{ color: COLORS.textSecondary }}>{chk.id}</span>
                    <span style={{ color: isPass ? COLORS.success : COLORS.risk, fontWeight: 700 }}>
                      {isPass ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                  <div style={{ fontSize: 30, fontWeight: 600, color: COLORS.textPrimary }}>
                    {chk.name}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* PART 3 (16–24s): THE CLIMAX — 324 Matrix Red -> Green Regression */}
      {part3Op > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '112px 120px 92px',
            display: 'grid',
            gridTemplateColumns: '1fr 700px',
            gap: 80,
            alignItems: 'center',
            opacity: part3Op,
          }}
        >
          {/* Left: Matched Batch Regression Readout */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div style={{ fontSize: 38, fontWeight: 600, color: COLORS.textPrimary }}>
              相同实验条件。不同激励机制。
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignSelf: 'flex-start',
                alignItems: 'center',
                gap: 16,
                padding: '10px 22px',
                borderRadius: 999,
                background: COLORS.successSoft,
                border: `1px solid ${COLORS.successBorder}`,
                fontFamily: FONTS.mono,
                fontSize: 24,
                fontWeight: 700,
              }}
            >
              <span style={{ color: COLORS.risk }}>FAIL</span>
              <span style={{ color: COLORS.textPrimary }}>→</span>
              <span style={{ color: COLORS.success }}>PASS</span>
            </div>

            <div className="mono" style={{ fontSize: 26, color: COLORS.textMuted, marginTop: 4 }}>
              机制 A：0 / 324 PASS
            </div>

            <div
              className="mono"
              style={{
                fontSize: 124,
                fontWeight: 700,
                lineHeight: 0.98,
                letterSpacing: '-0.04em',
                color: passed324 > 0 ? COLORS.success : COLORS.risk,
                whiteSpace: 'nowrap',
              }}
            >
              {`${passed324} / 324`}
            </div>

            <div style={{ fontSize: 36, fontWeight: 600, color: COLORS.textPrimary }}>
              机制 B · 批量回归全部通过
            </div>

            <div
              style={{
                padding: '18px 22px',
                borderRadius: 14,
                background: COLORS.surface,
                border: `1px solid ${COLORS.successBorder}`,
                fontSize: 22,
                color: COLORS.textSecondary,
                opacity: climaxBannerOp,
              }}
            >
              <span style={{ color: COLORS.success, fontWeight: 600 }}>测试范围内 0 个新增失败场景</span>
              {' · 324 组条件逐一严格对齐（同矿工、同扰动、同种子）'}
            </div>
          </div>

          {/* Right: Exact Same 18 × 18 Matrix Transforming Red -> Green */}
          <div
            style={{
              width: 700,
              padding: 26,
              borderRadius: 20,
              background: COLORS.surface,
              border: `1px solid ${sweepT > 0.8 ? COLORS.successBorder : COLORS.borderStrong}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: FONTS.mono, fontSize: 18, color: COLORS.textMuted }}>
              <span>MATCHED REGRESSION MATRIX · A → B</span>
              <span style={{ color: sweepT > 0.5 ? COLORS.success : COLORS.risk }}>
                {`PASS RATE: ${Math.round((passed324 / 324) * 100)}%`}
              </span>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(18, 1fr)',
                gap: 6,
              }}
            >
              {statusesB.map((status: string, idx: number): JSX.Element => {
                const row = Math.floor(idx / 18);
                const col = idx % 18;
                const diagOrder = (row + col) / 34;
                const flipped = sweepT >= diagOrder * 0.94 + 0.02;
                const isWaveEdge = Math.abs(sweepT - (diagOrder * 0.94 + 0.02)) < 0.045 && sweepT > 0.02 && sweepT < 0.98;
                const isPass = status === 'PASS';
                return (
                  <div
                    key={idx}
                    style={{
                      aspectRatio: '1 / 1',
                      borderRadius: 5,
                      background: isWaveEdge
                        ? COLORS.textPrimary
                        : flipped && isPass
                          ? COLORS.success
                          : COLORS.risk,
                      border: `1px solid ${
                        isWaveEdge
                          ? COLORS.textPrimary
                          : flipped && isPass
                            ? 'rgba(69, 201, 154, 0.85)'
                            : 'rgba(230, 107, 112, 0.8)'
                      }`,
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* PART 4 (24–30s): Separate Adaptive Search Single-Scenario Result (59 -> 0) */}
      {part4Op > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '130px 140px 110px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 34,
            opacity: part4Op,
          }}
        >
          <div
            style={{
              padding: '10px 24px',
              borderRadius: 999,
              background: COLORS.surface,
              border: `1px solid ${COLORS.borderStrong}`,
              fontFamily: FONTS.mono,
              fontSize: 22,
              color: COLORS.accent,
            }}
          >
            Adaptive Search · 单场景实验（独立于 324 压力扫描）
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 44 }}>
            <span className="mono" style={{ fontSize: 120, fontWeight: 500, color: COLORS.risk, opacity: 0.5 }}>
              59
            </span>
            <span className="mono" style={{ fontSize: 92, color: COLORS.textMuted }}>
              →
            </span>
            <span
              className="mono"
              style={{
                fontSize: 210,
                fontWeight: 700,
                lineHeight: 0.92,
                color: adaptCountNow === 0 ? COLORS.success : COLORS.risk,
              }}
            >
              {adaptCountNow}
            </span>
          </div>

          <div style={{ fontSize: 34, color: COLORS.textSecondary }}>
            符合漏洞判定条件的低质量候选策略（180 种候选 · 机制 B）
          </div>

          <p
            style={{
              fontSize: 48,
              fontWeight: 600,
              color: COLORS.textPrimary,
              marginTop: 12,
              textAlign: 'center',
            }}
          >
            在已定义的测试范围内，修复机制通过了验证。
          </p>
        </div>
      ) : null}
    </div>
  );
}
