import * as XLSX from 'xlsx';
import { GeneratedReport, ReportSection } from '../reportGenerator';
import { formatDate } from '../../utils/dateUtils';

export function exportReportToExcel(report: GeneratedReport): void {
  const wb = XLSX.utils.book_new();
  const infoWs = XLSX.utils.aoa_to_sheet([
    ['商业综合体经营分析平台'],
    [report.title],
    ['报告周期', report.period],
    ['生成时间', formatDate(report.generatedAt, 'YYYY-MM-DD HH:mm:ss')],
  ]);
  XLSX.utils.book_append_sheet(wb, infoWs, '报告信息');

  report.sections.forEach((section) => {
    const ws = buildSheetFromSection(section);
    if (ws) {
      const name = section.title.slice(0, 31).replace(/[\\/?*\[\]:]/g, '_');
      XLSX.utils.book_append_sheet(wb, ws, name);
    }
  });

  XLSX.writeFile(wb, `${report.title}_${formatDate(new Date(), 'YYYYMMDD')}.xlsx`);
}

function buildSheetFromSection(section: ReportSection): XLSX.WorkSheet | null {
  const data = section.data as unknown;

  if (section.id === 'ranking' && data && typeof data === 'object' && (data as { redList: unknown[] }).redList) {
    const d = data as { redList: Record<string, unknown>[]; blackList: Record<string, unknown>[] };
    const rows: unknown[][] = [];
    rows.push(['红榜（高坪效）']);
    rows.push(['排名', '店铺名称', '楼层', '品类', '坪效(元/㎡)']);
    d.redList.forEach((r, i) => rows.push([i + 1, r.name, r.floor, r.category, r.value]));
    rows.push([]); rows.push(['黑榜（低坪效）']);
    rows.push(['排名', '店铺名称', '楼层', '品类', '坪效(元/㎡)']);
    d.blackList.forEach((r, i) => rows.push([i + 1, r.name, r.floor, r.category, r.value]));
    return XLSX.utils.aoa_to_sheet(rows);
  }

  if (Array.isArray(data) && data.length > 0) {
    if (section.type === 'list') {
      const rows: unknown[][] = [[section.title]];
      data.forEach((item: Record<string, unknown>) => {
        rows.push([`[${item.level || item.type || ''}] ${item.title || item.category || ''}`]);
        rows.push([item.message || item.suggestion || '']);
        rows.push([]);
      });
      return XLSX.utils.aoa_to_sheet(rows);
    }
    const arr = data as Record<string, unknown>[];
    const first = arr[0];
    const keys = Object.keys(first);
    const rows: unknown[][] = [keys.map(fieldLabel)];
    arr.forEach((r) => rows.push(keys.map((k) => r[k])));
    return XLSX.utils.aoa_to_sheet(rows);
  }

  if (section.type === 'chart' && Array.isArray(data)) {
    const arr = data as Record<string, unknown>[];
    if (!arr.length) return null;
    const keys = Object.keys(arr[0]);
    const rows: unknown[][] = [keys.map(fieldLabel)];
    arr.forEach((r) => rows.push(keys.map((k) => r[k])));
    return XLSX.utils.aoa_to_sheet(rows);
  }

  if (section.type === 'kpi') {
    const kpi = data as Record<string, unknown>;
    const rows: unknown[][] = [];
    Object.entries(kpi).forEach(([k, v]) => {
      if (typeof v === 'object' && v !== null) {
        rows.push([fieldLabel(k)]);
        Object.entries(v as Record<string, unknown>).forEach(([k2, v2]) => rows.push([fieldLabel(k2), v2]));
      } else {
        rows.push([fieldLabel(k), v]);
      }
    });
    return XLSX.utils.aoa_to_sheet(rows);
  }

  return null;
}

function fieldLabel(k: string): string {
  const m: Record<string, string> = {
    rank: '排名', name: '店铺名称', floor: '楼层', category: '品类', value: '数值',
    level: '级别', type: '类型', title: '标题', message: '描述', time: '时间', shopId: '店铺编号',
    label: '时段', footfall: '客流', index: '序号', tenant: '租户', endDate: '到期日', monthlyRent: '月租金',
    daysLeft: '剩余天数', status: '状态', zone: '区域', area: '面积(㎡)', suggestion: '招商建议',
    pinqiao: '坪效', avgStay: '平均停留(分)', shopCount: '店铺数', totalArea: '总面积(㎡)',
    avgPinqiao: '平均坪效(元/㎡)', avgTicket: '平均客单价(元)', avgRenxiao: '平均人效(元/人)',
    inCount: '入场人数', outCount: '出场人数', critical: '严重', warning: '警告', info: '提示',
    period: '报告周期', generatedAt: '生成时间', totalFootfall: '总客流(人次)',
    totalSalesAmount: '总销售额(元)', avgConversion: '平均转化率',
    vacancyRate: '空铺率', alertCounts: '告警统计',
  };
  return m[k] || k;
}
