import React from 'react';
import { FileDown, Calendar, FileText, Download } from 'lucide-react';
import clsx from 'clsx';
import { ReportType } from '../reports/reportGenerator';

export interface ReportOption {
  type: ReportType;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

interface ReportExportCardProps {
  options?: ReportOption[];
  onExport: (type: ReportType, format: 'pdf' | 'excel') => Promise<void>;
  isExporting?: boolean;
  className?: string;
}

const defaultOptions: ReportOption[] = [
  {
    type: 'daily',
    title: '日报',
    description: '当日经营数据概览、分时客流、销售明细',
    icon: <Calendar size={20} />,
    color: 'from-blue-500 to-cyan-500',
  },
  {
    type: 'weekly',
    title: '周报',
    description: '周度趋势分析、楼层对比、异常诊断',
    icon: <FileText size={20} />,
    color: 'from-violet-500 to-purple-500',
  },
  {
    type: 'monthly',
    title: '月报',
    description: '月度经营总结、品类对比、红黑榜',
    icon: <FileDown size={20} />,
    color: 'from-emerald-500 to-teal-500',
  },
  {
    type: 'leasing',
    title: '招商决策报告',
    description: '租约到期清单、空铺预警、调铺建议',
    icon: <FileText size={20} />,
    color: 'from-amber-500 to-orange-500',
  },
];

const ReportExportCard: React.FC<ReportExportCardProps> = ({
  options = defaultOptions,
  onExport,
  isExporting = false,
  className,
}) => {
  const [activeType, setActiveType] = React.useState<ReportType>('daily');

  return (
    <div className={clsx('grid grid-cols-1 lg:grid-cols-2 gap-4', className)}>
      {options.map((opt) => {
        const isActive = activeType === opt.type;
        return (
          <div
            key={opt.type}
            onClick={() => setActiveType(opt.type)}
            className={clsx(
              'rounded-xl p-5 border-2 cursor-pointer transition-all',
              isActive
                ? 'border-emerald-400 bg-emerald-50/50 shadow-md'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
            )}
          >
            <div className="flex items-start gap-4">
              <div
                className={clsx(
                  'w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center text-white shadow-sm flex-shrink-0',
                  opt.color
                )}
              >
                {opt.icon}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-slate-800">{opt.title}</h4>
                <p className="text-xs text-slate-500 mt-1 mb-3">{opt.description}</p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onExport(opt.type, 'pdf');
                    }}
                    disabled={isExporting}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-rose-500 text-white hover:bg-rose-600 font-medium transition-colors disabled:opacity-50 shadow-sm"
                  >
                    <Download size={12} />
                    PDF
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onExport(opt.type, 'excel');
                    }}
                    disabled={isExporting}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 font-medium transition-colors disabled:opacity-50 shadow-sm"
                  >
                    <Download size={12} />
                    Excel
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ReportExportCard;
