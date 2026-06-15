import React, { useState, useMemo } from 'react';
import { FloorPlanRenderer } from '../heatmap/FloorPlanRenderer';
import { ColorMetric, COLOR_SCALES } from '../heatmap/ShopColoring';
import ShopDetailPanel, { ShopDetailData } from '../components/ShopDetailPanel';
import { useAppStore } from '../store/useAppStore';
import { useAlerts, useAlertsByShop } from '../hooks/useAlerts';
import clsx from 'clsx';
import { Layers, MapPin, Users, TrendingUp, Target, Zap, Thermometer } from 'lucide-react';

const colorModes: { key: ColorMetric; label: string; icon: React.ReactNode; desc: string }[] = [
  { key: 'traffic', label: '客流热力', icon: <Users size={14} />, desc: '按进店客流密度着色' },
  { key: 'efficiency', label: '坪效分布', icon: <TrendingUp size={14} />, desc: '按单位面积销售额着色' },
  { key: 'conversion', label: '转化率', icon: <Target size={14} />, desc: '按进店转化率着色' },
  { key: 'composite', label: '综合评分', icon: <Zap size={14} />, desc: '多指标综合评分着色' },
  { key: 'status', label: '经营状态', icon: <Thermometer size={14} />, desc: '空铺/装修/告警状态' },
];

const HeatmapPage: React.FC = () => {
  const { etlResult, shopBundles, indicatorConfig } = useAppStore();
  const { alerts } = useAlerts();
  const alertsByShop = useAlertsByShop();
  const [selectedFloor, setSelectedFloor] = useState<string>('F1');
  const [colorMode, setColorMode] = useState<ColorMetric>('traffic');
  const [showHeatOverlay, setShowHeatOverlay] = useState(true);
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);

  const floors = etlResult?.floors || [];
  const currentFloor = useMemo(
    () => floors.find(f => f.id === selectedFloor),
    [floors, selectedFloor]
  );

  const selectedDetail = useMemo<ShopDetailData | null>(() => {
    if (!selectedShopId || !etlResult) return null;
    const shop = etlResult.shops.find(s => s.id === selectedShopId);
    if (!shop) return null;
    const lease = etlResult.leases.find(l => l.shopId === selectedShopId);
    const bundle = shopBundles.find(b => b.shopId === selectedShopId);
    return {
      shop,
      lease,
      metrics: {
        netSales: bundle?.sales as number || bundle?.salesAmount || 0,
        orderCount: bundle?.orderCount || 0,
        footfall: bundle?.footfall || 0,
        avgTicket: bundle?.avg_ticket as number || 0,
        conversionRate: bundle?.conversion_rate as number || 0,
        avgStayMinutes: bundle?.avgStayMinutes || 0,
        salesPerSqm: bundle?.坪效 as number || 0,
        salesPerSqmMonthly: bundle?.坪效_monthly as number || 0,
      },
    };
  }, [selectedShopId, etlResult, shopBundles]);

  const currentColorMode = colorModes.find(m => m.key === colorMode);
  const currentScale = colorMode !== 'status' ? COLOR_SCALES[colorMode] : null;

  return (
    <div className="space-y-5 h-[calc(100vh-140px)] flex flex-col">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Layers size={24} className="text-violet-500" />
            楼层平面图
          </h1>
          <p className="text-sm text-slate-500 mt-1">点击店铺可查看经营详情，切换着色模式查看不同维度</p>
        </div>

        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5 bg-slate-50 rounded-lg p-1 border border-slate-200">
            <MapPin size={14} className="text-slate-400 ml-2" />
            {floors.map(f => (
              <button
                key={f.id}
                onClick={() => setSelectedFloor(f.id)}
                className={clsx(
                  'px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                  selectedFloor === f.id
                    ? 'bg-white text-slate-800 shadow-sm ring-1 ring-slate-200'
                    : 'text-slate-500 hover:text-slate-700'
                )}
              >
                {f.id}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <span className="text-xs text-slate-500 mr-1">叠加层:</span>
            <button
              onClick={() => setShowHeatOverlay(!showHeatOverlay)}
              className={clsx(
                'px-2.5 py-1.5 rounded-md text-xs font-medium transition-all border',
                showHeatOverlay
                  ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white border-transparent shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              )}
            >
              客流Heatmap
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-medium text-slate-500">着色模式:</span>
        {colorModes.map(mode => (
          <button
            key={mode.key}
            onClick={() => setColorMode(mode.key)}
            className={clsx(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border',
              colorMode === mode.key
                ? 'bg-slate-800 text-white border-slate-800 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            )}
            title={mode.desc}
          >
            {mode.icon}
            {mode.label}
          </button>
        ))}
        {currentScale && (
          <div className="ml-auto flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200">
            <span className="text-[11px] text-slate-500">低</span>
            <div
              className="w-24 h-3 rounded border border-slate-300"
              style={{
                backgroundImage: `linear-gradient(to right, ${currentScale.map(s => s.color).join(',')})`,
              }}
            />
            <span className="text-[11px] text-slate-500">高</span>
            <span className="text-xs font-medium text-slate-700 ml-1">{currentColorMode?.desc}</span>
          </div>
        )}
        {colorMode === 'status' && (
          <div className="ml-auto flex items-center gap-3 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-50 border border-emerald-300" /> 营业</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-rose-50 border border-rose-300" /> 空铺</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-amber-50 border border-amber-300" /> 装修</span>
          </div>
        )}
      </div>

      <div className="flex-1 flex gap-5 min-h-0">
        <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-xs font-medium bg-violet-100 text-violet-700">{selectedFloor}</span>
              <span className="text-sm font-medium text-slate-700">
                {currentFloor?.name || selectedFloor}
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span>店铺数: {etlResult?.shops.filter(s => s.floorId === selectedFloor).length || 0}</span>
              <span>
                告警数: {Object.entries(alertsByShop)
                  .filter(([sid]) => etlResult?.shops.find(s => s.id === sid)?.floorId === selectedFloor)
                  .reduce((sum, [, arr]) => sum + arr.length, 0)}
              </span>
            </div>
          </div>
          <div className="flex-1 p-5 overflow-auto bg-gradient-to-br from-slate-50 to-slate-100">
            {etlResult && currentFloor && (
              <FloorPlanRenderer
                floor={currentFloor}
                shops={etlResult.shops}
                leases={etlResult.leases}
                gates={etlResult.gates}
                shopTraffic={etlResult.shopTraffic}
                bundles={shopBundles as any}
                alerts={alerts}
                colorMetric={colorMode}
                indicatorConfig={indicatorConfig}
                heatmapDate={new Date(2026, 5, 14)}
                heatmapGranularity="hour"
                showHeatOverlay={showHeatOverlay}
              />
            )}
          </div>
        </div>

        <ShopDetailPanel
          data={selectedDetail}
          onClose={() => setSelectedShopId(null)}
          alerts={selectedShopId ? (alertsByShop[selectedShopId] || []) : []}
        />
      </div>
    </div>
  );
};

export default HeatmapPage;
