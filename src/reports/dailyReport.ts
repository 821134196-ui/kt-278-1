import { ReportContext, GeneratedReport, ReportSection, buildCommonSections } from './reportGenerator';
import { getTrafficTrend } from '../engine/indicators/trafficStats';
import { formatDate } from '../utils/dateUtils';

export function buildDailyReport(ctx: ReportContext): GeneratedReport {
  const common = buildCommonSections(ctx);
  const trend = getTrafficTrend(ctx.etlResult.cameras, 'hour');
  const extraSections: ReportSection[] = [
    {
      id: 'traffic_hourly',
      title: '分时客流趋势',
      type: 'chart',
      data: trend.map((t) => ({ label: t.timeKey.slice(-5), inCount: t.inCount, outCount: t.outCount, footfall: t.footfall })),
    },
  ];
  return {
    type: 'daily',
    title: '每日经营报告',
    generatedAt: new Date(),
    period: formatDate(ctx.etlResult.dateRange.end),
    sections: [...common, ...extraSections],
    summary: common[0].data as GeneratedReport['summary'],
  };
}
