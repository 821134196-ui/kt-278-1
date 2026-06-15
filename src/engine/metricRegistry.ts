import { IndicatorConfig, MetricCategory } from './config';
import { ShopMetric } from '../utils/mockData';

export interface MetricDefinition {
  id: string;
  name: string;
  formula: string;
  category: MetricCategory;
  unit: string;
  description: string;
  isPercentage?: boolean;
  higherIsBetter: boolean;
  calculator: (shop: ShopMetric, config: IndicatorConfig) => number;
  format?: (v: number) => string;
}

export class MetricRegistry {
  private metrics = new Map<string, MetricDefinition>();

  register(def: MetricDefinition): void {
    if (this.metrics.has(def.id)) {
      console.warn(`[MetricRegistry] 指标 ${def.id} 已存在，已覆盖`);
    }
    this.metrics.set(def.id, def);
  }

  unregister(id: string): boolean {
    return this.metrics.delete(id);
  }

  get(id: string): MetricDefinition | undefined {
    return this.metrics.get(id);
  }

  list(): MetricDefinition[] {
    return [...this.metrics.values()];
  }

  listByCategory(cat: MetricCategory): MetricDefinition[] {
    return this.list().filter((m) => m.category === cat);
  }

  ids(): string[] {
    return [...this.metrics.keys()];
  }

  has(id: string): boolean {
    return this.metrics.has(id);
  }

  calculate(id: string, shop: ShopMetric, config: IndicatorConfig): number {
    const m = this.metrics.get(id);
    if (!m) return NaN;
    return m.calculator(shop, config);
  }

  calculateAll(shop: ShopMetric, config: IndicatorConfig): Record<string, number> {
    const result: Record<string, number> = {};
    this.metrics.forEach((m) => {
      result[m.id] = m.calculator(shop, config);
    });
    return result;
  }
}

export const metricRegistry = new MetricRegistry();

export function createShopMetricBundle(
  shop: ShopMetric,
  config: IndicatorConfig
): ShopMetric & Record<string, any> {
  const extras = metricRegistry.calculateAll(shop, config);
  return { ...shop, ...extras } as ShopMetric & Record<string, any>;
}
