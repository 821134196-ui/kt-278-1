export function formatNumber(n: number, digits: number = 0): string {
  if (!isFinite(n)) return '-';
  return n.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function formatCurrency(n: number, digits: number = 0): string {
  if (!isFinite(n)) return '-';
  return '¥' + n.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function formatPercent(n: number, digits: number = 1): string {
  if (!isFinite(n)) return '-';
  return (n * 100).toFixed(digits) + '%';
}

export function formatDuration(minutes: number): string {
  if (!isFinite(minutes) || minutes < 0) return '-';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h > 0) return `${h}h${m}m`;
  return `${m}m`;
}

export function formatChange(value: number, base: number = 1, digits: number = 1): string {
  if (!isFinite(value) || !isFinite(base) || base === 0) return '-';
  const pct = ((value - base) / Math.abs(base)) * 100;
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${pct.toFixed(digits)}%`;
}

export function getChangeColor(value: number, base: number = 1, invert: boolean = false): string {
  if (!isFinite(value) || !isFinite(base) || base === 0) return 'text-slate-500';
  const pct = value - base;
  const positive = invert ? pct < 0 : pct > 0;
  const negative = invert ? pct > 0 : pct < 0;
  if (positive) return 'text-emerald-600';
  if (negative) return 'text-rose-600';
  return 'text-slate-500';
}

export function truncate(s: string, len: number): string {
  if (s.length <= len) return s;
  return s.slice(0, len) + '…';
}
