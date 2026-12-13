export const STAGE_WIDTH = 1920;
export const STAGE_HEIGHT = 1080;
export const SAFE_X = 120;
export const SAFE_Y = 80;
export const TOTAL_DURATION_SECONDS = 165;
export const TARGET_FPS = 30;
export const TOTAL_FRAMES = TOTAL_DURATION_SECONDS * TARGET_FPS;

export const COLORS = {
  bg: '#090B0E',
  bgDeep: '#050608',
  surface: '#12161C',
  surfaceElevated: '#181D25',
  border: '#232936',
  borderStrong: '#343D4F',
  textPrimary: '#F5F5F7',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  accent: '#8BAAF0',
  accentSoft: 'rgba(139, 170, 240, 0.14)',
  accentBorder: 'rgba(139, 170, 240, 0.36)',
  neutralSlate: '#94A3B8',
  neutralSlateSoft: 'rgba(148, 163, 184, 0.14)',
  risk: '#E66B70',
  riskSoft: 'rgba(230, 107, 112, 0.14)',
  riskBorder: 'rgba(230, 107, 112, 0.42)',
  success: '#45C99A',
  successSoft: 'rgba(69, 201, 154, 0.14)',
  successBorder: 'rgba(69, 201, 154, 0.42)',
  brandBolt: '#FA9055',
} as const;

export const FONTS = {
  sans: '"SF Pro Display", "SF Pro Text", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  mono: '"SF Mono", "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace',
} as const;
