import React, { useState, useMemo } from 'react';
import { Users, Clock, ArrowRightLeft, Building2, BarChart3 } from 'lucide-react';
import KpiCard from '../components/KpiCard';
import MetricTrendChart from '../components/MetricTrendChart';
import DataTable from '../components/DataTable';
import { Column } from '../components/DataTable';
import { useTrafficSummary, useTrafficTrend, useFloorTraffic, useCrossShopLinks, useCorrelationHeatmap } from '../hooks/useTrafficData';
import { useAppStore } from '../store/useAppStore';
import { formatNumber, formatDuration, formatPercent } from '../utils/formatUtils';
import { Granularity } from '../utils/dateUtils';
import { AggregatedTraffic, FloorTraffic, ShopTrafficRecord, Shop } from '../utils/mockData';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { CorrelationHeatCell, CrossShopLink } from '../engine/indicators/conversionCalc';

type TrendGranularity = 'hour' | 'day' | 'week';

const TrafficAnalysis: React.FC = () => {
  const [granularity, setGranularity] = useState<TrendGranularity>('day');
  const [selectedFloor, setSelectedFloor] = useState<string>('all');

  const trafficSummary = useTrafficSummary();
  const trafficTrend = useTrafficTrend(granularity as Granularity);
  const floorTraffic = useFloorTraffic();
  const crossShopLinks = useCrossShopLinks(50);
  const correlationHeatmap = useCorrelationHeatmap();
  const { etlResult } = useAppStore();

  const floors = useMemo(() => {
    const fids = ['all'];
    etlResult?.floors.forEach(f => fids.push(f.id));
    return fids;
  }, [etlResult]);

  const totalFootfall = trafficSummary?.totalFootfall || 0;
  const avgDaily = trafficSummary?.avgDailyFootfall || 0;
  const avgStay = floorTraffic.reduce((s, f) => s + f.avgStayMinutes * f.footfall, 0) / (totalFootfall || 1);
  const peakHour = trafficSummary?.peakHour || '-';
  const peakFootfall = trafficSummary?.peakFootfall || 0;

  const chartData = trafficTrend.map((t: AggregatedTraffic) => ({
    label: t.timeKey ? (granularity === 'hour' ? t.timeKey.slice(11, 16) : t.timeKey.slice(5)) : '-',
    进店客流: t.footfall,
    通行客流: Math.round(t.footfall * 1.3),
  }));

  const floorData = floorTraffic
    .filter((f: FloorTraffic) => selectedFloor === 'all' || f.floorId === selectedFloor)
    .map(f => ({
      floor: f.floorId,
      客流: f.footfall,
      平均停留: Math.round(f.avgStayMinutes),
      占比: totalFootfall > 0 ? Math.round(f.footfall / totalFootfall * 10000) / 100 : 0,
    }));

  const shopTrafficColumns: Column<any>[] = [
    { key: 'shopName', title: '店铺', render: (_, row) => (
      <div><p className="font-medium text-slate-800">{row.shopName}</p><p className="text-xs text-slate-400">{row.floorId} · {row.category}</p></div>
    )},
    { key: 'footfall', title: '进店客流', align: 'right', sortable: true, render: (v) => <span className="font-medium">{formatNumber(v)}</span> },
    { key: 'avgStayMinutes', title: '平均停留', align: 'right', sortable: true, render: (v) => formatDuration((v || 0) * 60) },
  ];

  const shopTrafficData = useMemo(() => {
    if (!etlResult) return [];
    const aggMap: Record<string, { footfall: number; stay: number; stayCnt: number }> = {};
    etlResult.shopTraffic.forEach((r: ShopTrafficRecord) => {
      if (!aggMap[r.shopId]) aggMap[r.shopId] = { footfall: 0, stay: 0, stayCnt: 0 };
      const a = aggMap[r.shopId];
      a.footfall += r.footfall;
      a.stay += r.footfall * r.avgStayMinutes;
      a.stayCnt += r.footfall;
    });
    const shops = etlResult.shops;
    return shops
      .filter((s: Shop) => selectedFloor === 'all' || s.floorId === selectedFloor)
      .map((s: Shop) => ({
        shopId: s.id,
        shopName: s.brand || s.name,
        floorId: s.floorId,
        category: s.category,
        footfall: aggMap[s.id]?.footfall || 0,
        avgStayMinutes: aggMap[s.id] && aggMap[s.id].stayCnt > 0 ? aggMap[s.id].stay / aggMap[s.id].stayCnt : 0,
      }));
  }, [etlResult, selectedFloor]);

  const crossShopColumns: Column<any>[] = [
    { key: 'fromShop', title: '起点店铺', render: (_, row) => <span className="text-blue-600 font-medium">{row.fromShop}</span> },
    { key: 'arrow', title: '', align: 'center', width: 40, render: () => <ArrowRightLeft size={16} className="mx-auto text-slate-400" /> },
    { key: 'toShop', title: '关联店铺', render: (_, row) => <span className="text-emerald-600 font-medium">{row.toShop}</span> },
    { key: 'count', title: '关联次数', align: 'right', sortable: true, render: (v) => <span className="font-semibold text-slate-800">{formatNumber(v)}</span> },
  ];

  const shopNamesMap = useMemo(() => {
    const map: Record<string, string> = {};
    etlResult?.shops.forEach(s => { map[s.id] = s.brand || s.name; });
    return map;
  }, [etlResult]);

  const crossShopData = crossShopLinks.map((link: CrossShopLink) => ({
    fromShop: shopNamesMap[link.from] || link.from,
    toShop: shopNamesMap[link.to] || link.to,
    count: link.count,
  }));

  const heatCells: CorrelationHeatCell[] = correlationHeatmap;
  const heatRows = useMemo(() => {
    const fromSet = new Set<string>();
    const toSet = new Set<string>();
    heatCells.forEach(c => { fromSet.add(c.fromShopName); toSet.add(c.toShopName); });
    return { from: Array.from(fromSet), to: Array.from(toSet) };
  }, [heatCells]);

  const HEATMAP_COLORS = ['#f1f5f9', '#bae6fd', '#7dd3fc', '#38bdf8', '#0ea5e9', '#0284c7'];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">客流分析</h1>
          <p className="text-sm text-slate-500 mt-1">分时分日、楼层区域、跨店关联分析</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={selectedFloor}
            onChange={(e) => setSelectedFloor(e.target.value)}
            className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {floors.map(f => <option key={f} value={f}>{f === 'all' ? '全部楼层' : f}</option>)}
          </select>
          <div className="flex bg-slate-100 rounded-lg p-0.5">
            {(['hour', 'day', 'week'] as TrendGranularity[]).map(g => (
              <button
                key={g}
                onClick={() => setGranularity(g)}
                className={`px-3 py-1 text-sm rounded-md font-medium transition-colors ${
                  granularity === g ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {g === 'hour' ? '分时' : g === 'day' ? '分日' : '分周'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="累计进店客流" value={formatNumber(totalFootfall)} icon={<Users size={16} />} color="blue" subValue="人次" />
        <KpiCard title="日均客流" value={formatNumber(Math.round(avgDaily))} icon={<BarChart3 size={16} />} color="violet" subValue="人次/天" />
        <KpiCard title="平均停留时长" value={formatDuration(avgStay * 60)} icon={<Clock size={16} />} color="amber" />
        <KpiCard title="高峰时段客流" value={formatNumber(peakFootfall)} icon={<Users size={16} />} color="rose" subValue={peakHour} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <MetricTrendChart
            title={granularity === 'hour' ? '分时客流趋势' : granularity === 'day' ? '分日客流趋势' : '分周客流趋势'}
            data={chartData}
            series={[
              { key: '进店客流', name: '进店客流', color: '#10b981', type: 'area' },
              { key: '通行客流', name: '通行客流', color: '#3b82f6', type: 'area' },
            ]}
            xKey="label"
            chartType="area"
          />
        </div>
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center gap-2 mb-4"><Building2 size={18} className="text-violet-500" /><h3 className="font-semibold text-slate-800">楼层客流占比</h3></div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={floorData} layout="vertical" margin={{ left: 0, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="floor" tick={{ fontSize: 12, fill: '#475569', fontWeight: 500 }} width={40} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#f8fafc', fontSize: '12px' }} />
                <Bar dataKey="客流" radius={[0, 6, 6, 0]} barSize={22}>
                  {floorData.map((_, idx) => <Cell key={idx} fill={['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444'][idx % 5]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-slate-100">
            {floorData.map((f, idx) => (
              <div key={f.floor} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444'][idx % 5] }} /><span className="text-slate-600">{f.floor}</span></div>
                <span className="font-medium text-slate-700">{f.占比}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <DataTable title="店铺客流明细" columns={shopTrafficColumns} data={shopTrafficData} rowKey="shopId" maxHeight="380px" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <DataTable
          title="跨店动线关联 TOP50"
          subtitle="按关联强度排序"
          columns={crossShopColumns}
          data={crossShopData}
          rowKey={(r: any) => `${r.fromShop}-${r.toShop}`}
          maxHeight="420px"
        />
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="font-semibold text-slate-800">品类客流关联热力图</h3>
            <p className="text-xs text-slate-500 mt-0.5">颜色越深表示关联度越高</p>
          </div>
          <div className="p-5 overflow-auto" style={{ maxHeight: 420 }}>
            {heatRows.to.length > 0 && heatRows.from.length > 0 && (
              <>
                <div className="mb-2"><div className="flex" style={{ marginLeft: 80 }}>
                  {heatRows.to.slice(0, 10).map((to, ci) => (
                    <div key={ci} className="text-[10px] text-slate-500 font-medium text-center" style={{ width: 34, transform: 'rotate(-30deg)', transformOrigin: 'left bottom', height: 40 }}>
                      {to.slice(0, 2)}
                    </div>
                  ))}
                </div></div>
                <div>{heatRows.from.slice(0, 10).map((from, ri) => (
                  <div key={ri} className="flex items-center">
                    <div className="text-[11px] text-slate-600 font-medium w-[80px] pr-2 truncate text-right">{from.slice(0, 4)}</div>
                    <div className="flex">{heatRows.to.slice(0, 10).map((to, ci) => {
                      const cell = heatCells.find(c => c.fromShopName === from && c.toShopName === to);
                      const val = cell?.normalized || 0;
                      const colorIdx = Math.min(Math.floor(val * HEATMAP_COLORS.length), HEATMAP_COLORS.length - 1);
                      return (<div key={ci} className="w-8 h-8 border border-white rounded-sm flex items-center justify-center text-[9px] font-medium cursor-pointer hover:ring-2 hover:ring-emerald-400"
                        style={{ backgroundColor: HEATMAP_COLORS[colorIdx], color: val > 0.5 ? '#fff' : '#475569' }}
                        title={`${from} ↔ ${to}: ${formatPercent(val)}`}>
                        {val > 0.3 ? Math.round(val * 100) : ''}
                      </div>);
                    })}</div>
                  </div>
                ))}</div>
                <div className="flex items-center justify-center gap-2 mt-4">
                  <span className="text-[10px] text-slate-400">低</span>
                  <div className="flex">{HEATMAP_COLORS.map((c, i) => <div key={i} className="w-6 h-2" style={{ backgroundColor: c }} />)}</div>
                  <span className="text-[10px] text-slate-400">高</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrafficAnalysis;
