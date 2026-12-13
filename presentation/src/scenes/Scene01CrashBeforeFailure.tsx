import type { JSX } from 'react';
import {
  beatEnvelope,
  easeInOutCubic,
  easeOutCubic,
  easeOutQuart,
  lerp,
  progress,
} from '../animations';
import { COLORS, FONTS } from '../design-tokens';
import { SceneHeader } from '../components/Primitives';

interface SceneProps {
  localTime: number;
}

/**
 * Scene 01 — Crash Before Failure (00:00 – 00:12)
 * 0–6s: Precision automotive crash-test wireframe approaching calibrated barrier, crisp impact telemetry.
 * 6–12s: Continuous geometric deconstruction into AI network nodes, scoring barrier & reward channels.
 */
export function Scene01CrashBeforeFailure({ localTime }: SceneProps): JSX.Element {
  // Phase 1: Car approaches barrier at x = 1380; impact at t = 3.6s
  const driveT = easeInOutCubic(progress(localTime, 0.4, 3.6));
  const impactT = progress(localTime, 3.6, 5.2);
  const morphT = easeInOutCubic(progress(localTime, 5.9, 8.2));
  const sceneOut = 1 - easeInOutCubic(progress(localTime, 11.4, 12.0));

  const carNoseX = lerp(420, 1368, driveT);
  const compression = impactT > 0 ? Math.sin(Math.min(1, impactT * 3.2) * Math.PI) * 18 : 0;
  const carOpacity = (1 - morphT) * easeOutCubic(progress(localTime, 0.0, 0.6));
  const networkOpacity = morphT * sceneOut;

  const caption1Opacity = beatEnvelope(localTime, 1.0, 1.8, 5.5, 6.2);
  const caption2Opacity = beatEnvelope(localTime, 7.6, 8.5, 11.2, 11.9);

  // Impact telemetry wave
  const waveProgress = easeOutQuart(progress(localTime, 3.6, 4.9));
  const waveOpacity =
    impactT > 0 ? (1 - progress(localTime, 4.3, 5.6)) * (1 - morphT) : 0;

  // Network nodes emerging from car & barrier geometry
  const minerNodes = [
    { x: 340, y: 360, label: 'M-01' },
    { x: 340, y: 490, label: 'M-02' },
    { x: 340, y: 620, label: 'M-03' },
  ];
  const gateX = 960;
  const rewardY = [395, 490, 585];
  const pulsePhase = progress(localTime, 8.0, 11.6);

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: sceneOut }}>
      <SceneHeader
        code="01"
        label="CRASH BEFORE FAILURE"
        rightLabel={localTime < 6.0 ? 'IMPACT LABORATORY · MODEL 01' : 'INCENTIVE MECHANISM · MODEL 01'}
        opacity={easeOutCubic(progress(localTime, 0.2, 1.0))}
      />

      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0 }}
      >
        {/* Subtle horizontal calibration baseline */}
        <line
          x1="140"
          y1="610"
          x2="1780"
          y2="610"
          stroke={COLORS.border}
          strokeWidth="1.5"
          opacity={1 - morphT * 0.65}
        />

        {/* Distance calibration ticks */}
        {Array.from({ length: 13 }).map((_: unknown, idx: number): JSX.Element => {
          const x = 220 + idx * 100;
          const isMajor = idx % 3 === 0;
          return (
            <g key={idx} opacity={(1 - morphT) * 0.7}>
              <line
                x1={x}
                y1="610"
                x2={x}
                y2={isMajor ? 626 : 618}
                stroke={isMajor ? COLORS.borderStrong : COLORS.border}
                strokeWidth="1.5"
              />
              {isMajor ? (
                <text
                  x={x}
                  y="652"
                  textAnchor="middle"
                  fill={COLORS.textMuted}
                  fontFamily={FONTS.mono}
                  fontSize="18"
                >
                  {`${(12 - idx) * 2}m`}
                </text>
              ) : null}
            </g>
          );
        })}

        {/* PHASE 1: Precision Crash-Test Car Wireframe + Calibrated Wall */}
        <g opacity={carOpacity}>
          {/* Calibrated Impact Barrier */}
          <g transform={`translate(${lerp(1380, gateX, morphT)}, 0)`}>
            <rect
              x="0"
              y="330"
              width="28"
              height="280"
              fill={COLORS.surfaceElevated}
              stroke={impactT > 0 ? COLORS.risk : COLORS.borderStrong}
              strokeWidth="2"
            />
            {Array.from({ length: 8 }).map((_: unknown, i: number): JSX.Element => (
              <line
                key={i}
                x1="28"
                y1={350 + i * 32}
                x2="52"
                y2={370 + i * 32}
                stroke={COLORS.borderStrong}
                strokeWidth="1.5"
              />
            ))}
            <text
              x="14"
              y="306"
              textAnchor="middle"
              fill={COLORS.textMuted}
              fontFamily={FONTS.mono}
              fontSize="18"
              letterSpacing="0.08em"
            >
              BARRIER
            </text>
          </g>

          {/* Engineering Car Wireframe (anchored to carNoseX) */}
          <g transform={`translate(${carNoseX - 460}, 430)`}>
            {/* Velocity vector behind car */}
            <line
              x1="-120"
              y1="95"
              x2="-22"
              y2="95"
              stroke={COLORS.accent}
              strokeWidth="1.5"
              strokeDasharray="6 6"
              opacity={1 - impactT}
            />
            {/* Lower chassis line */}
            <path
              d={`M 20 132 L ${452 - compression} 132 L ${460 - compression} 102 L ${424 - compression} 78 L 328 66 L 245 14 L 106 14 L 38 66 L 16 86 Z`}
              fill="rgba(18, 22, 28, 0.86)"
              stroke={COLORS.textPrimary}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Cabin greenhouse */}
            <path
              d="M 118 24 L 236 24 L 308 68 L 62 68 Z"
              fill="none"
              stroke={COLORS.accent}
              strokeWidth="1.5"
              opacity="0.72"
            />
            {/* Structural crumple ribs at nose */}
            <line
              x1="340"
              y1="72"
              x2={340 - compression * 0.3}
              y2="130"
              stroke={impactT > 0 ? COLORS.risk : COLORS.borderStrong}
              strokeWidth="1.5"
            />
            <line
              x1={392 - compression * 0.6}
              y1="76"
              x2={392 - compression * 0.6}
              y2="130"
              stroke={impactT > 0 ? COLORS.risk : COLORS.borderStrong}
              strokeWidth="1.5"
            />
            {/* Sensor crosshairs on body */}
            {[
              { cx: 180, cy: 96 },
              { cx: 310, cy: 96 },
            ].map((pt: { cx: number; cy: number }, i: number): JSX.Element => (
              <g key={i} transform={`translate(${pt.cx}, ${pt.cy})`}>
                <circle r="10" fill="none" stroke={COLORS.textSecondary} strokeWidth="1.2" />
                <line x1="-14" y1="0" x2="14" y2="0" stroke={COLORS.textSecondary} strokeWidth="1" />
                <line x1="0" y1="-14" x2="0" y2="14" stroke={COLORS.textSecondary} strokeWidth="1" />
              </g>
            ))}
            {/* Rear & Front Wheel Assemblies */}
            {[102, 362 - compression * 0.4].map((wx: number, i: number): JSX.Element => (
              <g key={i} transform={`translate(${wx}, 136)`}>
                <circle r="40" fill={COLORS.bg} stroke={COLORS.textPrimary} strokeWidth="2.2" />
                <circle r="22" fill="none" stroke={COLORS.borderStrong} strokeWidth="1.5" />
                <circle r="5" fill={COLORS.accent} />
              </g>
            ))}
          </g>

          {/* Crisp Impact Shock Measurement Rings & Telemetry Callout */}
          {waveOpacity > 0.01 ? (
            <g transform="translate(1378, 522)" opacity={waveOpacity}>
              <circle
                r={lerp(14, 150, waveProgress)}
                fill="none"
                stroke={COLORS.risk}
                strokeWidth="2"
                opacity={1 - waveProgress * 0.85}
              />
              <circle
                r={lerp(8, 86, waveProgress)}
                fill="none"
                stroke={COLORS.textPrimary}
                strokeWidth="1.2"
                strokeDasharray="4 5"
                opacity={1 - waveProgress * 0.6}
              />
              <line x1="0" y1="-160" x2="0" y2="95" stroke={COLORS.risk} strokeWidth="1.5" strokeDasharray="5 5" />
              <g transform="translate(36, -148)">
                <rect
                  x="0"
                  y="0"
                  width="244"
                  height="64"
                  rx="8"
                  fill={COLORS.surface}
                  stroke={COLORS.riskBorder}
                  strokeWidth="1.5"
                />
                <text x="16" y="27" fill={COLORS.risk} fontFamily={FONTS.mono} fontSize="18" fontWeight="600">
                  IMPACT TELEMETRY
                </text>
                <text x="16" y="50" fill={COLORS.textSecondary} fontFamily={FONTS.mono} fontSize="17">
                  PEAK LOAD · VERIFIED
                </text>
              </g>
            </g>
          ) : null}
        </g>

        {/* PHASE 2: Deconstructed into AI Network Nodes -> Scoring Gate -> Reward Flow */}
        <g opacity={networkOpacity}>
          {/* Connecting paths: Miners -> Scoring Mechanism -> Rewards */}
          {minerNodes.map((node: { x: number; y: number; label: string }, i: number): JSX.Element => {
            const pathLeft = `M ${node.x + 36} ${node.y} C ${node.x + 240} ${node.y}, ${gateX - 240} 490, ${gateX - 110} 490`;
            const pathRight = `M ${gateX + 110} 490 C ${gateX + 260} 490, 1340 ${rewardY[i]}, 1540 ${rewardY[i]}`;
            const pX = lerp(node.x + 48, gateX - 118, (pulsePhase * 1.4 + i * 0.22) % 1);
            const rX = lerp(gateX + 118, 1528, (pulsePhase * 1.4 + i * 0.25) % 1);
            return (
              <g key={node.label}>
                <path d={pathLeft} fill="none" stroke={COLORS.borderStrong} strokeWidth="2" />
                <path d={pathRight} fill="none" stroke={COLORS.borderStrong} strokeWidth="2" />
                <circle cx={pX} cy={lerp(node.y, 490, (pX - (node.x + 48)) / (gateX - 118 - (node.x + 48)))} r="5" fill={COLORS.accent} opacity="0.85" />
                <circle cx={rX} cy={lerp(490, rewardY[i], (rX - (gateX + 118)) / (1528 - (gateX + 118)))} r="5" fill={COLORS.textPrimary} opacity="0.85" />
              </g>
            );
          })}

          {/* Left: AI Network Miner Nodes */}
          {minerNodes.map((node: { x: number; y: number; label: string }): JSX.Element => (
            <g key={node.label} transform={`translate(${node.x}, ${node.y})`}>
              <circle r="34" fill={COLORS.surface} stroke={COLORS.textPrimary} strokeWidth="2" />
              <circle r="11" fill={COLORS.accent} opacity="0.85" />
              <text
                x="-56"
                y="6"
                textAnchor="end"
                fill={COLORS.textSecondary}
                fontFamily={FONTS.mono}
                fontSize="20"
              >
                {node.label}
              </text>
            </g>
          ))}
          <text
            x="340"
            y="286"
            textAnchor="middle"
            fill={COLORS.textMuted}
            fontFamily={FONTS.mono}
            fontSize="20"
            letterSpacing="0.08em"
          >
            MINER NODES
          </text>

          {/* Center: Scoring & Filter Mechanism (evolved from the barrier) */}
          <g transform={`translate(${gateX}, 490)`}>
            <rect
              x="-110"
              y="-116"
              width="220"
              height="232"
              rx="18"
              fill={COLORS.surface}
              stroke={COLORS.accentBorder}
              strokeWidth="2"
            />
            <line x1="-68" y1="-34" x2="68" y2="-34" stroke={COLORS.borderStrong} strokeWidth="1.5" />
            <line x1="-68" y1="0" x2="68" y2="0" stroke={COLORS.accent} strokeWidth="2" />
            <line x1="-68" y1="34" x2="68" y2="34" stroke={COLORS.borderStrong} strokeWidth="1.5" />
            <text
              x="0"
              y="-66"
              textAnchor="middle"
              fill={COLORS.accent}
              fontFamily={FONTS.mono}
              fontSize="18"
              letterSpacing="0.1em"
            >
              MECHANISM
            </text>
            <text
              x="0"
              y="84"
              textAnchor="middle"
              fill={COLORS.textSecondary}
              fontSize="24"
              fontWeight="500"
            >
              评分与激励规则
            </text>
          </g>

          {/* Right: Reward Allocation Channels */}
          {rewardY.map((ry: number, i: number): JSX.Element => (
            <g key={i} transform={`translate(1540, ${ry})`}>
              <rect
                x="0"
                y="-18"
                width="148"
                height="36"
                rx="8"
                fill={COLORS.surfaceElevated}
                stroke={COLORS.borderStrong}
                strokeWidth="1.5"
              />
              <rect x="14" y="-4" width={88 - i * 16} height="8" rx="4" fill={COLORS.accent} opacity="0.78" />
            </g>
          ))}
          <text
            x="1614"
            y="286"
            textAnchor="middle"
            fill={COLORS.textMuted}
            fontFamily={FONTS.mono}
            fontSize="20"
            letterSpacing="0.08em"
          >
            REWARD FLOW
          </text>
        </g>
      </svg>

      {/* Phase 1 Statement */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          right: 120,
          bottom: 138,
          textAlign: 'center',
          opacity: caption1Opacity,
          transform: `translateY(${lerp(18, 0, easeOutCubic(progress(localTime, 1.0, 1.8)))}px)`,
        }}
      >
        <p
          style={{
            fontSize: 54,
            fontWeight: 500,
            letterSpacing: '0.01em',
            color: COLORS.textPrimary,
          }}
        >
          汽车在上路之前，需要接受碰撞测试。
        </p>
      </div>

      {/* Phase 2 Central Thesis Question */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          right: 120,
          bottom: 130,
          textAlign: 'center',
          opacity: caption2Opacity,
          transform: `translateY(${lerp(22, 0, easeOutCubic(progress(localTime, 7.6, 8.5)))}px)`,
        }}
      >
        <p
          style={{
            fontSize: 74,
            fontWeight: 600,
            letterSpacing: '-0.01em',
            color: COLORS.textPrimary,
          }}
        >
          那么，AI 的激励机制呢？
        </p>
      </div>
    </div>
  );
}
