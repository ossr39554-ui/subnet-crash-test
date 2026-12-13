import type { JSX } from 'react';
import {
  beatEnvelope,
  easeOutCubic,
  easeOutQuart,
  lerp,
  progress,
} from '../animations';
import { EXPERIMENT_RESULTS } from '../data/experiment-results';
import { COLORS } from '../design-tokens';
import { BrandMark, RealUiFrame, SceneHeader } from '../components/Primitives';

import designerImg from '../../assets/ui/designer-a.png';
import minersImg from '../../assets/ui/miners-a.png';
import adaptiveImg from '../../assets/ui/adaptive-a.png';
import stressImg from '../../assets/ui/stress-a.png';
import comparisonImg from '../../assets/ui/comparison-ab.png';

interface SceneProps {
  localTime: number;
}

const SHOWCASE_FRAMES = [
  { src: designerImg, title: 'Economic Simulation Engine', sub: '确定性评分与奖励分配', start: 0.0, end: 1.2 },
  { src: minersImg, title: 'Fair Resource Comparison', sub: '单节点 · 同节点 · 同预算对照', start: 1.2, end: 2.4 },
  { src: adaptiveImg, title: 'Adaptive Exploit Finder', sub: '180 候选离散网格搜索', start: 2.4, end: 3.6 },
  { src: stressImg, title: 'Batch Stress Testing', sub: '324 压力场景与临界扫描', start: 3.6, end: 4.8 },
  { src: comparisonImg, title: 'Regression Testing', sub: '同条件 A/B 批量回归对比', start: 4.8, end: 6.2 },
] as const;

/**
 * Scene 08 — Built for Subnet Developers (02:30 – 02:45, localTime 0..15)
 * 0–6s: Real UI quick montage + engineering pillars + 58 unit tests passed.
 * 6–11s: Developer value statements + clear scientific boundary disclosure.
 * 11–15s: Minimalist brand closing lockup holding cleanly to 02:45.
 */
