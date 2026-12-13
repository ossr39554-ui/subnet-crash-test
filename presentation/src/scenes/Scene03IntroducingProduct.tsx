import type { JSX } from 'react';
import {
  beatEnvelope,
  easeInOutCubic,
  easeOutCubic,
  easeOutQuart,
  lerp,
  progress,
} from '../animations';
import { COLORS } from '../design-tokens';
import { BrandMark, RealUiFrame, SceneHeader } from '../components/Primitives';

import overviewImg from '../../assets/ui/overview-a.png';
import designerImg from '../../assets/ui/designer-a.png';
import testingImg from '../../assets/ui/testing-a.png';
import stressImg from '../../assets/ui/stress-a.png';

interface SceneProps {
  localTime: number;
}

const WORKFLOW_STEPS = [
  { num: '01', label: '配置机制', en: 'Configure' },
  { num: '02', label: '寻找漏洞', en: 'Detect' },
  { num: '03', label: '压力测试', en: 'Stress Test' },
  { num: '04', label: '修复验证', en: 'Verify' },
] as const;

/**
 * Scene 03 — Introducing Subnet Crash Test (00:35 – 00:48, localTime 0..13)
 * 0–5s: Clean architectural convergence & brand debut.
 * 5–13s: Real product UI tour with continuous zoom/focus + 4-step workflow bar.
 */
