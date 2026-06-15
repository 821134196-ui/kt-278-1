import { AlertRule, AlertResult, AlertContext } from '../alertConfig';
import { ShopMetric } from '../../utils/mockData';
import { AlertConfig } from '../../store/useConfigStore';

export function createLowTrafficRule(): AlertRule<{ shops: (ShopMetric & Record<string, number>)[]; config: AlertConfig }> {
  return {
    type: 'low_traffic',
    evaluate: (ctx, extra) => {
      const { shops, config } = extra;
      const results: AlertResult[] = [];
      if (!config.enableLowTrafficAlert) return null;

      const floorAvg: Record<string, number> = {};
      const floorCnt: Record<string, number> = {};
      shops.forEach((s) => {
        if (s.footfall <= 0) return;
        floorAvg[s.floorId] = (floorAvg[s.floorId] || 0) + s.footfall;
        floorCnt[s.floorId] = (floorCnt[s.floorId] || 0) + 1;
      });
      Object.keys(floorAvg).forEach((f) => {
        floorAvg[f] = floorCnt[f] > 0 ? floorAvg[f] / floorCnt[f] : 0;
      });

      shops.forEach((s) => {
        if (s.footfall <= 0) return;
        const avg = floorAvg[s.floorId] || 0;
        const belowThreshold = s.footfall < config.lowTrafficThreshold;
        const belowFloorAvg = avg > 0 && s.footfall < avg * 0.4;
        if (belowThreshold || belowFloorAvg) {
          results.push({
            id: `low_traffic_${s.shopId}`,
            type: 'low_traffic',
            level: belowThreshold ? 'critical' : 'warning',
            title: `${s.shopName} 客流偏低`,
            message: belowThreshold
              ? `周期客流 ${Math.round(s.footfall)} 人次，低于阈值 ${config.lowTrafficThreshold} 人次`
              : `周期客流 ${Math.round(s.footfall)} 人次，仅为楼层均值 ${Math.round(avg)} 的 ${Math.round((s.footfall / avg) * 100)}%`,
            shopId: s.shopId,
            floorId: s.floorId,
            metricValue: s.footfall,
            metricName: '进店客流',
            threshold: Math.max(config.lowTrafficThreshold, avg * 0.4),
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
