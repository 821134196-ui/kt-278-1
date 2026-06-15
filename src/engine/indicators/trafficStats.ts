import { metricRegistry } from '../metricRegistry';
import { ShopMetric } from '../../utils/mockData';
import { CameraTrafficRecord, ShopTrafficRecord, aggregateTrafficByTime, AggregatedTraffic, FloorTraffic, aggregateFloorTraffic } from '../../utils/mockData';
import { Granularity } from '../../utils/dateUtils';
import { Shop } from '../../utils/mockData';

export interface TrafficSummary {
  totalIn: number;
  totalOut: number;
  totalFootfall: number;
  avgDailyFootfall: number;
  peakHour: string;
  peakFootfall: number;
  weekendRatio: number;
}

export function calcTrafficSummary(cameras: CameraTrafficRecord[], days: number): TrafficSummary {
  const hourMap = new Map<string, number>();
  let totalIn = 0;
  let totalOut = 0;
  let weekendFootfall = 0;
  let weekdayFootfall = 0;

  cameras.forEach((r) => {
    totalIn += r.inCount;
    totalOut += r.outCount;
    const d = new Date(r.timestamp.replace(' ', 'T'));
    const hourKey = String(d.getHours()).padStart(2, '0') + ':00';
    hourMap.set(hourKey, (hourMap.get(hourKey) || 0) + r.inCount + r.outCount);
    const dow = d.getDay();
    if (dow === 0 || dow === 6) weekendFootfall += r.inCount + r.outCount;
    else weekdayFootfall += r.inCount + r.outCount;
  });

  let peakHour = '-';
  let peakFootfall = 0;
  hourMap.forEach((v, k) => {
    if (v > peakFootfall) { peakFootfall = v; peakHour = k; }
  });

  const totalFootfall = totalIn + totalOut;
  const weekendDays = Math.max(1, Math.floor(days * 2 / 7));
  const weekdayDays = Math.max(1, days - weekendDays);
  const weekendAvg = weekendFootfall / weekendDays;
  const weekdayAvg = weekdayFootfall / weekdayDays;

  return {
    totalIn,
    totalOut,
    totalFootfall,
    avgDailyFootfall: days > 0 ? totalFootfall / days : 0,
    peakHour,
    peakFootfall,
    weekendRatio: weekdayAvg > 0 ? weekendAvg / weekdayAvg : 1,
  };
}

export function getTrafficTrend(cameras: CameraTrafficRecord[], granularity: Granularity): AggregatedTraffic[] {
  return aggregateTrafficByTime(cameras, granularity);
}

export function getFloorTraffic(shopTraffic: ShopTrafficRecord[], shops: Shop[]): FloorTraffic[] {
  return aggregateFloorTraffic(shopTraffic, shops);
}

export function registerTrafficMetrics(): void {
  metricRegistry.register({
    id: 'footfall',
    name: '进店客流',
    formula: '店内客流相机总人次',
    category: 'traffic',
    unit: '人次',
    description: '统计周期内进入店铺的总人次，按客流相机/探针计数',
    higherIsBetter: true,
    calculator: (shop: ShopMetric) => shop.footfall,
  });

  metricRegistry.register({
    id: 'avg_stay',
    name: '平均停留时长',
    formula: 'Σ(停留时长×人次) / Σ人次',
    category: 'traffic',
    unit: '分钟',
    description: '客流加权平均停留时长，反映店铺吸引力',
    higherIsBetter: true,
    calculator: (shop) => shop.avgStayMinutes,
  });

  metricRegistry.register({
    id: 'footfall_per_sqm',
    name: '客流密度',
    formula: '进店客流 / 建筑面积',
    category: 'traffic',
    unit: '人次/㎡',
    description: '单位面积承载的客流，反映空间利用效率',
    higherIsBetter: true,
    calculator: (shop) => shop.area > 0 ? shop.footfall / shop.area : 0,
  });

  metricRegistry.register({
    id: 'pass_through_rate',
    name: '通行转化率',
    formula: '进店客流 / 楼层总客流（模拟）',
    category: 'conversion',
    unit: '%',
    isPercentage: true,
    description: '路过店铺的客人中实际进入的比例',
    higherIsBetter: true,
    calculator: (shop, cfg) => {
      const floorTrafficBase = shop.floorId.startsWith('F1') ? 15000 : shop.floorId.startsWith('F2') ? 12000 : shop.floorId.startsWith('F3') ? 9000 : shop.floorId.startsWith('F4') ? 10000 : 8000;
      void cfg;
      return floorTrafficBase > 0 ? shop.footfall / floorTrafficBase : 0;
    },
  });
}
