import React from 'react';
import { AlertTriangle, AlertCircle, Info, CheckCircle, Eye, EyeOff } from 'lucide-react';
import clsx from 'clsx';
import { AlertResult, AlertLevel, AlertType } from '../alerts/alertConfig';
import { LEVEL_LABEL, TYPE_LABEL, LEVEL_BG_COLOR, LEVEL_TEXT_COLOR } from '../alerts/alertConfig';
import { formatDate } from '../utils/dateUtils';
import { useAlertStore } from '../store/useAlertStore';
import { useAppStore } from '../store/useAppStore';

interface AlertTableProps {
  alerts: AlertResult[];
  title?: string;
  showFilters?: boolean;
  maxHeight?: string;
}

const levelIcons = {
  critical: AlertTriangle,
  warning: AlertCircle,
  info: Info,
};

const AlertTable: React.FC<AlertTableProps> = ({
  alerts,
  title = '告警列表',
  showFilters = true,
  maxHeight = '500px',
}) => {
  const { acknowledge } = useAlertStore();
  const { etlResult } = useAppStore();
  const [filter, setFilter] = React.useState<'all' | AlertLevel>('all');
  const [showAcknowledged, setShowAcknowledged] = React.useState(true);

  const shopMap = React.useMemo(() => {
    const map: Record<string, { name: string; floorId: string; brand?: string }> = {};
    etlResult?.shops.forEach((s) => {
      map[s.id] = { name: s.name, floorId: s.floorId, brand: s.brand };
    });
    return map;
  }, [etlResult]);

  const filteredAlerts = alerts.filter((a) => {
    if (filter !== 'all' && a.level !== filter) return false;
    if (!showAcknowledged && a.acknowledged) return false;
    return true;
  });

  const counts = {
    all: alerts.length,
    critical: alerts.filter((a) => a.level === 'critical').length,
    warning: alerts.filter((a) => a.level === 'warning').length,
    info: alerts.filter((a) => a.level === 'info').length,
  };

  const getShopName = (a: AlertResult): string => {
    if (a.shopId && shopMap[a.shopId]) {
      return shopMap[a.shopId].brand || shopMap[a.shopId].name || a.shopId;
    }
    return a.title || '-';
  };

  const getFloor = (a: AlertResult): string => {
    if (a.shopId && shopMap[a.shopId]) {
      return shopMap[a.shopId].floorId;
    }
    return a.floorId || '';
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-800">{title}</h3>
          <span className="text-xs text-slate-500">共 {filteredAlerts.length} 条</span>
        </div>
        {showFilters && (
          <div className="flex items-center gap-2 flex-wrap">
            {(['all', 'critical', 'warning', 'info'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={clsx(
                  'px-3 py-1 text-xs rounded-full font-medium transition-colors',
                  filter === f
                    ? f === 'all'
                      ? 'bg-slate-800 text-white'
                      : `${LEVEL_BG_COLOR[f]} ${LEVEL_TEXT_COLOR[f]}`
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                {f === 'all' ? '全部' : LEVEL_LABEL[f]} ({counts[f]})
              </button>
            ))}
            <button
              onClick={() => setShowAcknowledged(!showAcknowledged)}
              className={clsx(
                'ml-auto flex items-center gap-1 px-3 py-1 text-xs rounded-full font-medium transition-colors',
                showAcknowledged ? 'bg-slate-100 text-slate-600' : 'bg-slate-800 text-white'
              )}
            >
              {showAcknowledged ? <Eye size={12} /> : <EyeOff size={12} />}
              {showAcknowledged ? '显示已处理' : '仅未处理'}
            </button>
          </div>
        )}
      </div>
      <div style={{ maxHeight, overflowY: 'auto' }}>
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-slate-50 z-10">
            <tr className="text-xs text-slate-500 uppercase tracking-wider">
              <th className="px-5 py-3 text-left font-medium w-10"></th>
              <th className="px-3 py-3 text-left font-medium">类型</th>
              <th className="px-3 py-3 text-left font-medium">店铺/区域</th>
              <th className="px-3 py-3 text-left font-medium">详情</th>
              <th className="px-3 py-3 text-left font-medium">时间</th>
              <th className="px-5 py-3 text-right font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredAlerts.map((alert) => {
              const Icon = levelIcons[alert.level];
              return (
                <tr
                  key={alert.id}
                  className={clsx(
                    'hover:bg-slate-50 transition-colors',
                    alert.acknowledged && 'opacity-60'
                  )}
                >
                  <td className="px-5 py-3">
                    <div className={clsx('w-8 h-8 rounded-lg flex items-center justify-center', LEVEL_BG_COLOR[alert.level])}>
                      <Icon size={16} className={LEVEL_TEXT_COLOR[alert.level]} />
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span className={clsx(
                      'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                      LEVEL_BG_COLOR[alert.level],
                      LEVEL_TEXT_COLOR[alert.level]
                    )}>
                      {TYPE_LABEL[alert.type as AlertType] || alert.type}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <div>
                      <p className="font-medium text-slate-800">{getShopName(alert)}</p>
                      {getFloor(alert) && <p className="text-xs text-slate-400">{getFloor(alert)}</p>}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-slate-600 max-w-md">{alert.message}</p>
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-400">
                    {alert.createdAt ? formatDate(new Date(alert.createdAt)) : '-'}
                  </td>
                  <td className="px-5 py-3 text-right space-x-1">
                    {!alert.acknowledged && (
                      <button
                        onClick={() => acknowledge(alert.id)}
                        className="px-2.5 py-1 text-xs rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium transition-colors"
                      >
                        处理
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {filteredAlerts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-slate-400 text-sm">
                  <CheckCircle size={32} className="mx-auto mb-2 text-emerald-400" />
                  暂无告警信息，运行状态良好
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AlertTable;
