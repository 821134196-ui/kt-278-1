import { metricRegistry } from '../metricRegistry';
import { ShopMetric } from '../../utils/mockData';
import { IndicatorConfig } from '../config';

export function calcNetSales(shop: ShopMetric, config: IndicatorConfig): number {
  return config.salesNetOfRefund
    ? shop.salesAmount - shop.refundsAmount
    : shop.salesAmount;
}

export function registerEfficiencyMetrics(): void {
  metricRegistry.register({
    id: 'sales',
    name: '净销售额',
    formula: '销售总额 - 退款额（可配置）',
    category: 'sales',
    unit: '元',
    description: '统计周期内店铺净销售额，是否扣除退款可在指标口径中配置',
    higherIsBetter: true,
    calculator: (shop, cfg) => calcNetSales(shop, cfg),
  });

  metricRegistry.register({
    id: 'order_count',
    name: '成交订单数',
    formula: 'POS订单总数',
    category: 'sales',
    unit: '单',
    description: '统计周期内成交的订单总数',
    higherIsBetter: true,
    calculator: (shop) => shop.orderCount,
  });

  metricRegistry.register({
    id: 'avg_ticket',
    name: '客单价',
    formula: '净销售额 / 成交订单数',
    category: 'sales',
    unit: '元',
    description: '平均每笔订单金额，反映顾客消费能力',
    higherIsBetter: true,
    calculator: (shop, cfg) => shop.orderCount > 0 ? calcNetSales(shop, cfg) / shop.orderCount : 0,
  });

  metricRegistry.register({
    id: '坪效',
    name: '坪效',
    formula: '净销售额 / 建筑面积',
    category: 'efficiency',
    unit: '元/㎡',
    description: '单位面积产出销售额，是衡量经营效率的核心指标',
    higherIsBetter: true,
    calculator: (shop, cfg) => shop.area > 0 ? calcNetSales(shop, cfg) / shop.area : 0,
  });

  metricRegistry.register({
    id: '人效',
    name: '人效',
    formula: '净销售额 / 员工人数',
    category: 'efficiency',
    unit: '元/人',
    description: '每位员工平均产出的销售额，反映人力效率',
    higherIsBetter: true,
    calculator: (shop, cfg) => shop.employees > 0 ? calcNetSales(shop, cfg) / shop.employees : 0,
  });

  metricRegistry.register({
    id: '坪效_monthly',
    name: '月坪效',
    formula: '坪效 × (30 / 统计天数)',
    category: 'efficiency',
    unit: '元/㎡/月',
    description: '折算到月度的坪效，便于与租约中的月租金对比',
    higherIsBetter: true,
    calculator: (shop, cfg) => {
      const periodDays = 30;
      const dailySales = calcNetSales(shop, cfg) / periodDays;
      return shop.area > 0 ? dailySales * 30 / shop.area : 0;
    },
  });
}

export interface CategoryEfficiency {
  category: string;
  shopCount: number;
  totalArea: number;
  totalSales: number;
  avgPinqiao: number;
  avgTicket: number;
  avgRenxiao: number;
}

export function calcCategoryEfficiency(
  shops: (ShopMetric & Record<string, number>)[],
  categories: string[]
): CategoryEfficiency[] {
  return categories.map((cat) => {
    const items = shops.filter((s) => s.category === cat);
    const shopCount = items.length;
    const totalArea = items.reduce((s, i) => s + i.area, 0);
    const totalSales = items.reduce((s, i) => s + (i.sales || 0), 0);
    const avgPinqiao = shopCount > 0 ? items.reduce((s, i) => s + (i.坪效 || 0), 0) / shopCount : 0;
    const avgRenxiao = shopCount > 0 ? items.reduce((s, i) => s + (i.人效 || 0), 0) / shopCount : 0;
    const avgTicket = shopCount > 0 ? items.reduce((s, i) => s + (i.avg_ticket || 0), 0) / shopCount : 0;
    return { category: cat, shopCount, totalArea, totalSales, avgPinqiao, avgTicket, avgRenxiao };
  });
}

export interface RankingItem {
  shopId: string;
  shopName: string;
  floorId: string;
  category: string;
  metricValue: number;
  metricId: string;
  rank: number;
}

export function buildRanking(
  shops: (ShopMetric & Record<string, number>)[],
  metricId: string,
  topN: number = 10,
  order: 'desc' | 'asc' = 'desc'
): RankingItem[] {
  const sorted = [...shops]
    .filter((s) => isFinite(s[metricId] as number) && s.footfall > 0)
    .sort((a, b) => {
      const va = a[metricId] as number;
      const vb = b[metricId] as number;
      return order === 'desc' ? vb - va : va - vb;
    });
  return sorted.slice(0, topN).map((s, idx) => ({
    shopId: s.shopId,
    shopName: s.shopName,
    floorId: s.floorId,
    category: s.category,
    metricValue: s[metricId] as number,
    metricId,
    rank: idx + 1,
  }));
}
