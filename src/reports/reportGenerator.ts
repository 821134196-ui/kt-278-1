import { ShopMetric } from '../utils/mockData';
import { ETLResult } from '../etl/types';
import { AlertResult, TYPE_LABEL, LEVEL_LABEL } from '../alerts/alertConfig';
import { buildRanking } from '../engine/indicators/efficiencyCalc';
import { calcTrafficSummary } from '../engine/indicators/trafficStats';
import { countAlertsByLevel } from '../alerts/alertEngine';
import { daysBetween, formatDate } from '../utils/dateUtils';

export interface KpiSummary {
  totalFootfall: number;
  totalSales: number;
  avgPinqiao: number;
  avgConversion: number;
  avgTicket: number;
  vacancyRate: number;
  alertCounts: { critical: number; warning: number; info: number };
}

export function buildKpiSummary(
  etlResult: ETLResult,
  bundles: (ShopMetric & Record<string, number>)[],
  alerts: AlertResult[]
): KpiSummary {
  const ts = calcTrafficSummary(etlResult.cameras, Math.max(1, daysBetween(etlResult.dateRange.start, etlResult.dateRange.end) + 1));
  const activeBundles = bundles.filter((b) => b.footfall > 0);
  const totalSales = activeBundles.reduce((s, b) => s + (b.sales as number || 0), 0);
  const totalArea = activeBundles.reduce((s, b) => s + b.area, 0);
  const avgPq = totalArea > 0 ? totalSales / totalArea : 0;
  const avgConv = activeBundles.length > 0
    ? activeBundles.reduce((s, b) => s + (b.conversion_rate as number || 0), 0) / activeBundles.length
    : 0;
  const avgTk = activeBundles.length > 0
    ? activeBundles.reduce((s, b) => s + (b.avg_ticket as number || 0), 0) / activeBundles.length
    : 0;
  const totalShops = etlResult.shops.length;
  const vacant = etlResult.shops.filter((s) => s.status === 'vacant').length;
  return {
    totalFootfall: ts.totalFootfall,
    totalSales,
    avgPinqiao: avgPq,
    avgConversion: avgConv,
    avgTicket: avgTk,
    vacancyRate: totalShops > 0 ? vacant / totalShops : 0,
    alertCounts: countAlertsByLevel(alerts),
  };
}

export type ReportType = 'daily' | 'weekly' | 'monthly' | 'leasing';

export interface ReportSection {
  id: string;
  title: string;
  type: 'text' | 'kpi' | 'table' | 'list' | 'chart';
  data: unknown;
}

export interface GeneratedReport {
  type: ReportType;
  title: string;
  generatedAt: Date;
  period: string;
  sections: ReportSection[];
  summary: KpiSummary;
}

export interface ReportContext {
  type: ReportType;
  etlResult: ETLResult;
  bundles: (ShopMetric & Record<string, number>)[];
  alerts: AlertResult[];
}

export function buildCommonSections(ctx: ReportContext): ReportSection[] {
  const kpi = buildKpiSummary(ctx.etlResult, ctx.bundles, ctx.alerts);
  const sections: ReportSection[] = [];
  const { start, end } = ctx.etlResult.dateRange;
  sections.push({
    id: 'overview',
    title: '经营总览',
    type: 'kpi',
    data: {
      ...kpi,
      period: `${formatDate(start)} ~ ${formatDate(end)}`,
      generatedAt: formatDate(new Date(), 'YYYY-MM-DD HH:mm'),
    },
  });

  const topRed = buildRanking(ctx.bundles, '坪效', 10, 'desc');
  const topBlack = buildRanking(ctx.bundles, '坪效', 10, 'asc');
  sections.push({
    id: 'ranking',
    title: '坪效排名 · 红黑榜',
    type: 'table',
    data: {
      redList: topRed.map((r, i) => ({ rank: i + 1, name: r.shopName, floor: r.floorId, category: r.category, value: r.metricValue })),
      blackList: topBlack.map((r, i) => ({ rank: i + 1, name: r.shopName, floor: r.floorId, category: r.category, value: r.metricValue })),
    },
  });

  sections.push({
    id: 'alerts',
    title: '风险告警',
    type: 'list',
    data: ctx.alerts.slice(0, 50).map((a) => ({
      level: LEVEL_LABEL[a.level],
      type: TYPE_LABEL[a.type],
      title: a.title,
      message: a.message,
      shopId: a.shopId || '',
      time: formatDate(a.createdAt, 'YYYY-MM-DD'),
    })),
  });

  return sections;
}
