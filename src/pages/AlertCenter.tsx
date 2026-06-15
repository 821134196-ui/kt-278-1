import React, { useState, useMemo } from 'react';
import { AlertTriangle, AlertCircle, Info, CheckCircle, Bell, Settings, Filter, Calendar } from 'lucide-react';
import AlertTable from '../components/AlertTable';
import KpiCard from '../components/KpiCard';
import { useAlerts, useAlertsByShop } from '../hooks/useAlerts';
import { TYPE_LABEL, LEVEL_LABEL, AlertLevel, AlertType } from '../alerts/alertConfig';
import { useAlertStore } from '../store/useAlertStore';
import { useAppStore } from '../store/useAppStore';
import clsx from 'clsx';
import DataTable from '../components/DataTable';
import { Column } from '../components/DataTable';
import { formatDate } from '../utils/dateUtils';

const AlertCenter: React.FC = () => {
  const { alerts, generate, generateAlerts, acknowledgeAll, counts } = useAlerts();
  const alertsByShop = useAlertsByShop();
  const { lastGenerated } = useAlertStore();
  const { etlResult } = useAppStore();
  const [view, setView] = useState<'list' | 'byShop'>('list');

  const shopMap = useMemo(() => {
    const m: Record<string, any> = {};
    etlResult?.shops.forEach(s => { m[s.id] = s; });
    return m;
  }, [etlResult]);

  const typeCounts = useMemo(() => {
    const tc: Partial<Record<AlertType, number>> = {};
    alerts.forEach(a => {
      tc[a.type] = (tc[a.type] || 0) + 1;
    });
    return tc;
  }, [alerts]);

  const unacknowledged = useMemo(
    () => alerts.filter(a => !a.acknowledged).length,
    [alerts]
  );

  const levelStats: { level: AlertLevel; label: string; icon: React.ReactNode; count: number; color: any }[] = [
    { level: 'critical', label: '严重', icon: <AlertTriangle size={18} />, count: counts.critical, color: 'rose' },
    { level: 'warning', label: '警告', icon: <AlertCircle size={18} />, count: counts.warning, color: 'amber' },
    { level: 'info', label: '提示', icon: <Info size={18} />, count: counts.info, color: 'blue' },
  ];

  const shopAlertColumns: Column<any>[] = [
    {
      key: 'shop',
      title: '店铺',
      render: (_, row) => (
        <div>
          <p className="font-medium text-slate-800">{row.shopName}</p>
          <p className="text-xs text-slate-400 mt-0.5">{row.floorId} · {row.category}</p>
        </div>
      ),
    },
    {
      key: 'critical',
      title: '严重',
      align: 'center',
      sortable: true,
      render: (v) => v > 0 ? <span className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-full bg-rose-100 text-rose-700 text-sm font-bold">{v}</span> : <span className="text-slate-300">-</span>,
    },
    {
      key: 'warning',
      title: '警告',
      align: 'center',
      sortable: true,
      render: (v) => v > 0 ? <span className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-full bg-amber-100 text-amber-700 text-sm font-bold">{v}</span> : <span className="text-slate-300">-</span>,
    },
    {
      key: 'info',
      title: '提示',
      align: 'center',
      sortable: true,
      render: (v) => v > 0 ? <span className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-full bg-blue-100 text-blue-700 text-sm font-bold">{v}</span> : <span className="text-slate-300">-</span>,
    },
    {
      key: 'total',
      title: '合计',
      align: 'center',
      sortable: true,
      render: (v) => <span className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-full bg-slate-800 text-white text-sm font-bold">{v}</span>,
    },
    {
      key: 'latest',
      title: '最近告警',
      render: (_, row) => (
        <div className="max-w-xs">
          <p className={clsx('text-xs font-medium',
            row.latestLevel === 'critical' ? 'text-rose-700' :
            row.latestLevel === 'warning' ? 'text-amber-700' : 'text-sky-700'
          )}>{row.latestTypeLabel}</p>
          <p className="text-xs text-slate-500 truncate mt-0.5">{row.latestMessage}</p>
        </div>
      ),
    },
  ];

  const shopAlertData = useMemo(() => {
    return Object.entries(alertsByShop)
      .map(([shopId, shopAlerts]) => {
        const lc: Record<AlertLevel, number> = { critical: 0, warning: 0, info: 0 };
        shopAlerts.forEach(a => lc[a.level]++);
        const sorted = [...shopAlerts].sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        const latest = sorted[0];
        const shop = shopMap[shopId];
        return {
          shopId,
          shopName: shop?.name || shop?.brand || shopId,
          floorId: shop?.floorId || latest?.floorId || '-',
          category: shop?.category || '-',
          critical: lc.critical,
          warning: lc.warning,
          info: lc.info,
          total: shopAlerts.length,
          latestLevel: latest?.level || 'info',
          latestTypeLabel: latest ? (TYPE_LABEL[latest.type as AlertType] || latest.type) : '-',
          latestMessage: latest?.message || '',
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [alertsByShop, shopMap]);

  const total = alerts.length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Bell size={24} className="text-amber-500" />
            告警中心
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            低客流、低坪效、租约到期、空铺等异常监控
            {lastGenerated && (
              <span className="ml-2 text-xs text-slate-400">
                · 最近生成于 {formatDate(new Date(lastGenerated), 'HH:mm:ss')}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => acknowledgeAll()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-medium transition-colors"
          >
            <CheckCircle size={14} />
            全部处理
          </button>
          <button
            onClick={() => (generate || generateAlerts)()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 font-medium transition-colors shadow-sm"
          >
            <Settings size={14} />
            重新扫描
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="待处理告警"
          value={unacknowledged}
          icon={<AlertTriangle size={16} />}
          color={unacknowledged > 5 ? 'rose' : unacknowledged > 0 ? 'amber' : 'emerald'}
          subValue={`共 ${total} 条`}
        />
        {levelStats.map(s => (
          <KpiCard
            key={s.level}
            title={`${s.label}告警`}
            value={s.count}
            icon={s.icon}
            color={s.color as any}
            subValue={s.count > 0 ? `占比 ${((s.count / (total || 1)) * 100).toFixed(0)}%` : '无'}
          />
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-1.5">
          <Filter size={14} />
          按类型统计
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {Object.entries(typeCounts).map(([type, count]) => {
            const maxCount = Math.max(...Object.values(typeCounts), 1);
            const pct = maxCount > 0 ? ((count || 0) / maxCount) * 100 : 0;
            return (
              <div key={type} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">{TYPE_LABEL[type as AlertType] || type}</p>
                <div className="flex items-end justify-between gap-2">
                  <p className="text-xl font-bold text-slate-800">{count}</p>
                  <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden mb-1.5">
                    <div className="h-full bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-1 bg-slate-50 rounded-lg p-1 w-fit border border-slate-200">
        {([
          { key: 'list', label: '告警流水', icon: <Calendar size={14} /> },
          { key: 'byShop', label: '按店铺汇总', icon: <Filter size={14} /> },
        ] as const).map(tab => (
          <button
            key={tab.key}
            onClick={() => setView(tab.key as any)}
            className={clsx(
              'flex items-center gap-1.5 px-4 py-1.5 rounded-md text-sm font-medium transition-all',
              view === tab.key ? 'bg-white text-slate-800 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-700'
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {view === 'list' ? (
        <AlertTable alerts={alerts} showFilters maxHeight="560px" />
      ) : (
        <DataTable
          title="店铺告警汇总"
          subtitle={`${shopAlertData.length} 家店铺存在告警`}
          columns={shopAlertColumns}
          data={shopAlertData}
          rowKey="shopId"
          maxHeight="560px"
        />
      )}
    </div>
  );
};

export default AlertCenter;