export function Scene03IntroducingProduct({ localTime }: SceneProps): JSX.Element {
  const sceneOut = 1 - easeInOutCubic(progress(localTime, 12.3, 13.0));

  // Part 1: Brand lockup (0..5s)
  const convergeT = easeOutQuart(progress(localTime, 0.0, 1.3));
  const brandOpacity = beatEnvelope(localTime, 0.4, 1.3, 4.4, 5.1);

  // Part 2: Real Product UI Showcase (5..13s)
  const uiOpacity = beatEnvelope(localTime, 4.9, 5.6, 12.3, 13.0);
  const uiT = Math.max(0, localTime - 5.0); // 0..8s across 4 crisp focal views

  // 4 consecutive real UI closeups (2s each, strictly non-overlapping so captions never collide)
  const slides = [
    {
      src: designerImg,
      caption: '机制设计 · 九项可调评分与奖励参数',
      sub: 'MECHANISM DESIGNER · LIVE ENGINE',
      start: 0.0,
      end: 2.0,
      scaleFrom: 1.0,
      scaleTo: 1.045,
      tx: 0,
      ty: 0,
      origin: '50% 45%',
    },
    {
      src: overviewImg,
      caption: '经济仿真总览 · 即时呈现奖励占比与净收益',
      sub: 'ECONOMIC SIMULATION · v0.9.0-rc.1',
      start: 2.0,
      end: 4.0,
      scaleFrom: 1.0,
      scaleTo: 1.045,
      tx: 0,
      ty: 0,
      origin: '50% 45%',
    },
    {
      src: testingImg,
      caption: '静态诊断与公平对照 · ST-001 至 ST-004',
      sub: 'ADVERSARIAL TESTING · REAL DIAGNOSTICS',
      start: 4.0,
      end: 6.0,
      scaleFrom: 1.0,
      scaleTo: 1.045,
      tx: 0,
      ty: 0,
      origin: '50% 45%',
    },
    {
      src: stressImg,
      caption: '批量压力测试 · 324 场景与临界边界入口',
      sub: 'STANDARD SCAN · BATCH STRESS SUITE',
      start: 6.0,
      end: 8.2,
      scaleFrom: 1.0,
      scaleTo: 1.045,
      tx: 0,
      ty: 0,
      origin: '50% 50%',
    },
  ];

  const activeStepIdx = Math.min(3, Math.floor(uiT / 1.95));

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: sceneOut }}>
      <SceneHeader
        code="03"
        label="INTRODUCING SUBNET CRASH TEST"
        rightLabel="OFF-CHAIN ADVERSARIAL SANDBOX · v0.9.0-rc.1"
        opacity={easeOutCubic(progress(localTime, 0.3, 1.0))}
      />

      {/* PART 1: Orderly Convergence & Brand Debut */}
      {brandOpacity > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: brandOpacity,
          }}
        >
          {/* Architectural convergence frame */}
          <svg
            width="1920"
            height="1080"
            viewBox="0 0 1920 1080"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            <rect
              x={lerp(180, 340, convergeT)}
              y={lerp(140, 260, convergeT)}
              width={lerp(1560, 1240, convergeT)}
              height={lerp(800, 560, convergeT)}
              rx="24"
              fill="none"
              stroke={COLORS.border}
              strokeWidth="1.5"
              opacity={0.7 * convergeT}
            />
            {/* Corner ticks */}
            {[
              [340, 260, 1, 1],
              [1580, 260, -1, 1],
              [340, 820, 1, -1],
              [1580, 820, -1, -1],
            ].map(([cx, cy, dx, dy]: number[], idx: number): JSX.Element => (
              <g key={idx} opacity={convergeT}>
                <line x1={cx} y1={cy} x2={cx + dx * 28} y2={cy} stroke={COLORS.accent} strokeWidth="2" />
                <line x1={cx} y1={cy} x2={cx} y2={cy + dy * 28} stroke={COLORS.accent} strokeWidth="2" />
              </g>
            ))}
          </svg>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 24,
              transform: `translateY(${lerp(24, 0, convergeT)}px)`,
            }}
          >
            <BrandMark size={84} />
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
                fontSize: 44,
                fontWeight: 500,
                color: COLORS.textSecondary,
                letterSpacing: '0.04em',
              }}
            >
              子网激励机制碰撞实验室
            </p>
            <p
              className="mono"
              style={{
                fontSize: 28,
                color: COLORS.accent,
                letterSpacing: '0.04em',
                marginTop: 8,
              }}
            >
              Break Your Incentives Before Others Do.
            </p>
          </div>
        </div>
      ) : null}

      {/* PART 2: Real Product Interface Showcase + Workflow Strip */}
      {uiOpacity > 0.01 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            padding: '108px 120px 76px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: uiOpacity,
          }}
        >
          {/* Real UI Viewport with smooth crossfades and Ken Burns push-in */}
          <div style={{ position: 'relative', width: 1520, height: 740 }}>
            {slides.map((slide: (typeof slides)[number]): JSX.Element | null => {
              const sOp = beatEnvelope(
                uiT,
                slide.start,
                slide.start + 0.35,
                slide.end - 0.35,
                slide.end,
              );
              if (sOp <= 0.005) return null;
              const zoomT = progress(uiT, slide.start, slide.end);
              return (
                <div
                  key={slide.caption}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    justifyContent: 'center',
                  }}
                >
                  <RealUiFrame
                    src={slide.src}
                    alt={slide.caption}
                    caption={slide.caption}
                    subcaption={slide.sub}
                    width={1520}
                    height={680}
                    scale={lerp(slide.scaleFrom, slide.scaleTo, zoomT)}
                    translateX={slide.tx}
                    translateY={slide.ty}
                    origin={slide.origin}
                    opacity={sOp}
                  />
                </div>
              );
            })}
          </div>

          {/* 4-Step Product Workflow Bar */}
          <div
            style={{
              width: 1520,
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 18,
            }}
          >
            {WORKFLOW_STEPS.map((step: (typeof WORKFLOW_STEPS)[number], idx: number): JSX.Element => {
              const active = idx <= activeStepIdx;
              const current = idx === activeStepIdx;
              return (
                <div
                  key={step.num}
                  style={{
                    padding: '18px 24px',
                    borderRadius: 12,
                    background: current ? COLORS.surfaceElevated : COLORS.surface,
                    border: `1px solid ${current ? COLORS.accentBorder : COLORS.border}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    opacity: active ? 1 : 0.42,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <span
                      className="mono"
                      style={{
                        fontSize: 20,
                        color: current ? COLORS.accent : COLORS.textMuted,
                        fontWeight: 600,
                      }}
                    >
                      {step.num}
                    </span>
                    <span style={{ fontSize: 28, fontWeight: 600, color: COLORS.textPrimary }}>
                      {step.label}
                    </span>
                  </div>
                  <span className="mono" style={{ fontSize: 18, color: COLORS.textMuted }}>
                    {step.en}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
