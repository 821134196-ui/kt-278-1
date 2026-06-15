import { ReportContext, GeneratedReport, ReportSection, buildCommonSections } from './reportGenerator';
import { getTrafficTrend } from '../engine/indicators/trafficStats';
import { getFloorTraffic } from '../engine/indicators/trafficStats';
import { formatDate } from '../utils/dateUtils';

export function buildWeeklyReport(ctx: ReportContext): GeneratedReport {
  const common = buildCommonSections(ctx);
  const trend = getTrafficTrend(ctx.etlResult.cameras, 'day');
  const floorTraffic = getFloorTraffic(ctx.etlResult.shopTraffic, ctx.etlResult.shops);
  const extraSections: ReportSection[] = [
    {
      id: 'traffic_daily',
      title: '周内每日客流趋势',
      type: 'chart',
      data: trend.map((t) => ({ label: t.timeKey.slice(-5), footfall: t.footfall, inCount: t.inCount, outCount: t.outCount })),
    },
    {
      id: 'floor_dist',
      title: '楼层客流分布',
      type: 'table',
      data: floorTraffic.map((f, i) => ({
        rank: i + 1,
        floor: f.floorName,
        footfall: f.footfall,
        avgStay: f.avgStayMinutes,
        shopCount: f.shopCount,
      })).sort((a, b) => b.footfall - a.footfall),
    },
  ];
  return {
    type: 'weekly',
    title: '每周经营报告',
    generatedAt: new Date(),
    period: `${formatDate(ctx.etlResult.dateRange.start)} ~ ${formatDate(ctx.etlResult.dateRange.end)}`,
    sections: [...common, ...extraSections],
    summary: common[0].data as GeneratedReport['summary'],
  };
}
