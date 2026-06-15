import React from 'react';
import {
  X,
  MapPin,
  Building2,
  Calendar,
  DollarSign,
  Users,
  ShoppingBag,
  Percent,
  TrendingUp,
  AlertTriangle,
  Clock,
  FileText,
} from 'lucide-react';
import clsx from 'clsx';
import { Shop, Lease } from '../utils/mockData';
import { AlertResult } from '../alerts/alertConfig';
import { formatCurrency, formatNumber, formatPercent, formatDuration } from '../utils/formatUtils';
import { getChangeColor } from '../utils/formatUtils';
import { TYPE_LABEL, LEVEL_BG_COLOR, LEVEL_TEXT_COLOR } from '../alerts/alertConfig';
import { daysBetween } from '../utils/dateUtils';

export interface ShopDetailData {
  shop: Shop;
  lease?: Lease;
  metrics: {
    netSales?: number;
    salesChangePct?: number;
    orderCount?: number;
    footfall?: number;
    trafficChangePct?: number;
    avgTicket?: number;
    conversionRate?: number;
    avgStayMinutes?: number;
    salesPerSqm?: number;
    salesPerSqmMonthly?: number;
  };
}

interface ShopDetailPanelProps {
  data: ShopDetailData | null;
  onClose: () => void;
  alerts?: AlertResult[];
}

