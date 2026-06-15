import { ReportContext, GeneratedReport, ReportSection, buildCommonSections } from './reportGenerator';
import { getTrafficTrend, getFloorTraffic } from '../engine/indicators/trafficStats';
import { calcCategoryEfficiency } from '../engine/indicators/efficiencyCalc';
import { formatDate } from '../utils/dateUtils';

export function buildMonthlyReport(ctx: ReportContext): GeneratedReport {
  const common = buildCommonSections(ctx);
  const trend = getTrafficTrend(ctx.etlResult.cameras, 'day');
  const floorTraffic = getFloorTraffic(ctx.etlResult.shopTraffic, ctx.etlResult.shops);
  const categories = [...new Set(ctx.bundles.map((b) => b.category))];
  const catEff = calcCategoryEfficiency(ctx.bundles, categories);

  const extraSections: ReportSection[] = [
    {
      id: 'traffic_daily',
      title: '月度每日客流趋势',
      type: 'chart',
      data: trend.map((t) => ({ label: t.timeKey.slice(-5), footfall: t.footfall })),
    },
    {
      id: 'floor_dist',
      title: '楼层客流与经营效率',
      type: 'table',
      data: floorTraffic.map((f, i) => ({
        rank: i + 1,
        floor: f.floorName,
        footfall: f.footfall,
        avgStay: f.avgStayMinutes,
        shopCount: f.shopCount,
      })).sort((a, b) => b.footfall - a.footfall),
    },
    {
      id: 'category_eff',
      title: '品类经营效率对比',
      type: 'table',
      data: catEff.map((c) => ({
        category: c.category,
        shopCount: c.shopCount,
        totalArea: c.totalArea,
        totalSales: c.totalSales,
        avgPinqiao: c.avgPinqiao,
        avgTicket: c.avgTicket,
        avgRenxiao: c.avgRenxiao,
      })),
    },
  ];
  return {
    type: 'monthly',
    title: '月度经营报告',
    generatedAt: new Date(),
    period: `${formatDate(ctx.etlResult.dateRange.start)} ~ ${formatDate(ctx.etlResult.dateRange.end)}`,
    sections: [...common, ...extraSections],
    summary: common[0].data as GeneratedReport['summary'],
  };
}
