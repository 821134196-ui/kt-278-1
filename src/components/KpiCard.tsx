import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import clsx from 'clsx';
import { getChangeColor } from '../utils/formatUtils';

interface KpiCardProps {
  title: string;
  value: string | number;
  suffix?: string;
  prefix?: string;
  change?: number;
  changeLabel?: string;
  icon?: React.ReactNode;
  color?: 'emerald' | 'blue' | 'amber' | 'rose' | 'violet' | 'slate';
  subValue?: string;
}

const colorClasses: Record<string, string> = {
  emerald: 'from-emerald-50 to-emerald-100 border-emerald-200 text-emerald-700',
  blue: 'from-blue-50 to-blue-100 border-blue-200 text-blue-700',
  amber: 'from-amber-50 to-amber-100 border-amber-200 text-amber-700',
  rose: 'from-rose-50 to-rose-100 border-rose-200 text-rose-700',
  violet: 'from-violet-50 to-violet-100 border-violet-200 text-violet-700',
  slate: 'from-slate-50 to-slate-100 border-slate-200 text-slate-700',
};

const iconBgClasses: Record<string, string> = {
  emerald: 'bg-emerald-500',
  blue: 'bg-blue-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  violet: 'bg-violet-500',
  slate: 'bg-slate-500',
};

const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  suffix,
  prefix,
  change,
  changeLabel = '环比',
  icon,
  color = 'slate',
  subValue,
}) => {
  const changeColor = getChangeColor(change ?? 0);
  const ChangeIcon = change && change > 0 ? ArrowUpRight : change && change < 0 ? ArrowDownRight : Minus;

  return (
    <div
      className={clsx(
        'rounded-xl p-5 border bg-gradient-to-br shadow-sm',
        colorClasses[color]
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <span className="text-sm font-medium opacity-80">{title}</span>
        {icon && (
          <div className={clsx('w-9 h-9 rounded-lg flex items-center justify-center text-white shadow-sm', iconBgClasses[color])}>
            {icon}
          </div>
        )}
      </div>
      <div className="mb-2">
        <span className="text-3xl font-bold tracking-tight">
          {prefix}
          {value}
          {suffix}
        </span>
      </div>
      <div className="flex items-center justify-between">
        {typeof change === 'number' && (
          <div className={clsx('flex items-center gap-0.5 text-sm font-medium', changeColor)}>
            <ChangeIcon size={14} />
            <span>{change > 0 ? '+' : ''}{change.toFixed(1)}%</span>
            <span className="text-xs opacity-70 ml-1">({changeLabel})</span>
          </div>
        )}
        {subValue && <span className="text-xs opacity-70 ml-auto">{subValue}</span>}
      </div>
    </div>
  );
};

export default KpiCard;
