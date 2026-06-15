import React from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
} from 'recharts';
import clsx from 'clsx';

export type ChartType = 'line' | 'area' | 'bar' | 'composed';

interface SeriesConfig {
  key: string;
  name: string;
  color?: string;
  type?: 'line' | 'bar' | 'area';
  yAxisId?: string;
}

interface MetricTrendChartProps {
  data: Array<Record<string, any>>;
  series: SeriesConfig[];
  xKey: string;
  title?: string;
  subtitle?: string;
  chartType?: ChartType;
  height?: number;
  showLegend?: boolean;
  showGrid?: boolean;
  stacked?: boolean;
  className?: string;
  leftYLabel?: string;
  rightYLabel?: string;
}

const DEFAULT_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

const MetricTrendChart: React.FC<MetricTrendChartProps> = ({
  data,
  series,
  xKey,
  title,
  subtitle,
  chartType = 'area',
  height = 280,
  showLegend = true,
  showGrid = true,
  stacked = false,
  className,
  leftYLabel,
  rightYLabel,
}) => {
  const hasMultipleYAxis = series.some((s) => s.yAxisId && s.yAxisId !== 'left');

  const renderSeries = () => {
    return series.map((s, idx) => {
      const color = s.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
      const effectiveType = s.type || (chartType === 'composed' ? (idx === 0 ? 'bar' : 'line') : chartType);

      if (effectiveType === 'bar') {
        return (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.name}
            fill={color}
            stackId={stacked ? 'stack' : undefined}
            radius={[4, 4, 0, 0]}
            yAxisId={s.yAxisId || 'left'}
          />
        );
      }
      if (effectiveType === 'line') {
        return (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.name}
            stroke={color}
            strokeWidth={2.5}
            dot={{ r: 3, strokeWidth: 2 }}
            activeDot={{ r: 5 }}
            yAxisId={s.yAxisId || 'left'}
          />
        );
      }
      return (
        <Area
          key={s.key}
          type="monotone"
          dataKey={s.key}
          name={s.name}
          stroke={color}
          strokeWidth={2}
          fill={color}
          fillOpacity={0.15}
          yAxisId={s.yAxisId || 'left'}
        />
      );
    });
  };

  const ChartComponent =
    chartType === 'bar' ? BarChart : chartType === 'line' ? LineChart : chartType === 'area' ? AreaChart : ComposedChart;

  return (
    <div className={clsx('bg-white rounded-xl p-5 border border-slate-200 shadow-sm', className)}>
      {(title || subtitle) && (
        <div className="mb-4">
          {title && <h3 className="text-base font-semibold text-slate-800">{title}</h3>}
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
      )}
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer>
          <ChartComponent data={data} margin={{ top: 10, right: hasMultipleYAxis ? 40 : 10, left: 0, bottom: 0 }}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />}
            <XAxis
              dataKey={xKey}
              tick={{ fontSize: 12, fill: '#64748b' }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 12, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
              label={leftYLabel ? { value: leftYLabel, angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 } : undefined}
            />
            {hasMultipleYAxis && (
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 12, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                label={rightYLabel ? { value: rightYLabel, angle: 90, position: 'insideRight', fill: '#64748b', fontSize: 11 } : undefined}
              />
            )}
            <Tooltip
              contentStyle={{
                backgroundColor: '#1e293b',
                border: 'none',
                borderRadius: '8px',
                color: '#f8fafc',
                fontSize: '12px',
                boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
              }}
              labelStyle={{ color: '#94a3b8', marginBottom: '4px', fontWeight: 600 }}
              itemStyle={{ padding: '2px 0' }}
            />
            {showLegend && (
              <Legend
                wrapperStyle={{ paddingTop: 12, fontSize: '12px' }}
                iconType="circle"
                iconSize={8}
              />
            )}
            {renderSeries()}
          </ChartComponent>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default MetricTrendChart;
