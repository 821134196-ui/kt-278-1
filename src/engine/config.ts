export interface IndicatorConfig {
  salesNetOfRefund: boolean;
  salesDaysPerYear: number;
  areaUnit: 'sqm';
  conversionIncludeWindow: boolean;
  trafficCountMethod: 'in_out' | 'in_only' | 'max_in_out';
  footfallDedupe: boolean;
  avgStayMethod: 'footfall_weighted' | 'simple_mean';
  laborEfficiencyDenominator: 'employees' | 'payroll_cost';
  rankingPercentile: number;
}

export const DEFAULT_INDICATOR_CONFIG: IndicatorConfig = {
  salesNetOfRefund: true,
  salesDaysPerYear: 365,
  areaUnit: 'sqm',
  conversionIncludeWindow: false,
  trafficCountMethod: 'in_only',
  footfallDedupe: true,
  avgStayMethod: 'footfall_weighted',
  laborEfficiencyDenominator: 'employees',
  rankingPercentile: 0.2,
};

export type MetricCategory = 'traffic' | 'sales' | 'efficiency' | 'conversion' | 'lease' | 'composite';
