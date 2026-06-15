import { AlertResult, AlertContext } from './alertConfig';
import { createLowTrafficRule } from './rules/lowTraffic';
import { createLowEfficiencyRule } from './rules/lowEfficiency';
import { createLeaseExpiryRule } from './rules/leaseExpiry';
import { createVacancyWarningRule } from './rules/vacancyWarning';
import { ETLResult } from '../etl/types';
import { AlertConfig } from '../store/useConfigStore';
import { ShopMetric } from '../utils/mockData';

export interface AlertEngineInput {
  etlResult: ETLResult;
  shopBundles: (ShopMetric & Record<string, number>)[];
  alertConfig: AlertConfig;
  today: Date;
  periodDays: number;
}

export function runAlertEngine(input: AlertEngineInput): AlertResult[] {
  const { etlResult, shopBundles, alertConfig, today, periodDays } = input;
  const ctx: AlertContext = { today, periodDays };
  const all: AlertResult[] = [];

  const lowTrafficResult = createLowTrafficRule().evaluate(ctx, { shops: shopBundles, config: alertConfig });
  const lowEffResult = createLowEfficiencyRule().evaluate(ctx, { shops: shopBundles, config: alertConfig });
  const shopNames: Record<string, string> = {};
  etlResult.shops.forEach((s) => { shopNames[s.id] = s.name; });
  const leaseResult = createLeaseExpiryRule().evaluate(ctx, { leases: etlResult.leases, shopNames, config: alertConfig });
  const vacResult = createVacancyWarningRule().evaluate(ctx, { shops: etlResult.shops, config: alertConfig });

  [lowTrafficResult, lowEffResult, leaseResult, vacResult].forEach((r) => {
    if (r) {
      if (Array.isArray(r)) all.push(...r);
      else all.push(r);
    }
  });

  shopBundles.forEach((s) => {
    if (s.footfall > 0) {
      const cr = s.conversion_rate as number;
      if (cr < 0.04 && s.category !== '教育培训') {
        all.push({
          id: `low_conv_${s.shopId}`,
          type: 'low_conversion',
          level: 'warning',
          title: `${s.shopName} 转化率偏低`,
          message: `进店转化率 ${(cr * 100).toFixed(1)}%，低于行业参考 4%`,
          shopId: s.shopId,
          floorId: s.floorId,
          metricValue: cr,
          metricName: '进店转化率',
          threshold: 0.04,
          createdAt: today,
          acknowledged: false,
        });
      }
      const rr = s.refund_rate as number;
      if (rr > 0.05) {
        all.push({
          id: `high_refund_${s.shopId}`,
          type: 'high_refund',
          level: 'info',
          title: `${s.shopName} 退款率偏高`,
          message: `退款率 ${(rr * 100).toFixed(1)}%，高于阈值 5%`,
          shopId: s.shopId,
          floorId: s.floorId,
          metricValue: rr,
          metricName: '退款率',
          threshold: 0.05,
          createdAt: today,
          acknowledged: false,
        });
      }
    }
  });

  return all.sort((a, b) => {
    const levelOrder = { critical: 0, warning: 1, info: 2 };
    return levelOrder[a.level] - levelOrder[b.level] || b.createdAt.getTime() - a.createdAt.getTime();
  });
}

export function countAlertsByLevel(alerts: AlertResult[]): { critical: number; warning: number; info: number } {
  return alerts.reduce((acc, a) => {
    acc[a.level] += 1;
    return acc;
  }, { critical: 0, warning: 0, info: 0 });
}
