import { DataSourceAdapter, FetchParams, RawData, AlignedRecord } from '../types';
import { POSRecord, generatePOSRecords, getShops } from '../../utils/mockData';
import { daysBetween, getDateKey, Granularity } from '../../utils/dateUtils';

export class POSAdapter implements DataSourceAdapter<POSRecord> {
  sourceId = 'pos';
  name = 'POS销售系统';

  async fetch(params: FetchParams): Promise<RawData[]> {
    const days = Math.max(1, daysBetween(params.startDate, params.endDate) + 1);
    const shops = getShops();
    const filtered = params.shopIds?.length ? shops.filter((s) => params.shopIds!.includes(s.id)) : shops;
    const records = generatePOSRecords(filtered, params.startDate, days);
    return records.map<RawData>((r) => ({
      sourceId: this.sourceId,
      timestamp: r.timestamp,
      payload: r,
    }));
  }

  parse(raw: RawData[]): POSRecord[] {
    return raw.map((r) => r.payload as POSRecord);
  }

  timeAlign(data: POSRecord[], granularity: Granularity): AlignedRecord[] {
    const map = new Map<string, AlignedRecord & { orderCount: number; salesAmount: number; refundsAmount: number; shopId?: string }>();
    data.forEach((r) => {
      const d = new Date(r.timestamp.replace(' ', 'T'));
      const key = getDateKey(d, granularity);
      if (!map.has(key)) {
        map.set(key, { timeKey: key, timestamp: d, orderCount: 0, salesAmount: 0, refundsAmount: 0 });
      }
      const agg = map.get(key)!;
      agg.orderCount += r.orderCount;
      agg.salesAmount += r.salesAmount;
      agg.refundsAmount += r.refundsAmount;
    });
    return [...map.values()].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }
}
