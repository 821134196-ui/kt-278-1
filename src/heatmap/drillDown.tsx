import React from 'react';
import { X, Users, CreditCard, Building2, Calendar, AlertTriangle, TrendingUp, DollarSign, Clock } from 'lucide-react';
import { Shop, Lease, ShopMetric } from '../utils/mockData';
import { AlertResult, LEVEL_COLOR } from '../alerts/alertConfig';
import { formatNumber, formatCurrency, formatPercent, formatDuration } from '../utils/formatUtils';
import { parseDate, daysBetween } from '../utils/dateUtils';

export interface DrillDownPanelProps {
  shop: Shop;
  lease?: Lease;
  bundle?: ShopMetric & Record<string, number>;
  alerts: AlertResult[];
  onClose: () => void;
}

export const DrillDownPanel: React.FC<DrillDownPanelProps> = ({
  shop, lease, bundle, alerts, onClose,
}) => {
  const shopAlerts = alerts.filter((a) => a.shopId === shop.id);
  const today = new Date(2026, 5, 15);
  const daysLeft = lease ? daysBetween(today, parseDate(lease.endDate)) : null;
  const leaseStatus = lease
    ? (parseDate(lease.endDate) < today ? '已到期' : daysLeft !== null && daysLeft <= 60 ? '即将到期' : '正常')
    : '无租约';
  const statusColor = leaseStatus === '正常' ? 'bg-emerald-500' : leaseStatus === '即将到期' ? 'bg-amber-500' : 'bg-rose-500';

  return (
    <div className="bg-white border-l border-slate-200 shadow-xl w-[380px] h-full overflow-y-auto animate-in slide-in-from-right-4">
      <div className="sticky top-0 bg-gradient-to-r from-slate-900 to-slate-800 text-white p-4 flex items-center justify-between z-10">
        <div>
          <div className="text-xs text-slate-400 font-mono">{shop.id}</div>
          <div className="text-lg font-bold tracking-wide">{shop.name}</div>
          <div className="text-xs text-slate-300 mt-0.5">{shop.category} · {shop.subCategory} · {shop.floorId}</div>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-slate-700 rounded-lg transition">
          <X size={18} />
        </button>
      </div>

      <div className="p-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <InfoCard icon={<Building2 size={16} />} label="店铺面积" value={`${shop.area} ㎡`} />
          <InfoCard icon={<Users size={16} />} label="员工人数" value={`${shop.employees} 人`} />
          <InfoCard icon={<Clock size={16} />} label="状态" value={shop.status === 'open' ? '营业中' : shop.status === 'vacant' ? '空铺' : '装修中'} />
          <InfoCard icon={<Calendar size={16} />} label="区域" value={shop.zoneId} />
        </div>

        {lease && (
          <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/50">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-semibold text-slate-800">租约信息</div>
              <span className={`text-[11px] px-2 py-0.5 rounded-full text-white ${statusColor}`}>{leaseStatus}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div><span className="text-slate-500">租户</span><div className="font-medium text-slate-800">{lease.tenantName}</div></div>
              <div><span className="text-slate-500">月租金</span><div className="font-medium text-slate-800">{formatCurrency(lease.monthlyRent)}</div></div>
              <div><span className="text-slate-500">起租</span><div className="font-medium text-slate-800">{lease.startDate}</div></div>
              <div><span className="text-slate-500">到期</span><div className="font-medium text-slate-800">{lease.endDate}</div></div>
              <div><span className="text-slate-500">押金</span><div className="font-medium text-slate-800">{lease.depositMonths}个月</div></div>
              <div><span className="text-slate-500">剩余天数</span><div className={`font-medium ${daysLeft !== null && daysLeft <= 30 ? 'text-rose-600' : 'text-slate-800'}`}>{daysLeft !== null ? daysLeft + '天' : '-'}</div></div>
            </div>
          </div>
        )}

        {bundle && shop.status === 'open' && (
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="text-sm font-semibold text-slate-800 mb-3">经营指标</div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <Metric icon={<TrendingUp size={14} />} label="坪效" value={formatCurrency(bundle.坪效 as number) + '/㎡'} highlight />
              <Metric icon={<Users size={14} />} label="进店客流" value={formatNumber(bundle.footfall)} />
              <Metric icon={<CreditCard size={14} />} label="净销售额" value={formatCurrency(bundle.sales as number)} />
              <Metric icon={<DollarSign size={14} />} label="客单价" value={formatCurrency(bundle.avg_ticket as number)} />
              <Metric icon={<TrendingUp size={14} />} label="人效" value={formatCurrency(bundle.人效 as number) + '/人'} />
              <Metric icon={<Clock size={14} />} label="平均停留" value={formatDuration(bundle.avgStayMinutes)} />
              <Metric icon={<TrendingUp size={14} />} label="转化率" value={formatPercent(bundle.conversion_rate as number)} />
              <Metric icon={<DollarSign size={14} />} label="综合评分" value={formatNumber(bundle.composite_score as number, 1) + '分'} highlight />
            </div>
          </div>
        )}

        {shopAlerts.length > 0 && (
          <div className="rounded-xl border border-rose-200 bg-rose-50/30 p-4">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={16} className="text-rose-600" />
              <div className="text-sm font-semibold text-slate-800">风险告警 ({shopAlerts.length})</div>
            </div>
            <div className="space-y-2">
              {shopAlerts.slice(0, 5).map((a) => (
                <div key={a.id} className="flex gap-2 bg-white rounded-lg p-2 border border-rose-100">
                  <div className={`w-1 rounded-full ${LEVEL_COLOR[a.level]}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-slate-800">{a.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 truncate">{a.message}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const InfoCard: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
    <div className="flex items-center gap-1.5 text-slate-500 text-[11px] mb-1">
      {icon}
      {label}
    </div>
    <div className="text-sm font-semibold text-slate-800">{value}</div>
  </div>
);

const Metric: React.FC<{ icon: React.ReactNode; label: string; value: string; highlight?: boolean }> = ({ icon, label, value, highlight }) => (
  <div>
    <div className="flex items-center gap-1.5 text-slate-500 mb-0.5">
      {icon}
      {label}
    </div>
    <div className={`text-sm font-bold ${highlight ? 'text-emerald-600' : 'text-slate-800'}`}>{value}</div>
  </div>
);
