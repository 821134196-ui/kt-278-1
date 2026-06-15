import React, { useState } from 'react';
import { FileBarChart, Download, FileText, Clock, CheckCircle, AlertTriangle, Calendar, FileDown } from 'lucide-react';
import ReportExportCard from '../components/ReportExportCard';
import KpiCard from '../components/KpiCard';
import MetricTrendChart from '../components/MetricTrendChart';
import RankingList from '../components/RankingList';
import DataTable from '../components/DataTable';
import { Column } from '../components/DataTable';
import { useBuildReport, useReportActions } from '../hooks/useReport';
import { useRedBlackList } from '../hooks/useEfficiencyData';
import { useAlerts } from '../hooks/useAlerts';
import { ReportType } from '../reports/reportGenerator';
import { formatDate } from '../utils/dateUtils';
import { formatNumber, formatCurrency } from '../utils/formatUtils';
import clsx from 'clsx';

type ExportFormat = 'pdf' | 'excel';

const ReportCenter: React.FC = () => {
  const [selectedType, setSelectedType] = useState<ReportType>('daily');
  const [exportingType, setExportingType] = useState<ReportType | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const report = useBuildReport(selectedType);
  const dailyReport = useBuildReport('daily');
  const weeklyReport = useBuildReport('weekly');
  const monthlyReport = useBuildReport('monthly');
  const leasingReport = useBuildReport('leasing');
  const { exportPDF, exportExcel } = useReportActions();
  const { redList, blackList } = useRedBlackList('坪效', 10);
  const { alerts } = useAlerts();

  const reportMap: Record<ReportType, ReturnType<typeof useBuildReport>> = {
    daily: dailyReport,
    weekly: weeklyReport,
    monthly: monthlyReport,
    leasing: leasingReport,
  };

  const handleExport = async (type: ReportType, format: ExportFormat) => {
    const r = reportMap[type];
    if (!r) return;
    setExportingType(type);
    try {
      if (format === 'pdf') {
        exportPDF(r);
      } else {
        exportExcel(r);
      }
      setToast({ msg: `${typeLabels[type]} ${format.toUpperCase()} 导出成功！`, type: 'success' });
    } catch (e) {
      setToast({ msg: `导出失败: ${(e as Error).message}`, type: 'error' });
    } finally {
      setExportingType(null);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const historyColumns: Column<any>[] = [
    {
      key: 'type',
      title: '报告类型',
      render: (v) => (
        <span className={clsx(
          'px-2 py-0.5 rounded text-xs font-medium',
          v === '日报' && 'bg-blue-100 text-blue-700',
          v === '周报' && 'bg-violet-100 text-violet-700',
          v === '月报' && 'bg-emerald-100 text-emerald-700',
          v === '招商报告' && 'bg-amber-100 text-amber-700'
        )}>{v}</span>
      ),
    },
    { key: 'period', title: '报告周期', sortable: true },
    { key: 'generatedAt', title: '生成时间', sortable: true },
    { key: 'operator', title: '操作人' },
    {
      key: 'status',
      title: '状态',
      render: () => <span className="flex items-center gap-1 text-emerald-600 text-xs font-medium"><CheckCircle size={12} />已生成</span>,
    },
    {
      key: 'actions',
      title: '操作',
      align: 'right',
      render: () => (
        <div className="flex items-center justify-end gap-1">
          <button className="p-1 rounded hover:bg-rose-50 text-rose-600" title="下载 PDF">
            <Download size={14} />
          </button>
          <button className="p-1 rounded hover:bg-emerald-50 text-emerald-600" title="下载 Excel">
            <FileDown size={14} />
          </button>
        </div>
      ),
    },
  ];

  const today = new Date();
  const historyData = [
    { id: 1, type: '日报', period: `${formatDate(today)}`, generatedAt: '今天 08:00', operator: '系统自动' },
    { id: 2, type: '日报', period: formatDate(new Date(today.getTime() - 86400000)), generatedAt: '昨天 08:00', operator: '系统自动' },
    { id: 3, type: '周报', period: 'W12 (3/17-3/23)', generatedAt: '3/24 09:00', operator: '运营-张经理' },
    { id: 4, type: '月报', period: '2025年2月', generatedAt: '3/1 10:00', operator: '运营-张经理' },
    { id: 5, type: '招商报告', period: 'Q1 2025', generatedAt: '3/25 14:30', operator: '招商-李总监' },
    { id: 6, type: '日报', period: formatDate(new Date(today.getTime() - 86400000 * 2)), generatedAt: '前天 08:00', operator: '系统自动' },
  ];

  const kpiSection = report?.sections.find(s => s.type === 'kpi');
  const kpiData = kpiSection?.data as Record<string, any>;

  const alertCount = alerts.length;
  const leaseAlertCount = alerts.filter(a => a.type === 'lease_expiry').length;
  const vacancyCount = alerts.filter(a => a.type === 'vacancy').length;

  const typeLabels: Record<ReportType, string> = {
    daily: '日报',
    weekly: '周报',
    monthly: '月报',
    leasing: '招商决策报告',
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <FileBarChart size={24} className="text-blue-500" />
            报表中心
          </h1>
          <p className="text-sm text-slate-500 mt-1">日/周/月经营报告、招商决策报告，支持 PDF / Excel 导出</p>
        </div>
      </div>

      {toast && (
        <div className={clsx(
          'fixed top-6 right-6 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium flex items-center gap-2',
          toast.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
        )}>
          {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
          {toast.msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="报告类型"
          value="4"
          icon={<FileText size={16} />}
          color="blue"
          subValue="日/周/月/招商"
        />
        <KpiCard
          title="本期告警"
          value={alertCount}
          icon={<AlertTriangle size={16} />}
          color={alertCount > 10 ? 'rose' : 'amber'}
          subValue="需关注事项"
        />
        <KpiCard
          title="租约到期"
          value={leaseAlertCount}
          icon={<Calendar size={16} />}
          color="violet"
          subValue="60天内到期"
        />
        <KpiCard
          title="空铺/装修"
          value={vacancyCount}
          icon={<Clock size={16} />}
          color="slate"
          subValue="需招商跟进"
        />
      </div>

      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-3 flex items-center gap-2">
          <Download size={18} />
          报告导出
        </h2>
        <ReportExportCard onExport={handleExport} isExporting={exportingType !== null} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
              <FileText size={18} className="text-violet-500" />
              {typeLabels[selectedType]}预览
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              数据截止: {formatDate(new Date())} · 共 {(report?.sections || []).length} 个章节
            </p>
          </div>
          <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
            {(['daily', 'weekly', 'monthly', 'leasing'] as ReportType[]).map(t => (
              <button
                key={t}
                onClick={() => setSelectedType(t)}
                className={clsx(
                  'px-3 py-1.5 rounded-md text-xs font-medium transition-all',
                  selectedType === t ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                )}
              >
                {typeLabels[t]}
              </button>
            ))}
          </div>
        </div>

        {kpiData && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
            {Object.entries(kpiData).slice(0, 6).map(([k, v]) => {
              const entry = v as any;
              return (
                <div key={k} className="p-3 rounded-lg bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-200">
                  <p className="text-[11px] text-slate-500 mb-1">{entry.label || k}</p>
                  <p className="text-lg font-bold text-slate-800">{entry.displayValue || entry.value || '-'}</p>
                  {typeof entry.change === 'number' && (
                    <p className={clsx('text-[11px] mt-0.5', entry.change > 0 ? 'text-emerald-600' : entry.change < 0 ? 'text-rose-600' : 'text-slate-400')}>
                      {entry.change > 0 ? '↑' : entry.change < 0 ? '↓' : '→'} {Math.abs(entry.change).toFixed(1)}% 环比
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2">
            {selectedType === 'daily' && (
              <MetricTrendChart
                title="分时客流趋势"
                subtitle="今日各时段进店客流"
                data={Array.from({ length: 14 }, (_, i) => ({
                  time: `${i + 8}:00`,
                  客流: Math.round((800 + Math.sin(i / 2) * 400 + (i > 4 && i < 9 ? 600 : 0) + (i > 10 ? 200 : 0)) * (0.8 + Math.random() * 0.4)),
                }))}
                series={[{ key: '客流', name: '客流', color: '#10b981' }]}
                xKey="time"
                chartType="area"
                height={260}
              />
            )}
            {selectedType === 'weekly' && (
              <MetricTrendChart
                title="本周每日客流销售趋势"
                data={['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map((d, i) => ({
                  day: d,
                  客流: 18000 + Math.round(Math.sin(i) * 3000 + (i >= 5 ? 8000 : 0)),
                  销售额: 280 + Math.round(Math.sin(i + 0.5) * 50 + (i >= 5 ? 120 : 0)),
                }))}
                series={[
                  { key: '客流', name: '客流', color: '#10b981', type: 'area' },
                  { key: '销售额', name: '销售额(万)', color: '#3b82f6', type: 'line', yAxisId: 'right' },
                ]}
                xKey="day"
                chartType="composed"
                height={260}
              />
            )}
            {selectedType === 'monthly' && (
              <MetricTrendChart
                title="本月每日销售走势"
                data={Array.from({ length: 30 }, (_, i) => ({
                  day: `${i + 1}日`,
                  销售额: Math.round(260 + Math.sin(i / 3) * 60 + (i % 7 >= 5 ? 90 : 0)),
                  客流万: Math.round(1.8 + Math.sin(i / 4) * 0.4 + (i % 7 >= 5 ? 0.8 : 0)),
                }))}
                series={[
                  { key: '销售额', name: '销售额(万)', color: '#8b5cf6', type: 'bar' },
                  { key: '客流万', name: '客流(万)', color: '#f59e0b', type: 'line', yAxisId: 'right' },
                ]}
                xKey="day"
                chartType="composed"
                height={260}
              />
            )}
            {selectedType === 'leasing' && (
              <div className="bg-slate-50 rounded-lg p-5 border border-slate-200" style={{ height: 260 }}>
                <h4 className="font-semibold text-slate-800 mb-3">招商决策要点</h4>
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 w-2 h-2 rounded-full bg-rose-500 flex-shrink-0" />
                    <p className="text-slate-700"><b>租约风险:</b> {leaseAlertCount} 家店铺 60 天内租约到期，建议提前 30 天启动续约谈判。</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
                    <p className="text-slate-700"><b>空铺招商:</b> {vacancyCount} 个空铺待出租，优先考虑 F1 层快时尚及美妆品类填补。</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                    <p className="text-slate-700"><b>调铺建议:</b> 黑榜中 B1 层餐饮区有 2 家坪效低于 3000 元/㎡/月，建议评估替换。</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
                    <p className="text-slate-700"><b>扩店机会:</b> 红榜 TOP3 品牌表现超预期，可洽谈扩租或楼层升级。</p>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="space-y-4">
            <RankingList title="坪效红榜 TOP10" type="black" items={blackList} />
          </div>
        </div>
      </div>

      <DataTable
        title="历史报告"
        subtitle="最近生成的报告记录"
        columns={historyColumns}
        data={historyData}
        rowKey="id"
      />
    </div>
  );
};

export default ReportCenter;
