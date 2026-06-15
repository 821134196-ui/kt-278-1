import { ETLResult, FetchParams, PipelineStatus } from './types';
import { CameraAdapter } from './adapters/cameraAdapter';
import { POSAdapter } from './adapters/posAdapter';
import { LeaseAdapter } from './adapters/leaseAdapter';
import { daysBetween } from '../utils/dateUtils';
import {
  ShopTrafficRecord, generateShopTraffic, generateMotionRecords
} from '../utils/mockData';

export class ETLPipeline {
  private cameraAdapter: CameraAdapter;
  private posAdapter: POSAdapter;
  private leaseAdapter: LeaseAdapter;
  private cache: ETLResult | null = null;

  constructor() {
    this.cameraAdapter = new CameraAdapter();
    this.posAdapter = new POSAdapter();
    this.leaseAdapter = new LeaseAdapter();
  }

  async run(params: FetchParams): Promise<{ result: ETLResult; status: PipelineStatus }> {
  try {
    const days = Math.max(1, daysBetween(params.startDate, params.endDate) + 1);
    const master = this.leaseAdapter.fetchMasterData();
    const cameraRaw = await this.cameraAdapter.fetch(params);
    const posRaw = await this.posAdapter.fetch(params);
    const cameras = this.cameraAdapter.parse(cameraRaw);
    const posRecords = this.posAdapter.parse(posRaw);
    const shopTraffic: ShopTrafficRecord[] = generateShopTraffic(master.shops, params.startDate, days);
    const motions = generateMotionRecords(master.shops, params.startDate, days);
    const result: ETLResult = {
      cameras,
      shopTraffic,
      posRecords,
      motions,
      shops: master.shops,
      floors: master.floors,
      zones: master.zones,
      gates: master.gates,
      leases: master.leases,
      generatedAt: new Date(),
      dateRange: { start: params.startDate, end: params.endDate },
    };
    this.cache = result;
    return { result, status: 'success' };
  } catch (err) {
    console.error('[ETLPipeline] run error:', err);
    return {
      result: this.createEmpty(),
      status: 'error',
    };
  }
}

  private createEmpty(): ETLResult {
    return {
      cameras: [],
      shopTraffic: [],
      posRecords: [],
      motions: [],
      shops: [],
      floors: [],
      zones: [],
      gates: [],
      leases: [],
      generatedAt: new Date(),
      dateRange: { start: new Date(), end: new Date() },
    };
  }

  getCached(): ETLResult | null {
    return this.cache;
  }
}

export const etlPipeline = new ETLPipeline();
