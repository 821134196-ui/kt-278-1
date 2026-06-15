import { DataSourceAdapter, FetchParams, RawData, AlignedRecord } from '../types';
import { Lease, Shop, getFloors, getZones, getShops, getLeases, getGates, Floor, Zone, Gate } from '../../utils/mockData';
import { Granularity, getDateKey } from '../../utils/dateUtils';

export interface MasterData {
  shops: Shop[];
  floors: Floor[];
  zones: Zone[];
  gates: Gate[];
  leases: Lease[];
}

export class LeaseAdapter implements DataSourceAdapter<Lease> {
  sourceId = 'lease';
  name = '租约与楼层平面数据';

  async fetch(params: FetchParams): Promise<RawData[]> {
    void params;
    const leases = getLeases(getShops());
    return leases.map<RawData>((r) => ({
      sourceId: this.sourceId,
      timestamp: r.endDate,
      payload: r,
    }));
  }

  parse(raw: RawData[]): Lease[] {
    return raw.map((r) => r.payload as Lease);
  }

  timeAlign(data: Lease[], granularity: Granularity): AlignedRecord[] {
    const map = new Map<string, AlignedRecord & { expiringCount: number; expiredCount: number }>();
    data.forEach((r) => {
      const d = new Date(r.endDate.replace(' ', 'T'));
      const key = getDateKey(d, granularity);
      if (!map.has(key)) {
        map.set(key, { timeKey: key, timestamp: d, expiringCount: 0, expiredCount: 0 });
      }
    });
    return [...map.values()].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  fetchMasterData(): MasterData {
    const shops = getShops();
    return {
      shops,
      floors: getFloors(),
      zones: getZones(),
      gates: getGates(),
      leases: getLeases(shops),
    };
  }
}
