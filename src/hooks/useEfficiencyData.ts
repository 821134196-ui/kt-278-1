import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { buildRanking, calcCategoryEfficiency, RankingItem, CategoryEfficiency } from '../engine/indicators/efficiencyCalc';
import { ShopMetric } from '../utils/mockData';

type ShopBundle = ShopMetric & Record<string, any>;

export function useShopBundles(): ShopBundle[] {
  const { shopBundles } = useAppStore();
  return shopBundles as ShopBundle[];
}

export function useRedBlackList(metricId: string = '坪效', topN: number = 10): { redList: RankingItem[]; blackList: RankingItem[] } {
  const bundles = useShopBundles();
  return useMemo(() => ({
    redList: buildRanking(bundles, metricId, topN, 'desc'),
    blackList: buildRanking(bundles, metricId, topN, 'asc'),
  }), [bundles, metricId, topN]);
}

export function useCategoryEfficiency(): CategoryEfficiency[] {
  const bundles = useShopBundles();
  return useMemo(() => {
    const cats = [...new Set(bundles.map((b) => b.category))].filter(Boolean);
    return calcCategoryEfficiency(bundles, cats);
  }, [bundles]);
}

export function useFloorEfficiency(): { floorId: string; floorName: string; avgSalesPerSqm: number; avgConversionRate: number; avgTicket: number; totalSales: number; avgFootfall: number; shopCount: number; avgSalesPerSqmMonthly: number }[] {
  const bundles = useShopBundles();
  const { etlResult } = useAppStore();
  return useMemo(() => {
    if (!etlResult) return [];
    const floorMap: Record<string, { sumPq: number; sales: number; ff: number; convSum: number; ticketSum: number; cnt: number; cntConv: number; cntTicket: number; monthlySum: number }> = {};
    bundles.forEach((b) => {
      if (!floorMap[b.floorId]) floorMap[b.floorId] = { sumPq: 0, sales: 0, ff: 0, convSum: 0, ticketSum: 0, cnt: 0, cntConv: 0, cntTicket: 0, monthlySum: 0 };
      const f = floorMap[b.floorId];
      const pq = b.坪效 as number || 0;
      if (isFinite(pq) && pq > 0) { f.sumPq += pq; f.cnt += 1; }
      f.sales += (b.sales as number || 0);
      f.ff += b.footfall || 0;
      const pqMonthly = b.坪效_monthly as number || 0;
      if (isFinite(pqMonthly) && pqMonthly > 0) f.monthlySum += pqMonthly;
      const conv = b.conversion_rate as number;
      if (isFinite(conv) && conv > 0) { f.convSum += conv; f.cntConv += 1; }
      const tk = b.avg_ticket as number;
      if (isFinite(tk) && tk > 0) { f.ticketSum += tk; f.cntTicket += 1; }
    });
    return etlResult.floors.map((fl) => ({
      floorId: fl.id,
      floorName: fl.name,
      avgSalesPerSqm: floorMap[fl.id] && floorMap[fl.id].cnt > 0 ? floorMap[fl.id].sumPq / floorMap[fl.id].cnt : 0,
      avgSalesPerSqmMonthly: floorMap[fl.id] && floorMap[fl.id].cnt > 0 ? floorMap[fl.id].monthlySum / floorMap[fl.id].cnt : 0,
      avgConversionRate: floorMap[fl.id] && floorMap[fl.id].cntConv > 0 ? floorMap[fl.id].convSum / floorMap[fl.id].cntConv : 0,
      avgTicket: floorMap[fl.id] && floorMap[fl.id].cntTicket > 0 ? floorMap[fl.id].ticketSum / floorMap[fl.id].cntTicket : 0,
      totalSales: floorMap[fl.id]?.sales || 0,
      avgFootfall: floorMap[fl.id]?.ff || 0,
      shopCount: floorMap[fl.id]?.cnt || 0,
    }));
  }, [bundles, etlResult]);
}
