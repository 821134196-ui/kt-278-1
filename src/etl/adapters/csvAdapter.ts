import { DataSourceAdapter, FetchParams, RawData, AlignedRecord } from '../types';
import { CameraTrafficRecord, ShopTrafficRecord, POSRecord } from '../../utils/mockData';
import { getDateKey, Granularity } from '../../utils/dateUtils';

export type CSVRecordType = 'camera' | 'shop_traffic' | 'pos';

export class CSVAdapter implements DataSourceAdapter<CameraTrafficRecord | ShopTrafficRecord | POSRecord> {
  sourceId = 'csv';
  name = 'CSV文件导入';
  private recordType: CSVRecordType;

  constructor(type: CSVRecordType = 'camera') {
    this.recordType = type;
  }

  async fetch(params: FetchParams): Promise<RawData[]> {
    void params;
    return [];
  }

  parse(raw: RawData[]): (CameraTrafficRecord | ShopTrafficRecord | POSRecord)[] {
    return raw.map((r) => r.payload as CameraTrafficRecord | ShopTrafficRecord | POSRecord);
  }

  timeAlign(data: (CameraTrafficRecord | ShopTrafficRecord | POSRecord)[], granularity: Granularity): AlignedRecord[] {
    const map = new Map<string, AlignedRecord>();
    data.forEach((r) => {
      const d = new Date(r.timestamp.replace(' ', 'T'));
      const key = getDateKey(d, granularity);
      if (!map.has(key)) {
        map.set(key, { timeKey: key, timestamp: d } as AlignedRecord);
      }
      const agg = map.get(key)!;
      if ('inCount' in r) {
        agg.inCount = ((agg.inCount as number) || 0) + r.inCount;
        agg.outCount = ((agg.outCount as number) || 0) + r.outCount;
      }
      if ('footfall' in r && 'avgStayMinutes' in r) {
        agg.footfall = ((agg.footfall as number) || 0) + r.footfall;
        agg.staySum = ((agg.staySum as number) || 0) + r.footfall * r.avgStayMinutes;
      }
      if ('salesAmount' in r) {
        agg.orderCount = ((agg.orderCount as number) || 0) + r.orderCount;
        agg.salesAmount = ((agg.salesAmount as number) || 0) + r.salesAmount;
        agg.refundsAmount = ((agg.refundsAmount as number) || 0) + r.refundsAmount;
      }
    });
    return [...map.values()].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  parseCSV(text: string): (CameraTrafficRecord | ShopTrafficRecord | POSRecord)[] {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map((h) => h.trim());
    const records: (CameraTrafficRecord | ShopTrafficRecord | POSRecord)[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      const obj: Record<string, unknown> = {};
      headers.forEach((h, idx) => {
        const val = cols[idx];
        if (val === '' || val === undefined) { obj[h] = ''; return; }
        const num = Number(val);
        obj[h] = isNaN(num) ? val : num;
      });
      records.push(obj as unknown as CameraTrafficRecord | ShopTrafficRecord | POSRecord);
    }
    return records;
  }
}