const InfoRow: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode; highlight?: boolean }> = ({
  icon,
  label,
  value,
  highlight,
}) => (
  <div className="flex items-start gap-3 py-2.5 border-b border-slate-50 last:border-0">
    <div className={clsx('w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0', highlight ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500')}>
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="text-sm font-medium text-slate-800 mt-0.5">{value || '-'}</p>
    </div>
  </div>
);

const MetricRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string | number;
  change?: number;
  color?: string;
}> = ({ icon, label, value, change, color = 'bg-slate-500' }) => (
  <div className="bg-slate-50 rounded-lg p-3">
    <div className="flex items-center gap-2 mb-1.5">
      <div className={clsx('w-5 h-5 rounded flex items-center justify-center text-white', color)}>
        {icon}
      </div>
      <span className="text-xs text-slate-500">{label}</span>
    </div>
    <div className="flex items-end justify-between">
      <span className="text-lg font-bold text-slate-800">{value}</span>
      {typeof change === 'number' && (
        <span className={clsx('text-xs font-medium mb-0.5', getChangeColor(change))}>
          {change > 0 ? '↑' : change < 0 ? '↓' : '→'} {Math.abs(change).toFixed(1)}%
        </span>
      )}
    </div>
  </div>
);

const ShopDetailPanel: React.FC<ShopDetailPanelProps> = ({ data, onClose, alerts = [] }) => {
  if (!data) return null;

  const { shop, lease, metrics } = data;
  let daysLeft: number | undefined;
  if (lease?.endDate) {
    const end = new Date(lease.endDate.replace(/-/g, '/'));
    const today = new Date(2026, 5, 15);
    daysLeft = Math.max(0, daysBetween(today, end));
  }
  const leaseStatusColor = shop.status === 'vacant'
    ? 'bg-rose-100 text-rose-700'
    : shop.status === 'renovation'
    ? 'bg-amber-100 text-amber-700'
    : !daysLeft
    ? 'bg-slate-100 text-slate-600'
    : daysLeft <= 15
    ? 'bg-rose-100 text-rose-700'
    : daysLeft <= 60
    ? 'bg-amber-100 text-amber-700'
    : 'bg-emerald-100 text-emerald-700';

  const leaseLabel = shop.status === 'vacant' ? '空铺'
    : shop.status === 'renovation' ? '装修中'
    : daysLeft !== undefined ? `${daysLeft} 天到期` : '营业中';

  return (
    <div className="w-96 bg-white border-l border-slate-200 h-full flex flex-col shadow-2xl">
      <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between bg-gradient-to-r from-slate-800 to-slate-900 text-white">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="px-2 py-0.5 rounded text-xs font-medium bg-white/10">{shop.floorId}</span>
            <span className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/20 text-emerald-300">
              {shop.category}
            </span>
            <span className={clsx('px-2 py-0.5 rounded text-xs font-medium', leaseStatusColor)}>
              {leaseLabel}
            </span>
          </div>
          <h2 className="text-lg font-bold">{shop.brand || shop.name}</h2>
          <p className="text-xs text-slate-400 mt-0.5">店铺编号: {shop.id} · {shop.area}㎡</p>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {lease && (
          <div className="px-5 py-4 border-b border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">租约信息</h3>
            </div>
            <div className="space-y-1">
              <InfoRow icon={<FileText size={14} />} label="合同编号" value={lease.id} />
              <InfoRow icon={<Calendar size={14} />} label="租期" value={`${lease.startDate} ~ ${lease.endDate}`} />
              <InfoRow icon={<DollarSign size={14} />} label="月租金" value={formatCurrency(lease.monthlyRent)} highlight />
              <InfoRow icon={<Percent size={14} />} label="押金月数" value={`${lease.depositMonths} 个月`} />
            </div>
          </div>
        )}

        {metrics && (
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">经营指标</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <MetricRow
                icon={<DollarSign size={12} />}
                label="月坪效"
                value={metrics.salesPerSqmMonthly ? formatNumber(Math.round(metrics.salesPerSqmMonthly)) : '-'}
                change={metrics.salesChangePct}
                color="bg-emerald-500"
              />
              <MetricRow
                icon={<ShoppingBag size={12} />}
                label="销售额"
                value={metrics.netSales ? formatCurrency(metrics.netSales) : '-'}
                color="bg-blue-500"
              />
              <MetricRow
                icon={<Users size={12} />}
                label="进店客流"
                value={metrics.footfall ? formatNumber(metrics.footfall) : '-'}
                change={metrics.trafficChangePct}
                color="bg-violet-500"
              />
              <MetricRow
                icon={<TrendingUp size={12} />}
                label="转化率"
                value={metrics.conversionRate ? formatPercent(metrics.conversionRate) : '-'}
                color="bg-amber-500"
              />
              <MetricRow
                icon={<DollarSign size={12} />}
                label="客单价"
                value={metrics.avgTicket ? formatCurrency(metrics.avgTicket) : '-'}
                color="bg-pink-500"
              />
              <MetricRow
                icon={<Clock size={12} />}
                label="平均停留"
                value={metrics.avgStayMinutes ? formatDuration(metrics.avgStayMinutes * 60) : '-'}
                color="bg-cyan-500"
              />
            </div>
          </div>
        )}

        {alerts.length > 0 && (
          <div className="px-5 py-4">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <AlertTriangle size={12} className="text-amber-500" />
              相关告警 ({alerts.length})
            </h3>
            <div className="space-y-2">
              {alerts.slice(0, 5).map((alert) => (
                <div
                  key={alert.id}
                  className={clsx('p-3 rounded-lg border', LEVEL_BG_COLOR[alert.level])}
                >
                  <p className={clsx('text-xs font-medium mb-0.5', LEVEL_TEXT_COLOR[alert.level])}>
                    {TYPE_LABEL[alert.type] || alert.type}
                  </p>
                  <p className="text-xs text-slate-600">{alert.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="px-5 py-4 border-t border-slate-100">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <MapPin size={12} />
            位置信息
          </h3>
          <div className="space-y-1">
            <InfoRow icon={<Building2 size={14} />} label="楼层/区域" value={`${shop.floorId} · ${shop.zoneId}`} />
            <InfoRow icon={<MapPin size={14} />} label="店铺编号" value={shop.id} highlight />
            <InfoRow icon={<Users size={14} />} label="经营面积" value={`${shop.area} 平方米 · ${shop.employees || '-'} 名员工`} />
            <InfoRow icon={<ShoppingBag size={14} />} label="经营状态" value={
              shop.status === 'open' ? '营业中' : shop.status === 'vacant' ? '空铺' : '装修中'
            } />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShopDetailPanel;
