import { DataSourceAdapter, FetchParams, RawData, AlignedRecord } from '../types';
import { CameraTrafficRecord, generateCameraTraffic } from '../../utils/mockData';
import { daysBetween, getDateKey, Granularity } from '../../utils/dateUtils';

export class CameraAdapter implements DataSourceAdapter<CameraTrafficRecord> {
  sourceId = 'camera';
  name = '客流相机/闸机';

  async fetch(params: FetchParams): Promise<RawData[]> {
    const days = Math.max(1, daysBetween(params.startDate, params.endDate) + 1);
    const records = generateCameraTraffic(params.startDate, days);
    return records.map<RawData>((r) => ({
      sourceId: this.sourceId,
      timestamp: r.timestamp,
      payload: r,
    }));
  }

  parse(raw: RawData[]): CameraTrafficRecord[] {
    return raw.map((r) => r.payload as CameraTrafficRecord);
  }

  timeAlign(data: CameraTrafficRecord[], granularity: Granularity): AlignedRecord[] {
    const map = new Map<string, AlignedRecord & { inCount: number; outCount: number; footfall: number }>();
    data.forEach((r) => {
      const d = new Date(r.timestamp.replace(' ', 'T'));
      const key = getDateKey(d, granularity);
      if (!map.has(key)) {
        map.set(key, { timeKey: key, timestamp: d, inCount: 0, outCount: 0, footfall: 0 });
      }
      const agg = map.get(key)!;
      agg.inCount += r.inCount;
      agg.outCount += r.outCount;
    });
    map.forEach((v) => { v.footfall = v.inCount + v.outCount; });
    return [...map.values()].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }
}