export function Scene08BuiltForDevelopers({ localTime }: SceneProps): JSX.Element {
  const sceneIn = easeOutCubic(progress(localTime, 0, 0.6));

  const part1Op = beatEnvelope(localTime, 0.0, 0.5, 5.6, 6.2);
  const part2Op = beatEnvelope(localTime, 6.0, 6.7, 10.4, 11.1);
  const part3Op = easeOutQuart(progress(localTime, 11.0, 12.2));

  const v1Op = easeOutCubic(progress(localTime, 6.2, 7.0));
  const v2Op = easeOutCubic(progress(localTime, 7.4, 8.2));
  const boundOp = easeOutCubic(progress(localTime, 8.6, 9.4));

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <SceneHeader
        code="08"
        label="BUILT FOR SUBNET DEVELOPERS"
        rightLabel={`RELEASE CANDIDATE · v${EXPERIMENT_RESULTS.meta.projectVersion}`}
        opacity={sceneIn * (1 - progress(localTime, 10.8, 11.6))}
      />

      {/* PART 1 (0–6s): Real Product Gallery + Engineering Credibility */}
      {part1Op > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '108px 120px 100px',
            display: 'grid',
            gridTemplateColumns: '1120px 1fr',
            gap: 56,
            alignItems: 'center',
            opacity: part1Op,
          }}
        >
          {/* Left: Continuous Real Product UI Showcase */}
          <div style={{ position: 'relative', width: 1120, height: 700 }}>
            {SHOWCASE_FRAMES.map((frame: (typeof SHOWCASE_FRAMES)[number]): JSX.Element | null => {
              const fOp = beatEnvelope(
                localTime,
                frame.start,
                frame.start + 0.14,
                frame.end - 0.14,
                frame.end,
              );
              if (fOp <= 0.005) return null;
              const zoomT = progress(localTime, frame.start, frame.end);
              return (
                <div key={frame.title} style={{ position: 'absolute', inset: 0 }}>
                  <RealUiFrame
                    src={frame.src}
                    alt={frame.title}
                    caption={frame.title}
                    subcaption={frame.sub}
                    width={1120}
                    height={636}
                    scale={lerp(1.02, 1.07, zoomT)}
                    opacity={fOp}
                  />
                </div>
              );
            })}
          </div>

          {/* Right: Engineering Pillars & Verified Test Count */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div className="mono" style={{ fontSize: 21, color: COLORS.accent, letterSpacing: '0.1em' }}>
              ENGINEERING CREDIBILITY
            </div>
            <h2 style={{ fontSize: 44, fontWeight: 600, color: COLORS.textPrimary, lineHeight: 1.2 }}>
              开箱即用的本地实验框架
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 8 }}>
              {[
                { en: 'Pure Client-side', zh: '纯前端离线运行 · 零外部依赖' },
                { en: 'Deterministic', zh: '确定性经济引擎 · 无随机漂移' },
                { en: 'Reproducible', zh: '相同输入精确复现实验结果' },
              ].map((pill: { en: string; zh: string }): JSX.Element => (
                <div
                  key={pill.en}
                  style={{
                    padding: '18px 22px',
                    borderRadius: 14,
                    background: COLORS.surface,
                    border: `1px solid ${COLORS.border}`,
                  }}
                >
                  <div className="mono" style={{ fontSize: 23, fontWeight: 600, color: COLORS.textPrimary }}>
                    {pill.en}
                  </div>
                  <div style={{ fontSize: 20, color: COLORS.textSecondary, marginTop: 4 }}>
                    {pill.zh}
                  </div>
                </div>
              ))}
            </div>

            {/* Verified 58 Unit Tests Badge */}
            <div
              style={{
                marginTop: 8,
                padding: '22px 24px',
                borderRadius: 16,
                background: COLORS.successSoft,
                border: `1px solid ${COLORS.successBorder}`,
              }}
            >
              <div className="mono" style={{ fontSize: 46, fontWeight: 700, color: COLORS.success, lineHeight: 1 }}>
                {`${EXPERIMENT_RESULTS.meta.engineUnitTestsPassed} / ${EXPERIMENT_RESULTS.meta.engineUnitTestsPassed}`}
              </div>
              <div style={{ fontSize: 24, fontWeight: 600, color: COLORS.textPrimary, marginTop: 8 }}>
                项引擎单元测试通过
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* PART 2 (6–11s): Application Value & Honest Scientific Boundary */}
      {part2Op > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '120px 160px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 44,
            opacity: part2Op,
          }}
        >
          <div
            style={{
              fontSize: 72,
              fontWeight: 600,
              color: COLORS.textPrimary,
              opacity: v1Op,
              transform: `translateY(${lerp(20, 0, v1Op)}px)`,
            }}
          >
            在部署之前发现风险。
          </div>
          <div
            style={{
              fontSize: 72,
              fontWeight: 600,
              color: COLORS.accent,
              opacity: v2Op,
              transform: `translateY(${lerp(20, 0, v2Op)}px)`,
            }}
          >
            在修改机制之后重新验证。
          </div>

          <div
            style={{
              marginTop: 32,
              padding: '22px 36px',
              borderRadius: 14,
              background: COLORS.surface,
              border: `1px solid ${COLORS.border}`,
              fontSize: 27,
              color: COLORS.textSecondary,
              textAlign: 'center',
              opacity: boundOp,
            }}
          >
            基于简化链下经济模型与虚拟成本，不构成真实网络安全认证。
          </div>
        </div>
      ) : null}

      {/* PART 3 (11–15s): Serene Minimalist Brand Lockup (Holds Steady to 02:45) */}
      {part3Op > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 28,
            opacity: part3Op,
          }}
        >
          <BrandMark size={86} />
          <h1
            style={{
              fontSize: 112,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              color: COLORS.textPrimary,
              lineHeight: 1.04,
            }}
          >
            Subnet Crash Test
          </h1>
          <p
            style={{
              fontSize: 40,
              fontWeight: 500,
              color: COLORS.textSecondary,
              marginTop: 4,
            }}
          >
            让创造真实价值，成为更有吸引力的经济策略。
          </p>
          <div
            style={{
              width: 84,
              height: 2,
              background: COLORS.borderStrong,
              margin: '10px 0',
            }}
          />
          <p
            className="mono"
            style={{
              fontSize: 30,
              color: COLORS.accent,
              letterSpacing: '0.04em',
            }}
          >
            Break Your Incentives Before Others Do.
          </p>
        </div>
      ) : null}
    </div>
  );
}
