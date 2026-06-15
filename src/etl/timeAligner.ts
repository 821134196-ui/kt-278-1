import { AlignedRecord } from './types';
import { Granularity, generateDateRange, getDateKey, formatDate } from '../utils/dateUtils';
import { ShopTrafficRecord, generateShopTraffic, Shop } from '../utils/mockData';

export function fillMissingBuckets<T extends AlignedRecord>(
  data: T[],
  start: Date,
  end: Date,
  granularity: Granularity,
  defaults: Partial<T> = {} as Partial<T>
): T[] {
  const range = generateDateRange(start, end, granularity);
  const map = new Map(data.map((d) => [d.timeKey, d]));
  return range.map((d) => {
    const key = getDateKey(d, granularity);
    const existing = map.get(key);
    if (existing) return existing;
    return {
      timeKey: key,
      timestamp: d,
      ...defaults,
    } as T;
  });
}

export interface ShopTrafficAligned extends AlignedRecord {
  shopId: string;
  footfall: number;
  avgStayMinutes: number;
  staySum: number;
}

export function alignShopTraffic(
  records: ShopTrafficRecord[],
  shops: Shop[],
  start: Date,
  end: Date,
  granularity: Granularity
): ShopTrafficAligned[] {
  const map = new Map<string, ShopTrafficAligned>();
  records.forEach((r) => {
    const d = new Date(r.timestamp.replace(' ', 'T'));
    const key = `${r.shopId}|${getDateKey(d, granularity)}`;
    if (!map.has(key)) {
      map.set(key, {
        timeKey: key,
        timestamp: d,
        shopId: r.shopId,
        footfall: 0,
        avgStayMinutes: 0,
        staySum: 0,
      });
    }
    const agg = map.get(key)!;
    agg.footfall += r.footfall;
    agg.staySum += r.footfall * r.avgStayMinutes;
  });
  const items = [...map.values()];
  items.forEach((i) => {
    i.avgStayMinutes = i.footfall > 0 ? i.staySum / i.footfall : 0;
  });
  void shops;
  void start;
  void end;
  return items.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

export function deduplicateByKey<T extends { timeKey: string }>(arr: T[]): T[] {
  const map = new Map<string, T>();
  arr.forEach((item) => {
    if (!map.has(item.timeKey)) map.set(item.timeKey, item);
  });
  return [...map.values()];
}

export function normalizeTimestamp(ts: string): string {
  let t = ts.replace(/\//g, '-');
  if (t.length === 10) t += ' 00:00:00';
  return t;
}

export function formatShortLabel(r: AlignedRecord, granularity: Granularity): string {
  const d = r.timestamp;
  if (granularity === 'hour') return formatDate(d, 'HH:00');
  if (granularity === 'day') return formatDate(d, 'MM-DD');
  if (granularity === 'week') return formatDate(d, 'MM-DD') + '周';
  return formatDate(d, 'YYYY-MM');
}
