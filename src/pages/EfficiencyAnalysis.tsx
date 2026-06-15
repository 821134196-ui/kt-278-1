import React, { useState, useMemo } from 'react';
import { TrendingUp, DollarSign, ShoppingBag, Users, Percent, Filter } from 'lucide-react';
import KpiCard from '../components/KpiCard';
import MetricTrendChart from '../components/MetricTrendChart';
import RankingList from '../components/RankingList';
import DataTable from '../components/DataTable';
import { Column } from '../components/DataTable';
import {
  useShopBundles,
  useRedBlackList,
  useCategoryEfficiency,
  useFloorEfficiency,
} from '../hooks/useEfficiencyData';
import { formatNumber, formatCurrency, formatPercent } from '../utils/formatUtils';
import { useAppStore } from '../store/useAppStore';
import clsx from 'clsx';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const EfficiencyAnalysis: React.FC = () => {
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [floorFilter, setFloorFilter] = useState<string>('all');

  const shopBundles = useShopBundles();
  const { etlResult } = useAppStore();
  const { redList, blackList } = useRedBlackList('坪效', 15);
  const categoryEfficiency = useCategoryEfficiency();
  const floorEfficiency = useFloorEfficiency();

  const categories = useMemo(() =>
    ['all', ...Array.from(new Set(shopBundles.map(s => s.category))).filter(Boolean)],
    [shopBundles]
  );
  const floors = useMemo(() =>
    ['all', ...Array.from(new Set(shopBundles.map(s => s.floorId))).filter(Boolean)],
    [shopBundles]
  );

  const shopMap = useMemo(() => {
    const m: Record<string, any> = {};
    etlResult?.shops.forEach(s => { m[s.id] = s; });
    return m;
  }, [etlResult]);

  const filteredBundles = shopBundles.filter(s =>
    (categoryFilter === 'all' || s.category === categoryFilter) &&
    (floorFilter === 'all' || s.floorId === floorFilter)
  );

  const totalSales = filteredBundles.reduce((sum, s) => sum + (s.sales as number || 0), 0);
  const totalOrders = filteredBundles.reduce((sum, s) => sum + (s.orderCount || 0), 0);
  const totalArea = filteredBundles.reduce((sum, s) => sum + (s.area || 0), 0);
  const avgSalesPerSqm = totalArea > 0 ? totalSales / totalArea : 0;
  const avgTicket = totalOrders > 0 ? totalSales / totalOrders : 0;
  const avgConversion = filteredBundles.length > 0
    ? filteredBundles.reduce((sum, s) => sum + (s.conversion_rate as number || 0), 0) / filteredBundles.length
    : 0;
  const activeShops = filteredBundles.filter(s => shopMap[s.shopId]?.status === 'open').length;
  const vacancyRate = filteredBundles.length > 0 ? (filteredBundles.length - activeShops) / filteredBundles.length : 0;

  const floorEfficiencyChart = floorEfficiency.map(f => ({
    floor: f.floorId,
    坪效: Math.round(f.avgSalesPerSqmMonthly || 0),
    转化率: Math.round((f.avgConversionRate || 0) * 1000) / 10,
    客单价: Math.round(f.avgTicket || 0),
  }));

  const categoryChartData = categoryEfficiency.slice(0, 10).map(c => ({
    category: c.category,
    坪效: Math.round(c.avgPinqiao || 0),
    销售额: Math.round((c.totalSales || 0) / 10000),
    转化率: Math.round((c.avgRenxiao || 0) * 100),
  }));

  const scatterData = filteredBundles
    .filter(s => shopMap[s.shopId]?.status === 'open')
    .map(s => ({
      name: s.shopName,
      客流: s.footfall || 0,
      坪效: Math.round(s.坪效_monthly as number || 0),
      转化: Math.round((s.conversion_rate as number || 0) * 100),
      客单价: Math.round(s.avg_ticket as number || 0),
      floor: s.floorId,
    }));

  const floorColors: Record<string, string> = {
    B1: '#10b981', F1: '#3b82f6', F2: '#8b5cf6', F3: '#f59e0b', F4: '#ef4444',
  };

  const shopColumns: Column<any>[] = [
    {
      key: 'rank',
      title: '#',
      width: 40,
      align: 'center',
      render: (_, __, idx) => (
        <span className={clsx(
          'inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold',
          idx < 3 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'
        )}>{idx + 1}</span>
      ),
    },
    {
      key: 'shop',
      title: '店铺',
      render: (_, row) => {
        const shop = shopMap[row.shopId];
        const status = shop?.status || 'open';
        return (
          <div>
            <div className="flex items-center gap-2">
              <p className="font-medium text-slate-800">{row.shopName}</p>
              <span className={clsx(
                'text-[10px] px-1.5 py-0.5 rounded font-medium',
                status === 'open' ? 'bg-emerald-50 text-emerald-700' :
                status === 'vacant' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
              )}>
                {status === 'open' ? '营业' : status === 'vacant' ? '空铺' : '装修'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{row.floorId} · {row.category}</p>
          </div>
        );
      },
    },
    {
      key: 'area',
      title: '面积',
      align: 'right',
      sortable: true,
      render: (_, row) => `${row.area}㎡`,
    },
    {
      key: 'netSales',
      title: '销售额',
      align: 'right',
      sortable: true,
      render: (_, row) => <span className="font-medium text-emerald-700">{formatCurrency(row.sales || row.salesAmount || 0)}</span>,
    },
    {
      key: 'salesPerSqm',
      title: '坪效',
      align: 'right',
      sortable: true,
      render: (_, row) => {
        const v = (row.坪效_monthly as number) || (row.坪效 as number) || 0;
        return (
          <span className={clsx(
            'font-semibold',
            v >= 8000 ? 'text-emerald-600' : v >= 4000 ? 'text-amber-600' : 'text-rose-600'
          )}>{formatNumber(Math.round(v))}</span>
        );
      },
    },
    {
      key: 'conversionRate',
      title: '转化率',
      align: 'right',
      sortable: true,
      render: (_, row) => {
        const conv = row.conversion_rate as number || 0;
        return (
          <div className="flex items-center justify-end gap-2">
            <div className="w-14 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-500 rounded-full"
                style={{ width: `${Math.min(conv * 100, 100)}%` }}
              />
            </div>
            <span className="text-xs font-medium text-slate-700 w-12 text-right">
              {formatPercent(conv)}
            </span>
          </div>
        );
      },
    },
    {
      key: 'avgTicket',
      title: '客单价',
      align: 'right',
      sortable: true,
      render: (_, row) => formatCurrency(row.avg_ticket as number || 0),
    },
    {
      key: 'footfall',
      title: '客流',
      align: 'right',
      sortable: true,
      render: (_, row) => formatNumber(row.footfall || 0),
    },
  ];

  const shopTableData = [...filteredBundles].sort((a, b) =>
    ((b.坪效_monthly as number) || (b.坪效 as number) || 0) -
    ((a.坪效_monthly as number) || (a.坪效 as number) || 0)
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">坪效分析</h1>
          <p className="text-sm text-slate-500 mt-1">销售、坪效、转化率、客单价综合分析</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-50 rounded-lg px-3 py-1.5 border border-slate-200">
            <Filter size={14} className="text-slate-500" />
            <select
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              className="text-sm bg-transparent focus:outline-none pr-2"
            >
              <option value="all">全部楼层</option>
              {floors.filter(f => f !== 'all').map(f => <option key={f} value={f}>{f}</option>)}
            </select>
            <div className="w-px h-4 bg-slate-200" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="text-sm bg-transparent focus:outline-none"
            >
              <option value="all">全部品类</option>
              {categories.filter(c => c !== 'all').slice(0, 15).map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        <KpiCard
          title="总销售额"
          value={formatCurrency(totalSales)}
          icon={<DollarSign size={16} />}
          color="emerald"
          change={7.8}
        />
        <KpiCard
          title="平均坪效"
          value={formatNumber(Math.round(avgSalesPerSqm))}
          icon={<TrendingUp size={16} />}
          color="violet"
          suffix=" 元/㎡"
          change={5.2}
        />
        <KpiCard
          title="订单数"
          value={formatNumber(totalOrders)}
          icon={<ShoppingBag size={16} />}
          color="blue"
          change={6.5}
          subValue="单"
        />
        <KpiCard
          title="客单价"
          value={formatCurrency(avgTicket)}
          icon={<DollarSign size={16} />}
          color="amber"
          change={1.8}
        />
        <KpiCard
          title="平均转化率"
          value={formatPercent(avgConversion)}
          icon={<Percent size={16} />}
          color="rose"
          change={2.1}
        />
        <KpiCard
          title="空铺率"
          value={formatPercent(vacancyRate)}
          icon={<Users size={16} />}
          color="slate"
          change={-0.5}
          subValue={`${filteredBundles.length - activeShops} 家空铺`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <MetricTrendChart
            title="楼层坪效与转化率对比"
            subtitle="柱状：坪效(元/㎡/月)，折线：转化率(%)"
            data={floorEfficiencyChart}
            series={[
              { key: '坪效', name: '坪效', color: '#10b981', type: 'bar', yAxisId: 'left' },
              { key: '转化率', name: '转化率(%)', color: '#8b5cf6', type: 'line', yAxisId: 'right' },
            ]}
            xKey="floor"
            chartType="composed"
            leftYLabel="坪效(元/㎡)"
            rightYLabel="转化率(%)"
          />
        </div>
        <MetricTrendChart
          title="品类销售 TOP10"
          subtitle="万元"
          data={categoryChartData}
          series={[{ key: '销售额', name: '销售额(万)', color: '#3b82f6', type: 'bar' }]}
          xKey="category"
          chartType="bar"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-800">客流 × 坪效 矩阵</h3>
              <p className="text-xs text-slate-500 mt-0.5">气泡大小 = 转化率，颜色 = 楼层</p>
            </div>
            <div className="flex items-center gap-2">
              {Object.entries(floorColors).map(([floor, color]) => (
                <div key={floor} className="flex items-center gap-1 text-xs">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-slate-600">{floor}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ width: '100%', height: 320 }}>
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  dataKey="客流"
                  name="客流"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                  label={{ value: '进店客流', position: 'insideBottom', offset: -10, fill: '#64748b', fontSize: 11 }}
                />
                <YAxis
                  type="number"
                  dataKey="坪效"
                  name="坪效"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                  label={{ value: '坪效(元/㎡/月)', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }}
                />
                <ZAxis type="number" dataKey="转化" range={[40, 300]} name="转化率" />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#f8fafc', fontSize: '12px' }}
                />
                <Scatter data={scatterData}>
                  {scatterData.map((entry, idx) => (
                    <Cell key={idx} fill={floorColors[entry.floor] || '#64748b'} fillOpacity={0.65} stroke="#fff" strokeWidth={1} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-5">
          <RankingList title="坪效红榜 TOP15" type="black" items={blackList} maxItems={15} />
          <RankingList title="坪效黑榜 TOP15" type="red" items={redList} maxItems={15} />
        </div>
      </div>

      <DataTable
        title="店铺经营明细（按坪效降序）"
        subtitle={`共 ${shopTableData.length} 家店铺`}
        columns={shopColumns}
        data={shopTableData}
        rowKey={(r) => r.shopId}
        maxHeight="500px"
      />
    </div>
  );
};

export default EfficiencyAnalysis;
