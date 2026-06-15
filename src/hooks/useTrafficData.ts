import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Granularity } from '../utils/dateUtils';
import {
  calcTrafficSummary, getTrafficTrend, getFloorTraffic, TrafficSummary
} from '../engine/indicators/trafficStats';
import { AggregatedTraffic, FloorTraffic } from '../utils/mockData';
import { buildCrossShopMatrix, CrossShopLink, buildCorrelationHeatmap, CorrelationHeatCell } from '../engine/indicators/conversionCalc';
import { usePeriodDays } from '../store/useAppStore';

export function useTrafficSummary(): TrafficSummary | null {
  const { etlResult } = useAppStore();
  const periodDays = usePeriodDays();
  return useMemo(() => {
    if (!etlResult) return null;
    return calcTrafficSummary(etlResult.cameras, periodDays);
  }, [etlResult, periodDays]);
}

export function useTrafficTrend(granularity: Granularity): AggregatedTraffic[] {
  const { etlResult } = useAppStore();
  return useMemo(() => {
    if (!etlResult) return [];
    return getTrafficTrend(etlResult.cameras, granularity);
  }, [etlResult, granularity]);
}

export function useFloorTraffic(): FloorTraffic[] {
  const { etlResult } = useAppStore();
  return useMemo(() => {
    if (!etlResult) return [];
    return getFloorTraffic(etlResult.shopTraffic, etlResult.shops);
  }, [etlResult]);
}

export function useCrossShopLinks(topN: number = 15): CrossShopLink[] {
  const { etlResult } = useAppStore();
  return useMemo(() => {
    if (!etlResult) return [];
    return buildCrossShopMatrix(etlResult.motions, topN);
  }, [etlResult, topN]);
}

export function useCorrelationHeatmap(): CorrelationHeatCell[] {
  const { etlResult } = useAppStore();
  return useMemo(() => {
    if (!etlResult) return [];
    const names: Record<string, string> = {};
    etlResult.shops.forEach((s) => { names[s.id] = s.name; });
    const selectedShopIds = etlResult.shops.slice(0, 10).map(s => s.id);
    return buildCorrelationHeatmap(etlResult.motions, selectedShopIds, names);
  }, [etlResult]);
}
