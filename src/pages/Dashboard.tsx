import React from 'react';
import { Users, TrendingUp, DollarSign, ShoppingBag, Percent, Clock, AlertTriangle } from 'lucide-react';
import KpiCard from '../components/KpiCard';
import MetricTrendChart from '../components/MetricTrendChart';
import RankingList from '../components/RankingList';
import AlertTable from '../components/AlertTable';
import { useTrafficSummary, useTrafficTrend, useFloorTraffic } from '../hooks/useTrafficData';
import { useShopBundles, useRedBlackList, useCategoryEfficiency, useFloorEfficiency } from '../hooks/useEfficiencyData';
import { useAlerts } from '../hooks/useAlerts';
import { formatNumber, formatCurrency } from '../utils/formatUtils';
import { getDateKey } from '../utils/dateUtils';
import { AggregatedTraffic, FloorTraffic as FloorTrafficType } from '../utils/mockData';

const Dashboard: React.FC = () => {
  const trafficSummary = useTrafficSummary();
  const trafficTrend = useTrafficTrend('day');
  const floorTraffic = useFloorTraffic();
  const shopBundles = useShopBundles();
  const { redList, blackList } = useRedBlackList('坪效', 10);
  const categoryEfficiency = useCategoryEfficiency();
  const floorEfficiency = useFloorEfficiency();
  const { alerts } = useAlerts();

  const totalSales = shopBundles.reduce((sum, s) => sum + ((s.sales as number) || s.salesAmount || 0), 0);
  const totalOrders = shopBundles.reduce((sum, s) => sum + (s.orderCount || 0), 0);
  const avgTicket = totalOrders > 0 ? totalSales / totalOrders : 0;
  const totalFootfall = trafficSummary?.totalFootfall || 0;
  const conversionRate = totalFootfall > 0 ? totalOrders / totalFootfall : 0;
  const overallPinqiao = shopBundles.length > 0
    ? shopBundles.reduce((sum, s) => sum + ((s.坪效 as number) || 0), 0) / shopBundles.length
    : 0;
  const overallMonthlyPinqiao = shopBundles.length > 0
    ? shopBundles.reduce((sum, s) => sum + ((s.坪效_monthly as number) || 0), 0) / shopBundles.length
    : 0;

  const criticalAlertCount = alerts.filter(a => a.level === 'critical').length;
  const warningAlertCount = alerts.filter(a => a.level === 'warning').length;

  const chartData = trafficTrend.map((t: AggregatedTraffic) => ({
    label: t.timeKey ? t.timeKey.slice(5) : '-',
    进店客流: t.footfall,
    通行客流: Math.round(t.footfall * 1.3),
  }));

  const floorData = floorTraffic.map((f: FloorTrafficType) => ({
    floor: f.floorId,
    客流: f.footfall,
    坪效: Math.round(floorEfficiency.find(fe => fe.floorId === f.floorId)?.avgSalesPerSqmMonthly || 0),
  }));

  const categoryData = categoryEfficiency.slice(0, 8).map(c => ({
    category: c.category,
    坪效: Math.round(c.avgPinqiao || 0),
    销售额: Math.round(c.totalSales / 10000),
  }));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">经营驾驶舱</h1>
          <p className="text-sm text-slate-500 mt-1">实时监控商场客流、销售与经营健康度</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {criticalAlertCount > 0 && (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-100 text-rose-700 text-sm font-medium">
              <AlertTriangle size={14} />
              {criticalAlertCount} 条严重告警
            </span>
          )}
          {warningAlertCount > 0 && (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 text-amber-700 text-sm font-medium">
              <AlertTriangle size={14} />
              {warningAlertCount} 条警告
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          title="总客流"
          value={formatNumber(totalFootfall)}
          icon={<Users size={16} />}
          color="blue"
          change={trafficSummary?.weekendRatio ? trafficSummary.weekendRatio * 10 : undefined}
          subValue="人次"
        />
        <KpiCard
          title="总销售额"
          value={formatCurrency(totalSales)}
          icon={<DollarSign size={16} />}
          color="emerald"
          change={8.5}
        />
        <KpiCard
          title="订单数"
          value={formatNumber(totalOrders)}
          icon={<ShoppingBag size={16} />}
          color="violet"
          change={6.2}
          subValue="单"
        />
        <KpiCard
          title="客单价"
          value={formatCurrency(avgTicket)}
          icon={<TrendingUp size={16} />}
          color="amber"
          change={2.1}
        />
        <KpiCard
          title="整体转化率"
          value={(conversionRate * 100).toFixed(2)}
          icon={<Percent size={16} />}
          color="rose"
          change={1.8}
          suffix="%"
          subValue="进店→下单"
        />
        <KpiCard
          title="平均月坪效"
          value={formatNumber(Math.round(overallMonthlyPinqiao))}
          icon={<Clock size={16} />}
          color="slate"
          change={5.3}
          suffix=" 元/㎡/月"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <MetricTrendChart
            title="客流趋势"
            subtitle="每日进店客流与通行客流对比"
            data={chartData}
            series={[
              { key: '进店客流', name: '进店客流', color: '#10b981' },
              { key: '通行客流', name: '通行客流', color: '#3b82f6' },
            ]}
            xKey="label"
            chartType="area"
          />
        </div>
        <MetricTrendChart
          title="各楼层客流分布"
          subtitle="楼层客流对比（柱状）"
          data={floorData}
          series={[{ key: '客流', name: '客流', color: '#8b5cf6', type: 'bar' }]}
          xKey="floor"
          chartType="bar"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <MetricTrendChart
          title="品类坪效对比 TOP8"
          subtitle="元/㎡"
          data={categoryData}
          series={[{ key: '坪效', name: '坪效', color: '#f59e0b', type: 'bar' }]}
          xKey="category"
          chartType="bar"
        />
        <RankingList
          title="坪效红榜 TOP10"
          type="black"
          items={blackList as any}
        />
        <RankingList
          title="坪效黑榜 TOP10"
          type="red"
          items={redList as any}
        />
      </div>

      <AlertTable
        alerts={alerts.slice(0, 15)}
        title="最新告警"
        maxHeight="380px"
      />
    </div>
  );
};

export default Dashboard;
