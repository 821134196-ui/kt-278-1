import { AlertRule, AlertResult, AlertContext } from '../alertConfig';
import { ShopMetric } from '../../utils/mockData';
import { AlertConfig } from '../../store/useConfigStore';

export function createLowEfficiencyRule(): AlertRule<{ shops: (ShopMetric & Record<string, number>)[]; config: AlertConfig }> {
  return {
    type: 'low_efficiency',
    evaluate: (ctx, extra) => {
      const { shops, config } = extra;
      if (!config.enableLowEfficiencyAlert) return null;
      const withPq = shops.filter((s) => isFinite(s.坪效) && s.footfall > 0);
      const sorted = [...withPq].sort((a, b) => (b.坪效 as number) - (a.坪效 as number));
      const cutoffIdx = Math.max(1, Math.floor(sorted.length * (1 - config.lowEfficiencyPercentile)));
      const bottomSet = new Set(sorted.slice(cutoffIdx).map((s) => s.shopId));
      const results: AlertResult[] = [];
      withPq.forEach((s) => {
        const pq = s.坪效 as number;
        const belowThreshold = pq < config.lowEfficiencyThreshold;
        const inBottom = bottomSet.has(s.shopId);
        if (belowThreshold || inBottom) {
          results.push({
            id: `low_eff_${s.shopId}`,
            type: 'low_efficiency',
            level: belowThreshold ? 'critical' : 'warning',
            title: `${s.shopName} 坪效偏低`,
            message: belowThreshold
              ? `坪效 ¥${Math.round(pq)}/㎡，低于阈值 ¥${config.lowEfficiencyThreshold}/㎡`
              : `坪效 ¥${Math.round(pq)}/㎡，位于排名后 ${Math.round(config.lowEfficiencyPercentile * 100)}%`,
            shopId: s.shopId,
            floorId: s.floorId,
            metricValue: pq,
            metricName: '坪效',
            threshold: config.lowEfficiencyThreshold,
            createdAt: ctx.today,
            acknowledged: false,
          });
        }
      });
      void ctx;
      return results.length ? results as unknown as AlertResult : null;
    },
  };
}
