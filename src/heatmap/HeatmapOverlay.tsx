import React from 'react';
import { Floor, Shop, Gate, ShopTrafficRecord } from '../utils/mockData';
import { getDateKey, Granularity } from '../utils/dateUtils';

interface HeatPoint {
  x: number;
  y: number;
  intensity: number;
  r: number;
}

export interface HeatmapOverlayProps {
  floor: Floor;
  shops: Shop[];
  gates: Gate[];
  shopTraffic: ShopTrafficRecord[];
  date: Date;
  granularity: Granularity;
  opacity?: number;
}

function buildHeatPoints(
  floor: Floor,
  shops: Shop[],
  gates: Gate[],
  shopTraffic: ShopTrafficRecord[],
  date: Date,
  granularity: Granularity
): HeatPoint[] {
  const points: HeatPoint[] = [];
  const targetKey = getDateKey(date, granularity);
  const trafficMap = new Map<string, number>();
  shopTraffic.forEach((r) => {
    const d = new Date(r.timestamp.replace(' ', 'T'));
    const key = getDateKey(d, granularity);
    if (key !== targetKey) return;
    trafficMap.set(r.shopId, (trafficMap.get(r.shopId) || 0) + r.footfall);
  });
  let maxV = 1;
  trafficMap.forEach((v) => { if (v > maxV) maxV = v; });

  shops.filter((s) => s.floorId === floor.id).forEach((s) => {
    const ff = trafficMap.get(s.id) || 0;
    const cx = s.x + s.w / 2;
    const cy = s.y + s.h / 2;
    const intensity = ff / maxV;
    points.push({
      x: cx,
      y: cy,
      intensity,
      r: Math.min(s.w, s.h) * 0.7 * (0.4 + intensity * 0.8),
    });
  });

  gates.filter((g) => g.floorId === floor.id).forEach((g) => {
    points.push({
      x: g.x,
      y: g.y,
      intensity: 0.85,
      r: 40,
    });
  });

  void floor;
  return points;
}

export const HeatmapOverlay: React.FC<HeatmapOverlayProps> = ({
  floor,
  shops,
  gates,
  shopTraffic,
  date,
  granularity,
  opacity = 0.55,
}) => {
  const points = buildHeatPoints(floor, shops, gates, shopTraffic, date, granularity);
  return (
    <g className="heatmap-overlay" style={{ opacity }}>
      {points.map((p, idx) => (
        <circle
          key={idx}
          cx={p.x}
          cy={p.y}
          r={p.r}
          fill="url(#heat-dot)"
          style={{ pointerEvents: 'none' }}
        />
      ))}
    </g>
  );
};
