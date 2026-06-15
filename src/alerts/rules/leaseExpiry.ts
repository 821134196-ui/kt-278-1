import { AlertRule, AlertResult, AlertContext } from '../alertConfig';
import { Lease } from '../../utils/mockData';
import { AlertConfig } from '../../store/useConfigStore';
import { parseDate, daysBetween } from '../../utils/dateUtils';

export function createLeaseExpiryRule(): AlertRule<{ leases: Lease[]; shopNames: Record<string, string>; config: AlertConfig }> {
  return {
    type: 'lease_expiry',
    evaluate: (ctx, extra) => {
      const { leases, shopNames, config } = extra;
      if (!config.enableLeaseExpiryAlert) return null;
      const results: AlertResult[] = [];
      leases.forEach((l) => {
        const end = parseDate(l.endDate);
        const daysLeft = daysBetween(ctx.today, end);
        const isExpiring = end >= ctx.today && daysLeft <= config.leaseExpiryDays;
        const isExpired = end < ctx.today;
        if (isExpiring || isExpired) {
          results.push({
            id: `lease_${l.id}`,
            type: 'lease_expiry',
            level: isExpired ? 'critical' : daysLeft <= 15 ? 'critical' : daysLeft <= 30 ? 'warning' : 'info',
            title: `${shopNames[l.shopId] || l.tenantName} 租约${isExpired ? '已到期' : '即将到期'}`,
            message: isExpired
              ? `租约已到期 ${-daysLeft} 天，租户 ${l.tenantName}，请尽快处理续约或启动招商`
              : `还有 ${daysLeft} 天到期（${l.endDate}），租户 ${l.tenantName}，月租金 ¥${l.monthlyRent.toLocaleString()}`,
            shopId: l.shopId,
            metricValue: daysLeft,
            metricName: '距到期天数',
            threshold: config.leaseExpiryDays,
            createdAt: ctx.today,
            acknowledged: false,
          });
        }
      });
      return results.length ? results as unknown as AlertResult : null;
    },
  };
}
