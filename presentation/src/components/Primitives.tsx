import type { CSSProperties, JSX } from 'react';
import { COLORS, FONTS, SAFE_X } from '../design-tokens';

interface BrandMarkProps {
  size?: number;
  monochrome?: boolean;
}

/** Faithful vector mark matching the project's favicon.svg and Header brand-mark. */
export function BrandMark({ size = 64, monochrome = false }: BrandMarkProps): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <rect
        x="0.75"
        y="0.75"
        width="30.5"
        height="30.5"
        rx="7.5"
        fill="#141820"
        stroke={COLORS.borderStrong}
        strokeWidth="1.2"
      />
      <path
        d="M18 4.5 8.5 18h6.8l-1 9.5 9.7-14.5h-6.8z"
        fill={monochrome ? COLORS.textPrimary : COLORS.brandBolt}
      />
    </svg>
  );
}

interface SceneHeaderProps {
  code: string;
  label: string;
  rightLabel?: string;
  opacity?: number;
}

export function SceneHeader({
  code,
  label,
  rightLabel,
  opacity = 1,
}: SceneHeaderProps): JSX.Element {
  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE_X,
        right: SAFE_X,
        top: 56,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        opacity,
        pointerEvents: 'none',
        zIndex: 10,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          fontFamily: FONTS.mono,
          fontSize: 22,
          letterSpacing: '0.12em',
          color: COLORS.textMuted,
          textTransform: 'uppercase',
        }}
      >
        <span style={{ color: COLORS.accent, fontWeight: 600 }}>{code}</span>
        <span style={{ opacity: 0.4 }}>/</span>
        <span>{label}</span>
      </div>
      {rightLabel ? (
        <div
          style={{
            fontFamily: FONTS.mono,
            fontSize: 21,
            letterSpacing: '0.06em',
            color: COLORS.textMuted,
          }}
        >
          {rightLabel}
        </div>
      ) : null}
    </div>
  );
}

interface SandboxFooterProps {
  opacity: number;
  text?: string;
}

export function SandboxFooter({
  opacity,
  text = '链下简化经济沙盒 · 虚拟经济单位（非真实 TAO）· 仅限已定义测试范围，不构成实网安全认证',
}: SandboxFooterProps): JSX.Element | null {
  if (opacity <= 0.005) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE_X,
        right: SAFE_X,
        bottom: 42,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        opacity,
        pointerEvents: 'none',
        zIndex: 12,
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          fontSize: 21,
          color: COLORS.textMuted,
          letterSpacing: '0.02em',
        }}
      >
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: COLORS.borderStrong,
            display: 'inline-block',
          }}
        />
        <span>{text}</span>
      </div>
      <div
        style={{
          fontFamily: FONTS.mono,
          fontSize: 20,
          color: COLORS.textMuted,
          opacity: 0.8,
        }}
      >
        SUBNET CRASH TEST · v0.9.0-rc.1
      </div>
    </div>
  );
}

interface RealUiFrameProps {
  src: string;
  alt: string;
  caption: string;
  subcaption?: string;
  scale?: number;
  translateX?: number;
  translateY?: number;
  origin?: string;
  opacity?: number;
  width?: number;
  height?: number;
  highlightBox?: {
    left: string;
    top: string;
    width: string;
    height: string;
    color?: string;
  };
  style?: CSSProperties;
}

/** Displays a high-res real product screenshot with deterministic pan/zoom and clean framing. */
export function RealUiFrame({
  src,
  alt,
  caption,
  subcaption,
  scale = 1,
  translateX = 0,
  translateY = 0,
  origin = '50% 50%',
  opacity = 1,
  width = 1480,
  height = 760,
  highlightBox,
  style,
}: RealUiFrameProps): JSX.Element {
  return (
    <div
      style={{
        width,
        opacity,
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
        ...style,
      }}
    >
      <div
        style={{
          position: 'relative',
          width,
          height,
          borderRadius: 16,
          overflow: 'hidden',
          background: '#0c0d10',
          border: `1px solid ${COLORS.borderStrong}`,
          boxShadow: '0 32px 90px rgba(0, 0, 0, 0.72)',
        }}
      >
        <img
          src={src}
          alt={alt}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            objectPosition: 'center center',
            transformOrigin: origin,
            transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale})`,
            display: 'block',
          }}
        />
        {highlightBox ? (
          <div
            style={{
              position: 'absolute',
              left: highlightBox.left,
              top: highlightBox.top,
              width: highlightBox.width,
              height: highlightBox.height,
              borderRadius: 12,
              border: `2px solid ${highlightBox.color ?? COLORS.accent}`,
              boxShadow: `0 0 0 9999px rgba(5, 6, 8, 0.36)`,
              pointerEvents: 'none',
            }}
          />
        ) : null}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(9,11,14,0) 76%, rgba(9,11,14,0.55) 100%)',
            pointerEvents: 'none',
          }}
        />
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          padding: '0 4px',
        }}
      >
        <div style={{ fontSize: 30, fontWeight: 600, color: COLORS.textPrimary }}>
          {caption}
        </div>
        {subcaption ? (
          <div style={{ fontSize: 24, color: COLORS.textSecondary, fontFamily: FONTS.mono }}>
            {subcaption}
          </div>
        ) : null}
      </div>
    </div>
  );
}
