import { Granularity } from '../utils/dateUtils';
import {
  Floor, Zone, Shop, Lease, Gate,
  CameraTrafficRecord, ShopTrafficRecord, POSRecord, MotionRecord
} from '../utils/mockData';

export interface FetchParams {
  startDate: Date;
  endDate: Date;
  granularity?: Granularity;
  shopIds?: string[];
  floorIds?: string[];
}

export interface RawData {
  sourceId: string;
  timestamp: string;
  payload: unknown;
}

export interface AlignedRecord {
  timeKey: string;
  timestamp: Date;
  [key: string]: unknown;
}

export interface ETLResult {
  cameras: CameraTrafficRecord[];
  shopTraffic: ShopTrafficRecord[];
  posRecords: POSRecord[];
  motions: MotionRecord[];
  shops: Shop[];
  floors: Floor[];
  zones: Zone[];
  gates: Gate[];
  leases: Lease[];
  generatedAt: Date;
  dateRange: { start: Date; end: Date };
}

export interface DataSourceAdapter<T> {
  sourceId: string;
  name: string;
  fetch: (params: FetchParams) => Promise<RawData[]>;
  parse: (raw: RawData[]) => T[];
  timeAlign: (data: T[], granularity: Granularity) => AlignedRecord[];
}

export type PipelineStatus = 'idle' | 'loading' | 'success' | 'error';
