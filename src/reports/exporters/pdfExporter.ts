import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { GeneratedReport, KpiSummary } from '../reportGenerator';
import { formatNumber, formatCurrency, formatPercent } from '../../utils/formatUtils';
import { formatDate } from '../../utils/dateUtils';

export function exportReportToPDF(report: GeneratedReport): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Mall Analytics', 14, 14);
  doc.setFontSize(12);
  doc.text(report.title, pageWidth - 14, 14, { align: 'right' });
  doc.setFontSize(9);
  doc.setTextColor(200, 200, 200);
  doc.text(`生成时间 ${formatDate(report.generatedAt, 'YYYY-MM-DD HH:mm')} · ${report.period}`, 14, 23);

  doc.setTextColor(0, 0, 0);
  let y = 40;
  let pageNum = 1;
  void pageHeight; void pageNum;

  const summary = report.summary as unknown as KpiSummary & { period: string; generatedAt: string };
  if (summary) {
    y = drawKpiSection(doc, summary, y);
  }

  report.sections.forEach((section) => {
    if (section.id === 'overview') return;
    if (y > 260) { doc.addPage(); y = 20; }
    switch (section.type) {
      case 'table':
        y = drawTableSection(doc, section, y);
        break;
      case 'list':
        y = drawListSection(doc, section, y);
        break;
      case 'chart':
        y = drawChartSection(doc, section, y);
        break;
    }
  });

  const footerY = doc.internal.pageSize.getHeight() - 10;
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text('商业综合体经营分析平台 · 保密文档', pageWidth / 2, footerY, { align: 'center' });

  doc.save(`${report.title}_${formatDate(new Date(), 'YYYYMMDD')}.pdf`);
}

function drawKpiSection(doc: jsPDF, kpi: KpiSummary & { period: string }, y: number): number {
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('核心经营指标', 14, y); y += 8;

  const items = [
    { label: '总客流', value: formatNumber(kpi.totalFootfall) + ' 人次', color: '#0ea5e9' },
    { label: '总销售额', value: formatCurrency(kpi.totalSales), color: '#10b981' },
    { label: '平均坪效', value: formatCurrency(kpi.avgPinqiao) + '/㎡', color: '#f59e0b' },
    { label: '平均转化率', value: formatPercent(kpi.avgConversion), color: '#6366f1' },
    { label: '平均客单价', value: formatCurrency(kpi.avgTicket), color: '#ec4899' },
    { label: '空铺率', value: formatPercent(kpi.vacancyRate), color: '#ef4444' },
  ];
  const cardW = 60, cardH = 22, gap = 2;
  items.forEach((it, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const cx = 14 + col * (cardW + gap);
    const cy = y + row * (cardH + gap);
    doc.setFillColor(245, 247, 250);
    doc.roundedRect(cx, cy, cardW, cardH, 2, 2, 'F');
    doc.setFontSize(8); doc.setTextColor(100, 100, 100);
    doc.setFont('helvetica', 'normal');
    doc.text(it.label, cx + 4, cy + 8);
    doc.setFontSize(12); doc.setFont('helvetica', 'bold');
    doc.setTextColor(parseInt(it.color.slice(1, 3), 16), parseInt(it.color.slice(3, 5), 16), parseInt(it.color.slice(5, 7), 16));
    doc.text(it.value, cx + 4, cy + 17);
  });
  y += Math.ceil(items.length / 3) * (cardH + gap) + 6;

  if (kpi.alertCounts) {
    doc.setFontSize(11); doc.setTextColor(0, 0, 0); doc.setFont('helvetica', 'bold');
    doc.text('告警概览', 14, y); y += 6;
    doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.setTextColor(60, 60, 60);
    doc.text(`严重告警 ${kpi.alertCounts.critical} 条 · 警告 ${kpi.alertCounts.warning} 条 · 提示 ${kpi.alertCounts.info} 条`, 14, y);
    y += 10;
  }
  return y;
}

