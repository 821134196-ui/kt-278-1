import { useEffect, useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useAlertStore } from '../store/useAlertStore';
import { AlertResult } from '../alerts/alertConfig';
import { countAlertsByLevel } from '../alerts/alertEngine';

export function useAlerts(): {
  alerts: AlertResult[];
  counts: { critical: number; warning: number; info: number };
  unacknowledged: number;
  generate: () => void;
  generateAlerts: () => void;
  acknowledge: (id: string) => void;
  acknowledgeAll: () => void;
  ignore: (id: string) => void;
  lastGenerated: Date | null;
};
export function useAlerts(): any {
  const { etlResult, shopBundles } = useAppStore();
  const { alerts, generateAlerts, acknowledge, acknowledgeAll, ignore, lastGenerated } = useAlertStore();
  useEffect(() => {
    if (etlResult && shopBundles.length > 0 && !lastGenerated) {
      generateAlerts();
    }
  }, [etlResult, shopBundles, lastGenerated, generateAlerts]);

  const counts = useMemo(() => countAlertsByLevel(alerts), [alerts]);
  const unacknowledged = useMemo(() => alerts.filter((a) => !a.acknowledged).length, [alerts]);
  return { alerts, counts, unacknowledged, generate: generateAlerts, acknowledge, acknowledgeAll, ignore, lastGenerated, generateAlerts };
}

export function useAlertsByShop(): Record<string, AlertResult[]>;
export function useAlertsByShop(shopId: string | null): AlertResult[];
export function useAlertsByShop(shopId?: string | null): any {
  const { alerts } = useAlertStore();
  return useMemo(() => {
    if (shopId === null || shopId === undefined) {
      const map: Record<string, AlertResult[]> = {};
      alerts.forEach((a) => {
        if (a.shopId) {
          map[a.shopId] = map[a.shopId] || [];
          map[a.shopId].push(a);
        }
      });
      return map;
    }
    return alerts.filter((a) => a.shopId === shopId);
  }, [alerts, shopId]);
}
