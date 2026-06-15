import { ReportContext, GeneratedReport, ReportSection, buildCommonSections } from './reportGenerator';
import { buildRanking, calcCategoryEfficiency } from '../engine/indicators/efficiencyCalc';
import { parseDate, daysBetween, formatDate } from '../utils/dateUtils';
import { Lease } from '../utils/mockData';

export function buildLeasingReport(ctx: ReportContext): GeneratedReport {
  const common = buildCommonSections(ctx);
  const today = new Date(2026, 5, 15);
  const expiringLeases = ctx.etlResult.leases
    .map((l: Lease) => ({
      shopId: l.shopId,
      tenant: l.tenantName,
      endDate: l.endDate,
      monthlyRent: l.monthlyRent,
      daysLeft: daysBetween(today, parseDate(l.endDate)),
      expired: parseDate(l.endDate) < today,
    }))
    .filter((l) => l.daysLeft <= 180)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const vacant = ctx.etlResult.shops.filter((s) => s.status === 'vacant');
  const categories = [...new Set(ctx.bundles.map((b) => b.category))];
  const catEff = calcCategoryEfficiency(ctx.bundles, categories);
  const catGap = catEff
    .filter((c) => c.avgPinqiao > 2000)
    .map((c) => ({
      category: c.category,
      avgPinqiao: c.avgPinqiao,
      shopCount: c.shopCount,
      suggestion: `建议引入 ${c.category} 品类品牌，坪效表现优秀`,
    }));

  const bottomShops = buildRanking(ctx.bundles, '坪效', 15, 'asc');

  const extraSections: ReportSection[] = [
    {
      id: 'expiring_leases',
      title: '租约到期清单（180天内）',
      type: 'table',
      data: expiringLeases.map((l, i) => ({
        index: i + 1,
        shopId: l.shopId,
        tenant: l.tenant,
        endDate: l.endDate,
        monthlyRent: l.monthlyRent,
        daysLeft: l.daysLeft,
        status: l.expired ? '已到期' : l.daysLeft <= 30 ? '紧急' : l.daysLeft <= 60 ? '关注' : '正常',
      })),
    },
    {
      id: 'vacancy_list',
      title: '空铺清单',
      type: 'table',
      data: vacant.map((s, i) => ({
        index: i + 1,
        shopId: s.id,
        floor: s.floorId,
        zone: s.zoneId,
        area: s.area,
        category: s.category,
        suggestion: `建议引入${s.category || '同楼层主流'}品牌`,
      })),
    },
    {
      id: 'category_gap',
      title: '招商建议 · 高坪效品类缺口',
      type: 'list',
      data: catGap,
    },
    {
      id: 'adjustment_suggestion',
      title: '调铺建议 · 低坪效店铺',
      type: 'table',
      data: bottomShops.filter((r) => r.metricValue < 500).map((r, i) => ({
        rank: i + 1,
        shopId: r.shopId,
        name: r.shopName,
        floor: r.floorId,
        pinqiao: r.metricValue,
        suggestion: r.metricValue < 200 ? '建议解约或调铺' : '与租户沟通提升方案',
      })),
    },
  ];

  return {
    type: 'leasing',
    title: '招商决策报告',
    generatedAt: new Date(),
    period: `${formatDate(ctx.etlResult.dateRange.start)} ~ ${formatDate(ctx.etlResult.dateRange.end)}`,
    sections: [...common, ...extraSections],
    summary: common[0].data as GeneratedReport['summary'],
  };
}
