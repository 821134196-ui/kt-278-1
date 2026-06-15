import { create } from 'zustand';
import { ETLResult, FetchParams, PipelineStatus } from '../etl/types';
import { etlPipeline } from '../etl/etlPipeline';
import { DEFAULT_INDICATOR_CONFIG, IndicatorConfig } from '../engine/config';
import { registerTrafficMetrics } from '../engine/indicators/trafficStats';
import { registerEfficiencyMetrics } from '../engine/indicators/efficiencyCalc';
import { registerConversionMetrics } from '../engine/indicators/conversionCalc';
import { createShopMetricBundle } from '../engine/metricRegistry';
import { aggregateShopMetrics, ShopMetric, getDefaultDateRange } from '../utils/mockData';
import { daysBetween } from '../utils/dateUtils';

let metricsRegistered = false;
function ensureMetricsRegistered() {
  if (!metricsRegistered) {
    registerTrafficMetrics();
    registerEfficiencyMetrics();
    registerConversionMetrics();
    metricsRegistered = true;
  }
}

interface AppState {
  etlResult: ETLResult | null;
  pipelineStatus: PipelineStatus;
  error: string | null;
  dateRange: { start: Date; end: Date };
  indicatorConfig: IndicatorConfig;
  shopBundles: (ShopMetric & Record<string, any>)[];
  runPipeline: (params?: Partial<FetchParams>) => Promise<void>;
  setDateRange: (start: Date, end: Date) => void;
  updateIndicatorConfig: (patch: Partial<IndicatorConfig>) => void;
  computeShopBundles: () => void;
}

const defaultRange = getDefaultDateRange();

export const useAppStore = create<AppState>((set, get) => ({
  etlResult: null,
  pipelineStatus: 'idle',
  error: null,
  dateRange: defaultRange,
  indicatorConfig: { ...DEFAULT_INDICATOR_CONFIG },
  shopBundles: [],

  runPipeline: async (params?: Partial<FetchParams>) => {
    ensureMetricsRegistered();
    set({ pipelineStatus: 'loading', error: null });
    const state = get();
    const start = params?.startDate || state.dateRange.start;
    const end = params?.endDate || state.dateRange.end;
    const { result, status } = await etlPipeline.run({ startDate: start, endDate: end });
    if (status === 'error') {
      set({ pipelineStatus: 'error', error: '数据加载失败，请稍后重试', etlResult: result });
    } else {
      set({ etlResult: result, pipelineStatus: status });
      get().computeShopBundles();
    }
  },

  setDateRange: (start, end) => set({ dateRange: { start, end } }),

  updateIndicatorConfig: (patch) => {
    set((s) => ({ indicatorConfig: { ...s.indicatorConfig, ...patch } }));
    get().computeShopBundles();
  },

  computeShopBundles: () => {
    const state = get();
    if (!state.etlResult) return;
    const { shopTraffic, posRecords, shops } = state.etlResult;
    const base = aggregateShopMetrics(shopTraffic, posRecords, shops);
    const bundles = base.map((s) => createShopMetricBundle(s, state.indicatorConfig));
    set({ shopBundles: bundles });
  },
}));

export function usePeriodDays(): number {
  const { dateRange } = useAppStore();
  return Math.max(1, daysBetween(dateRange.start, dateRange.end) + 1);
}
