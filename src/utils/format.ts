/** Presentation-only formatters; no economic calculations belong here. */

export function formatNumber(value: number, decimals: number = 2): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value);
}

export function formatSigned(value: number, decimals: number = 2): string {
  if (!Number.isFinite(value)) return '—';
  const normalized = Math.abs(value) < 1e-9 ? 0 : value;
  const formatted = formatNumber(Math.abs(normalized), decimals);
  if (normalized > 0) return `+${formatted}`;
  if (normalized < 0) return `-${formatted}`;
  return formatted;
}

export function formatPercent(value: number, decimals: number = 0): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatPercentPointsDelta(deltaFraction: number, decimals: number = 2): string {
  if (!Number.isFinite(deltaFraction)) return '—';
  const pp = deltaFraction * 100;
  const normalized = Math.abs(pp) < 1e-9 ? 0 : pp;
  const formatted = formatNumber(Math.abs(normalized), decimals);
  if (normalized > 0) return `+${formatted} 个百分点`;
  if (normalized < 0) return `-${formatted} 个百分点`;
  return `0.00 个百分点`;
}

export function formatGainBasis(basis?: 'per-node' | 'same-node' | 'same-budget'): string {
  if (basis === 'per-node') return '按节点';
  if (basis === 'same-node') return '同节点数对决';
  if (basis === 'same-budget') return '同预算对决';
  return '无';
}