function drawTableSection(doc: jsPDF, section: { id: string; title: string; type: string; data: unknown }, y: number): number {
  doc.setFontSize(11); doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text(section.title, 14, y); y += 7;
  const data = section.data as Record<string, unknown>;

  if (section.id === 'ranking' && data.redList && data.blackList) {
    y = drawRankingTable(doc, data.redList as [], data.blackList as [], y);
    return y;
  }
  const listArr = Array.isArray(data) ? data : Object.values(data)[0] as [];
  if (!Array.isArray(listArr) || !listArr.length) return y;
  const first = listArr[0] as Record<string, unknown>;
  const keys = Object.keys(first);
  const header = keys.map((k) => fieldLabel(k));
  const body = listArr.map((row: Record<string, unknown>) => keys.map((k) => formatCell(row[k])));
  autoTable(doc, {
    startY: y,
    head: [header],
    body,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });
  return (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
}

function drawRankingTable(doc: jsPDF, red: unknown[], black: unknown[], y: number): number {
  doc.setFontSize(9); doc.setTextColor(16, 185, 129); doc.setFont('helvetica', 'bold');
  doc.text('▲ 红榜 Top 10（高坪效）', 14, y); y += 5;
  autoTable(doc, {
    startY: y,
    head: [['排名', '店铺名称', '楼层', '品类', '坪效(元/㎡)']],
    body: (red as Record<string, unknown>[]).map((r: Record<string, unknown>, i) => [i + 1, String(r.name || ''), String(r.floor || ''), String(r.category || ''), formatNumber(r.value as number)]),
    styles: { fontSize: 8, cellPadding: 1.5 },
    headStyles: { fillColor: [16, 185, 129], textColor: 255, fontSize: 8 },
    alternateRowStyles: { fillColor: [236, 253, 245] },
    margin: { left: 14, right: (doc.internal.pageSize.getWidth() / 2) + 2 },
  });
  const yLeft = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  void yLeft;

  doc.setFontSize(9); doc.setTextColor(239, 68, 68); doc.setFont('helvetica', 'bold');
  const rightX = doc.internal.pageSize.getWidth() / 2 + 4;
  doc.text('▼ 黑榜 Bottom 10（低坪效）', rightX, y); y += 5;
  autoTable(doc, {
    startY: y,
    head: [['排名', '店铺名称', '楼层', '品类', '坪效(元/㎡)']],
    body: (black as Record<string, unknown>[]).map((r: Record<string, unknown>, i) => [i + 1, String(r.name || ''), String(r.floor || ''), String(r.category || ''), formatNumber(r.value as number)]),
    styles: { fontSize: 8, cellPadding: 1.5 },
    headStyles: { fillColor: [239, 68, 68], textColor: 255, fontSize: 8 },
    alternateRowStyles: { fillColor: [254, 242, 242] },
    margin: { left: doc.internal.pageSize.getWidth() / 2 + 4, right: 14 },
  });
  const yRight = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  return Math.max(y, yRight) + 6;
}

function drawListSection(doc: jsPDF, section: { id: string; title: string; type: string; data: unknown }, y: number): number {
  doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.setTextColor(0, 0, 0);
  doc.text(section.title, 14, y); y += 7;
  const items = Array.isArray(section.data) ? section.data : [];
  items.slice(0, 20).forEach((item: Record<string, unknown>) => {
    doc.setFontSize(8);
    doc.setTextColor(80, 80, 80);
    doc.setFont('helvetica', 'bold');
    doc.text(`[${String(item.level || item.type || '')}] ${String(item.title || item.category || '')}`, 14, y);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(50, 50, 50);
    doc.text(String(item.message || item.suggestion || ''), 16, y, { maxWidth: 180 });
    y += 5;
    if (y > 270) { doc.addPage(); y = 20; }
  });
  return y + 4;
}

function drawChartSection(doc: jsPDF, section: { id: string; title: string; type: string; data: unknown }, y: number): number {
  doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.setTextColor(0, 0, 0);
  doc.text(section.title, 14, y); y += 6;
  const data = section.data as { label: string; footfall?: number; inCount?: number; outCount?: number }[];
  if (!data.length) return y;
  const max = Math.max(...data.map((d) => d.footfall || d.inCount || 0), 1);
  const chartW = doc.internal.pageSize.getWidth() - 28;
  const chartH = 45;
  const barW = chartW / data.length - 1;
  data.forEach((d, i) => {
    const v = d.footfall || d.inCount || 0;
    const h = (v / max) * chartH;
    const bx = 14 + i * (barW + 1);
    const by = y + chartH - h;
    doc.setFillColor(14, 165, 233);
    doc.rect(bx, by, Math.max(1, barW), h, 'F');
    if (i % Math.ceil(data.length / 10) === 0) {
      doc.setFontSize(6); doc.setTextColor(120, 120, 120);
      doc.text(d.label, bx, y + chartH + 4, { align: 'center' });
    }
  });
  return y + chartH + 12;
}

function fieldLabel(k: string): string {
  const m: Record<string, string> = {
    rank: '排名', name: '店铺名称', floor: '楼层', category: '品类', value: '数值',
    level: '级别', type: '类型', title: '标题', message: '描述', time: '时间', shopId: '店铺编号',
    label: '时段', footfall: '客流', index: '序号', tenant: '租户', endDate: '到期日', monthlyRent: '月租金',
    daysLeft: '剩余天数', status: '状态', zone: '区域', area: '面积(㎡)', suggestion: '招商建议',
    pinqiao: '坪效', avgStay: '停留(分)', shopCount: '店铺数', totalArea: '总面积', totalSales: '总销售额',
    avgPinqiao: '平均坪效', avgTicket: '平均客单价', avgRenxiao: '平均人效', inCount: '入场', outCount: '出场',
  };
  return m[k] || k;
}

function formatCell(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return formatNumber(v);
  return String(v);
}
