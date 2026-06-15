import { AlertRule, AlertResult, AlertContext } from '../alertConfig';
import { Shop } from '../../utils/mockData';
import { AlertConfig } from '../../store/useConfigStore';

export function createVacancyWarningRule(): AlertRule<{ shops: Shop[]; config: AlertConfig }> {
  return {
    type: 'vacancy',
    evaluate: (ctx, extra) => {
      const { shops, config } = extra;
      if (!config.enableVacancyAlert) return null;
      const results: AlertResult[] = [];
      const vacantShops = shops.filter((s) => s.status === 'vacant');
      const renovShops = shops.filter((s) => s.status === 'renovation');
      vacantShops.forEach((s, idx) => {
        void idx;
        results.push({
          id: `vac_${s.id}`,
          type: 'vacancy',
          level: s.floorId === 'F1' ? 'critical' : 'warning',
          title: `${s.id} 空铺预警`,
          message: `楼层 ${s.floorId} 区域 ${s.zoneId}，面积 ${s.area}㎡，空置期已超过阈值 ${config.vacancyDays} 天`,
          shopId: s.id,
          floorId: s.floorId,
          metricValue: s.area,
          metricName: '空置面积',
          threshold: config.vacancyDays,
          createdAt: ctx.today,
          acknowledged: false,
        });
      });
      renovShops.forEach((s) => {
        results.push({
          id: `ren_${s.id}`,
          type: 'vacancy',
          level: 'info',
          title: `${s.id} 装修中`,
          message: `楼层 ${s.floorId}，面积 ${s.area}㎡，正在装修，暂不计入营业面积`,
          shopId: s.id,
          floorId: s.floorId,
          metricValue: s.area,
          metricName: '装修面积',
          createdAt: ctx.today,
          acknowledged: false,
        });
      });
      void ctx;
      return results.length ? results as unknown as AlertResult : null;
    },
  };
}
