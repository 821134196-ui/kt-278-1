import React, { useMemo, useState } from 'react';
import { Floor, Shop, ShopMetric, Lease, Gate, ShopTrafficRecord } from '../utils/mockData';
import { IndicatorConfig } from '../engine/config';
import { AlertResult } from '../alerts/alertConfig';
import { computeShopColor, ColorMetric, buildHeatmapDefs, COLOR_SCALES, colorFromScale } from './ShopColoring';
import { HeatmapOverlay } from './HeatmapOverlay';
import { DrillDownPanel } from './drillDown';
import { Granularity } from '../utils/dateUtils';

export interface FloorPlanRendererProps {
  floor: Floor;
  shops: Shop[];
  leases: Lease[];
  gates: Gate[];
  shopTraffic: ShopTrafficRecord[];
  bundles: (ShopMetric & Record<string, number>)[];
  alerts: AlertResult[];
  colorMetric: ColorMetric;
  indicatorConfig: IndicatorConfig;
  heatmapDate: Date;
  heatmapGranularity: Granularity;
  showHeatOverlay: boolean;
}

export const FloorPlanRenderer: React.FC<FloorPlanRendererProps> = ({
  floor, shops, leases, gates, shopTraffic, bundles, alerts,
  colorMetric, indicatorConfig, heatmapDate, heatmapGranularity, showHeatOverlay,
}) => {
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);

  const floorShops = useMemo(() => shops.filter((s) => s.floorId === floor.id), [shops, floor.id]);
  const floorGates = useMemo(() => gates.filter((g) => g.floorId === floor.id), [gates, floor.id]);

  const selectedShop = floorShops.find((s) => s.id === selectedShopId);
  const selectedLease = selectedShop ? leases.find((l) => l.shopId === selectedShop.id) : undefined;
  const selectedBundle = selectedShop ? bundles.find((b) => b.shopId === selectedShop.id) : undefined;

  const shopAlerts = useMemo(() => {
    const map: Record<string, AlertResult[]> = {};
    alerts.forEach((a) => {
      if (a.shopId) {
        map[a.shopId] = map[a.shopId] || [];
        map[a.shopId].push(a);
      }
    });
    return map;
  }, [alerts]);

  const { colors, maxLabel } = useMemo(() => {
    const res: Record<string, ReturnType<typeof computeShopColor>> = {};
    let maxV = 0;
    floorShops.forEach((s) => {
      const c = computeShopColor(s, colorMetric, bundles, indicatorConfig);
      res[s.id] = c;
      if (c.value !== undefined && c.value > maxV) maxV = c.value;
    });
    return { colors: res, maxLabel: maxV };
  }, [floorShops, colorMetric, bundles, indicatorConfig]);

  const gradientId = colorMetric !== 'status' ? `floor-heatmap-gradient-${colorMetric}` : undefined;

  return (
    <div className="flex bg-slate-100/60 rounded-2xl border border-slate-200 overflow-hidden h-full">
      <div className="flex-1 p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-lg font-bold text-slate-800">{floor.name}</div>
            <div className="text-xs text-slate-500">{floorShops.length} 间店铺 · {floorShops.filter((s) => s.status === 'open').length} 营业 · {floorShops.filter((s) => s.status === 'vacant').length} 空铺</div>
          </div>
          {colorMetric !== 'status' && gradientId && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500">0</span>
              <div className="w-32 h-3 rounded border border-slate-300" style={{ background: `url(#${gradientId})`, backgroundImage: `linear-gradient(to right, ${COLOR_SCALES[colorMetric as Exclude<ColorMetric, 'status'>].map((s) => s.color).join(',')})` }} />
              <span className="text-[11px] text-slate-500">
                {colorMetric === 'efficiency' ? `¥${Math.round(maxLabel)}` : colorMetric === 'conversion' ? `${Math.round(maxLabel * 100)}%` : colorMetric === 'composite' ? `${Math.round(maxLabel)}分` : `${Math.round(maxLabel)}`}
              </span>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-inner p-3">
          <svg viewBox={`0 0 ${floor.width} ${floor.height}`} className="w-full h-auto" style={{ maxHeight: 'calc(100vh - 260px)' }} preserveAspectRatio="xMidYMid meet">
            {buildHeatmapDefs()}

            <rect x="0" y="0" width={floor.width} height={floor.height} fill="#fafafa" />
            <rect x="2" y="2" width={floor.width - 4} height={floor.height - 4} fill="none" stroke="#cbd5e1" strokeDasharray="4 3" rx="16" />

            <rect x={floor.width / 2 - 120} y={floor.height / 2 - 50} width="240" height="100" rx="20" fill="#f1f5f9" stroke="#e2e8f0" />
            <text x={floor.width / 2} y={floor.height / 2 + 6} textAnchor="middle" fontSize="22" fill="#94a3b8" fontWeight="600">中庭</text>

            {showHeatOverlay && (
              <HeatmapOverlay
                floor={floor}
                shops={shops}
                gates={gates}
                shopTraffic={shopTraffic}
                date={heatmapDate}
                granularity={heatmapGranularity}
              />
            )}

            {floorShops.map((s) => {
              const c = colors[s.id] || { fill: '#f8fafc', stroke: '#cbd5e1', label: '', ratio: 0.5 };
              const alertCount = shopAlerts[s.id]?.length || 0;
              const isSelected = s.id === selectedShopId;
              void maxLabel;
              return (
                <g key={s.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedShopId(s.id)}>
                  <rect
                    x={s.x}
                    y={s.y}
                    width={s.w}
                    height={s.h}
                    rx="6"
                    fill={c.fill}
                    stroke={isSelected ? '#0ea5e9' : c.stroke}
                    strokeWidth={isSelected ? 3 : 1.2}
                    className="transition-all hover:brightness-95"
                  />
                  <text
                    x={s.x + s.w / 2}
                    y={s.y + s.h / 2 - 2}
                    textAnchor="middle"
                    fontSize={Math.max(9, Math.min(12, s.w / 10))}
                    fill={c.ratio > 0.5 ? '#fff' : '#1e293b'}
                    fontWeight="600"
                    style={{ pointerEvents: 'none' }}
                  >
                    {s.brand.length > 5 ? s.brand.slice(0, 5) : s.brand}
                  </text>
                  <text
                    x={s.x + s.w / 2}
                    y={s.y + s.h / 2 + 11}
                    textAnchor="middle"
                    fontSize={Math.max(7, Math.min(9, s.w / 14))}
                    fill={c.ratio > 0.5 ? '#e2e8f0' : '#475569'}
                    style={{ pointerEvents: 'none' }}
                  >
                    {s.subCategory.length > 5 ? s.subCategory.slice(0, 5) : s.subCategory}
                  </text>
                  {alertCount > 0 && (
                    <g>
                      <circle cx={s.x + s.w - 4} cy={s.y + 4} r="9" fill="#ef4444" />
                      <text x={s.x + s.w - 4} y={s.y + 7.5} textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700">{alertCount > 9 ? '9+' : alertCount}</text>
                    </g>
                  )}
                </g>
              );
            })}

            {floorGates.map((g) => (
              <g key={g.id}>
                <circle cx={g.x} cy={g.y} r="14" fill="#22d3ee" stroke="#0e7490" strokeWidth="2" />
                <text x={g.x} y={g.y + 4} textAnchor="middle" fontSize="11" fill="#fff" fontWeight="700">入</text>
                <text x={g.x} y={g.y + 30} textAnchor="middle" fontSize="9" fill="#475569">{g.name}</text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {selectedShop && (
        <DrillDownPanel
          shop={selectedShop}
          lease={selectedLease}
          bundle={selectedBundle}
          alerts={alerts.filter((a) => a.shopId === selectedShop.id)}
          onClose={() => setSelectedShopId(null)}
        />
      )}
    </div>
  );
};

export { colorFromScale };
