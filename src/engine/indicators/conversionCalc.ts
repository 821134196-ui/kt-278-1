import { metricRegistry } from '../metricRegistry';
import { ShopMetric } from '../../utils/mockData';
import { IndicatorConfig } from '../config';
import { calcNetSales } from './efficiencyCalc';
import { MotionRecord } from '../../utils/mockData';

export function registerConversionMetrics(): void {
  metricRegistry.register({
    id: 'conversion_rate',
    name: '进店转化率',
    formula: '成交订单数 / 进店客流',
    category: 'conversion',
    unit: '%',
    isPercentage: true,
    description: '进入店铺的客人中产生购买行为的比例',
    higherIsBetter: true,
    calculator: (shop) => shop.footfall > 0 ? shop.orderCount / shop.footfall : 0,
  });

  metricRegistry.register({
    id: 'capture_rate',
    name: '提袋率',
    formula: '成交订单数 / 进店客流',
    category: 'conversion',
    unit: '%',
    isPercentage: true,
    description: '产生购买行为的客人占进店客人的比例（同进店转化率，零售业常用）',
    higherIsBetter: true,
    calculator: (shop) => shop.footfall > 0 ? shop.orderCount / shop.footfall : 0,
  });

  metricRegistry.register({
    id: 'spf',
    name: '单客消费额',
    formula: '净销售额 / 进店客流',
    category: 'conversion',
    unit: '元/人',
    description: '平均每位进店客人贡献的销售额（含未购买），综合反映转化与客单',
    higherIsBetter: true,
    calculator: (shop, cfg) => shop.footfall > 0 ? calcNetSales(shop, cfg) / shop.footfall : 0,
  });

  metricRegistry.register({
    id: 'refund_rate',
    name: '退款率',
    formula: '退款额 / 销售总额',
    category: 'composite',
    unit: '%',
    isPercentage: true,
    description: '退款金额占销售总额的比例，越低越好',
    higherIsBetter: false,
    calculator: (shop) => shop.salesAmount > 0 ? shop.refundsAmount / shop.salesAmount : 0,
  });

  metricRegistry.register({
    id: 'composite_score',
    name: '综合健康度评分',
    formula: '0.35×坪效分 + 0.25×客流分 + 0.2×转化分 + 0.2×人效分',
    category: 'composite',
    unit: '分',
    description: '加权平均的综合评分，0-100分，用于整体经营健康度判断',
    higherIsBetter: true,
    calculator: (shop, cfg) => {
      const pinqiaoScore = Math.min(100, ((shop.area > 0 ? calcNetSales(shop, cfg) / shop.area : 0) / 3000) * 100);
      const ffScore = Math.min(100, (shop.footfall / 5000) * 100);
      const convScore = Math.min(100, ((shop.footfall > 0 ? shop.orderCount / shop.footfall : 0) / 0.5) * 100);
      const rxScore = Math.min(100, ((shop.employees > 0 ? calcNetSales(shop, cfg) / shop.employees : 0) / 50000) * 100);
      return 0.35 * pinqiaoScore + 0.25 * ffScore + 0.2 * convScore + 0.2 * rxScore;
    },
  });
}

export interface CrossShopLink {
  from: string;
  to: string;
  count: number;
}

export function buildCrossShopMatrix(motions: MotionRecord[], topN: number = 15): CrossShopLink[] {
  const agg = new Map<string, number>();
  motions.forEach((m) => {
    const key = `${m.fromShopId}|${m.toShopId}`;
    agg.set(key, (agg.get(key) || 0) + m.count);
  });
  return [...agg.entries()]
    .map(([k, v]) => {
      const [from, to] = k.split('|');
      return { from, to, count: v };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, topN);
}

export interface CorrelationHeatCell {
  fromShopName: string;
  toShopName: string;
  count: number;
  normalized: number;
}

export function buildCorrelationHeatmap(
  motions: MotionRecord[],
  shopIds: string[],
  shopNames: Record<string, string>
): CorrelationHeatCell[] {
  const matrix: Record<string, Record<string, number>> = {};
  shopIds.forEach((s1) => {
    matrix[s1] = {};
    shopIds.forEach((s2) => { matrix[s1][s2] = 0; });
  });
  motions.forEach((m) => {
    if (matrix[m.fromShopId]?.[m.toShopId] !== undefined) {
      matrix[m.fromShopId][m.toShopId] += m.count;
    }
  });
  let maxV = 1;
  shopIds.forEach((s1) => shopIds.forEach((s2) => {
    if (matrix[s1][s2] > maxV) maxV = matrix[s1][s2];
  }));
  const result: CorrelationHeatCell[] = [];
  shopIds.forEach((s1) => shopIds.forEach((s2) => {
    result.push({
      fromShopName: shopNames[s1] || s1,
      toShopName: shopNames[s2] || s2,
      count: matrix[s1][s2],
      normalized: maxV > 0 ? matrix[s1][s2] / maxV : 0,
    });
  }));
  return result;
}
