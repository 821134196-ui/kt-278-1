import React from 'react';
import clsx from 'clsx';

export interface Column<T> {
  key: keyof T | string;
  title: string;
  width?: number | string;
  align?: 'left' | 'center' | 'right';
  render?: (value: any, row: T, index: number) => React.ReactNode;
  sortable?: boolean;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  rowKey?: keyof T | ((row: T) => string);
  title?: string;
  subtitle?: string;
  emptyText?: string;
  maxHeight?: string;
  striped?: boolean;
  hoverable?: boolean;
  className?: string;
  onRowClick?: (row: T) => void;
  headerClassName?: string;
}

function DataTable<T extends Record<string, any>>({
  columns,
  data,
  rowKey,
  title,
  subtitle,
  emptyText = '暂无数据',
  maxHeight,
  striped = true,
  hoverable = true,
  className,
  onRowClick,
  headerClassName,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = React.useState<string | null>(null);
  const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('asc');

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('desc');
    }
  };

  const sortedData = React.useMemo(() => {
    if (!sortKey) return data;
    return [...data].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortOrder === 'asc' ? va - vb : vb - va;
      }
      const sa = String(va ?? '');
      const sb = String(vb ?? '');
      return sortOrder === 'asc' ? sa.localeCompare(sb) : sb.localeCompare(sa);
    });
  }, [data, sortKey, sortOrder]);

  const getRowKey = (row: T, index: number): string => {
    if (typeof rowKey === 'function') return rowKey(row);
    if (rowKey) return String(row[rowKey]);
    return String(index);
  };

  return (
    <div className={clsx('bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden', className)}>
      {title && (
        <div className={clsx('px-5 py-3.5 border-b border-slate-100', headerClassName)}>
          <h3 className="font-semibold text-slate-800 text-sm">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
      )}
      <div style={maxHeight ? { maxHeight, overflowY: 'auto' } : undefined}>
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-slate-50 z-10">
            <tr>
              {columns.map((col) => (
                <th
                  key={String(col.key)}
                  style={{ width: col.width, textAlign: col.align || 'left' }}
                  className={clsx(
                    'px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider',
                    col.sortable && 'cursor-pointer select-none hover:text-slate-700',
                    col.className
                  )}
                  onClick={() => col.sortable && handleSort(String(col.key))}
                >
                  <div className={clsx('flex items-center gap-1', col.align === 'right' && 'justify-end', col.align === 'center' && 'justify-center')}>
                    {col.title}
                    {col.sortable && sortKey === col.key && (
                      <span className="text-emerald-600">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedData.map((row, idx) => (
              <tr
                key={getRowKey(row, idx)}
                className={clsx(
                  striped && idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50',
                  hoverable && onRowClick && 'cursor-pointer hover:bg-emerald-50/50 transition-colors'
                )}
                onClick={() => onRowClick?.(row)}
              >
                {columns.map((col) => {
                  const rawValue = row[col.key as keyof T];
                  const content = col.render ? col.render(rawValue, row, idx) : rawValue;
                  return (
                    <td
                      key={String(col.key)}
                      style={{ textAlign: col.align || 'left' }}
                      className={clsx('px-4 py-3 text-slate-700', col.className)}
                    >
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))}
            {sortedData.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-slate-400 text-sm">
                  {emptyText}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default DataTable;
