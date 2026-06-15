import React from 'react';
import { TrendingUp, TrendingDown, Award } from 'lucide-react';
import clsx from 'clsx';
import { formatNumber, formatCurrency } from '../utils/formatUtils';

export interface RankingItem {
  id: string;
  name: string;
  value: number | string;
  displayValue?: string;
  change?: number;
  category?: string;
  subText?: string;
}

interface RankingListProps {
  title: string;
  items: any[];
  type?: 'red' | 'black';
  maxItems?: number;
  valueLabel?: string;
  onItemClick?: (item: any) => void;
  className?: string;
}

function normalizeItem(raw: any): RankingItem {
  if (raw === null || raw === undefined) return { id: '', name: '', value: 0 };
  if ('shopId' in raw) {
    const mv = typeof raw.metricValue === 'number' && raw.metricValue > 1000
      ? formatNumber(Math.round(raw.metricValue))
      : formatCurrency(raw.metricValue || 0);
    return {
      id: raw.shopId || raw.id || '',
      name: raw.shopName || raw.name || '',
      value: raw.metricValue ?? 0,
      displayValue: raw.displayValue || mv,
      change: raw.change,
      category: raw.category,
      subText: raw.floorId || raw.rank ? `#${raw.rank} · ${raw.floorId || ''}` : undefined,
    };
  }
  return raw as RankingItem;
}

const RankingList: React.FC<RankingListProps> = ({
  title,
  items,
  type = 'black',
  maxItems = 10,
  valueLabel = '坪效',
  onItemClick,
  className,
}) => {
  const displayItems = items.slice(0, maxItems).map(normalizeItem);

  const headerBg = type === 'black' ? 'bg-gradient-to-r from-emerald-500 to-teal-600' : 'bg-gradient-to-r from-rose-500 to-red-600';
  const rankColors = type === 'black'
    ? ['bg-amber-400 text-white', 'bg-slate-300 text-slate-700', 'bg-orange-400 text-white']
    : ['bg-rose-500 text-white', 'bg-rose-400 text-white', 'bg-rose-300 text-white'];

  return (
    <div className={clsx('bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden', className)}>
      <div className={clsx('px-5 py-3 flex items-center justify-between', headerBg)}>
        <div className="flex items-center gap-2 text-white">
          {type === 'black' ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
          <h3 className="font-semibold text-sm">{title}</h3>
        </div>
        <div className="flex items-center gap-1">
          <Award size={14} className="text-white/80" />
          <span className="text-xs text-white/80">TOP {displayItems.length}</span>
        </div>
      </div>
      <div className="divide-y divide-slate-100">
        {displayItems.map((item, idx) => (
          <div
            key={item.id}
            onClick={() => onItemClick?.(item)}
            className={clsx(
              'px-5 py-3 flex items-center gap-3 transition-colors',
              onItemClick ? 'cursor-pointer hover:bg-slate-50' : ''
            )}
          >
            <div
              className={clsx(
                'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0',
                idx < 3 ? rankColors[idx] : 'bg-slate-100 text-slate-500'
              )}
            >
              {idx + 1}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-slate-800 truncate">{item.name}</p>
                {item.category && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 flex-shrink-0">
                    {item.category}
                  </span>
                )}
              </div>
              {item.subText && <p className="text-xs text-slate-400 mt-0.5">{item.subText}</p>}
            </div>
            <div className="text-right flex-shrink-0">
              <p className={clsx('text-sm font-semibold', type === 'black' ? 'text-emerald-600' : 'text-rose-600')}>
                {item.displayValue ?? item.value}
              </p>
              {typeof item.change === 'number' && (
                <p className={clsx(
                  'text-xs mt-0.5',
                  item.change > 0 ? 'text-emerald-500' : item.change < 0 ? 'text-rose-500' : 'text-slate-400'
                )}>
                  {item.change > 0 ? '↑' : item.change < 0 ? '↓' : '→'} {Math.abs(item.change).toFixed(1)}%
                </p>
              )}
            </div>
          </div>
        ))}
        {displayItems.length === 0 && (
          <div className="px-5 py-8 text-center text-sm text-slate-400">暂无数据</div>
        )}
      </div>
    </div>
  );
};

export default RankingList;
