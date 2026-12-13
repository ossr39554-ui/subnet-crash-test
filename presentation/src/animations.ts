export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

/** Normalized progress within [startTime, endTime], clamped to [0, 1]. */
export function progress(time: number, startTime: number, endTime: number): number {
  if (endTime <= startTime) return time >= endTime ? 1 : 0;
  return clamp01((time - startTime) / (endTime - startTime));
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInCubic(t: number): number {
  const x = clamp01(t);
  return x * x * x;
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutQuart(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 4);
}

export function easeOutExpo(t: number): number {
  const x = clamp01(t);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export function easeInOutQuart(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
}

/** Smooth fade-in then fade-out envelope for a visual beat. */
export function beatEnvelope(
  time: number,
  enterStart: number,
  enterEnd: number,
  exitStart: number,
  exitEnd: number,
): number {
  if (time < enterStart || time > exitEnd) return 0;
  if (time < enterEnd) return easeOutCubic(progress(time, enterStart, enterEnd));
  if (time > exitStart) return 1 - easeInCubic(progress(time, exitStart, exitEnd));
  return 1;
}

/** Deterministic pseudo-random in [0, 1) from integer seed (never Math.random). */
export function seededUnit(seed: number): number {
  let x = (seed ^ 0x6d2b79f5) | 0;
  x = Math.imul(x ^ (x >>> 15), 1 | x);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}

export function formatTimecode(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
