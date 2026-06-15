import { Shop, ShopMetric } from '../utils/mockData';
import { IndicatorConfig } from '../engine/config';
import { metricRegistry } from '../engine/metricRegistry';

export type ColorMetric = 'traffic' | 'efficiency' | 'conversion' | 'composite' | 'status';

export interface ColorScaleStop {
  ratio: number;
  color: string;
}

export const COLOR_SCALES: Record<Exclude<ColorMetric, 'status'>, ColorScaleStop[]> = {
  traffic: [
    { ratio: 0, color: '#ecfeff' },
    { ratio: 0.25, color: '#a5f3fc' },
    { ratio: 0.5, color: '#38bdf8' },
    { ratio: 0.75, color: '#0284c7' },
    { ratio: 1, color: '#0c4a6e' },
  ],
  efficiency: [
    { ratio: 0, color: '#fff1f2' },
    { ratio: 0.25, color: '#fecdd3' },
    { ratio: 0.5, color: '#fb7185' },
    { ratio: 0.75, color: '#e11d48' },
    { ratio: 1, color: '#881337' },
  ],
  conversion: [
    { ratio: 0, color: '#fefce8' },
    { ratio: 0.25, color: '#fef08a' },
    { ratio: 0.5, color: '#facc15' },
    { ratio: 0.75, color: '#ca8a04' },
    { ratio: 1, color: '#713f12' },
  ],
  composite: [
    { ratio: 0, color: '#f0fdf4' },
    { ratio: 0.25, color: '#bbf7d0' },
    { ratio: 0.5, color: '#4ade80' },
    { ratio: 0.75, color: '#16a34a' },
    { ratio: 1, color: '#14532d' },
  ],
};

function interpolateColor(a: string, b: string, t: number): string {
  const parseHex = (h: string) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
  const [r1, g1, b1] = parseHex(a);
  const [r2, g2, b2] = parseHex(b);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

export function colorFromScale(ratio: number, scale: ColorScaleStop[]): string {
  const clamped = Math.max(0, Math.min(1, ratio));
  for (let i = 0; i < scale.length - 1; i++) {
    const s1 = scale[i];
    const s2 = scale[i + 1];
    if (clamped >= s1.ratio && clamped <= s2.ratio) {
      const local = (clamped - s1.ratio) / (s2.ratio - s1.ratio || 1);
      return interpolateColor(s1.color, s2.color, local);
    }
  }
  return scale[scale.length - 1].color;
}

const METRIC_MAP: Record<Exclude<ColorMetric, 'status'>, string> = {
  traffic: 'footfall_per_sqm',
  efficiency: '坪效',
  conversion: 'conversion_rate',
  composite: 'composite_score',
};

export interface ShopColorResult {
  fill: string;
  stroke: string;
  label: string;
  value?: number;
  ratio: number;
}

export function computeShopColor(
  shop: Shop,
  metric: ColorMetric,
  bundles: (ShopMetric & Record<string, number>)[],
  _cfg: IndicatorConfig
): ShopColorResult {
  if (metric === 'status') {
    if (shop.status === 'vacant') return { fill: '#f1f5f9', stroke: '#94a3b8', label: '空铺', ratio: 0 };
    if (shop.status === 'renovation') return { fill: '#fef3c7', stroke: '#f59e0b', label: '装修中', ratio: 0.5 };
    return { fill: '#f8fafc', stroke: '#cbd5e1', label: '营业中', ratio: 0.5 };
  }

  const bundle = bundles.find((b) => b.shopId === shop.id);
  const metricId = METRIC_MAP[metric];
  const values = bundles.map((b) => Number(b[metricId]) || 0).filter((v) => isFinite(v));
  const maxV = Math.max(...values, 1);
  const minV = Math.min(...values, 0);
  const value = bundle ? (Number(bundle[metricId]) || 0) : 0;
  const ratio = maxV > minV ? (value - minV) / (maxV - minV) : 0.5;

  if (shop.status === 'vacant') {
    return { fill: '#f1f5f9', stroke: '#94a3b8', label: '空铺', value: 0, ratio: 0 };
  }
  if (shop.status === 'renovation') {
    return { fill: '#fef3c7', stroke: '#f59e0b', label: '装修中', value: 0, ratio: 0.5 };
  }

  const fill = colorFromScale(ratio, COLOR_SCALES[metric]);
  const def = metricRegistry.get(metricId);
  return {
    fill,
    stroke: '#334155',
    label: def?.unit || '',
    value,
    ratio,
  };
}

export const HEATMAP_GRADIENT_ID = 'floor-heatmap-gradient';

export function buildHeatmapDefs(): JSX.Element {
  return (
    <defs>
      {Object.entries(COLOR_SCALES).map(([key, stops]) => (
        <linearGradient key={key} id={`${HEATMAP_GRADIENT_ID}-${key}`} x1="0" y1="0" x2="1" y2="0">
          {stops.map((s) => (
            <stop key={s.ratio} offset={`${s.ratio * 100}%`} stopColor={s.color} />
          ))}
        </linearGradient>
      ))}
      <radialGradient id="heat-dot" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#ef4444" stopOpacity="0.7" />
        <stop offset="70%" stopColor="#ef4444" stopOpacity="0.15" />
        <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}
