import { create } from 'zustand';
import { AlertResult } from '../alerts/alertConfig';
import { runAlertEngine } from '../alerts/alertEngine';
import { useAppStore } from './useAppStore';
import { useConfigStore } from './useConfigStore';
import { daysBetween } from '../utils/dateUtils';

interface AlertState {
  alerts: AlertResult[];
  lastGenerated: Date | null;
  generateAlerts: () => void;
  acknowledge: (id: string) => void;
  acknowledgeAll: () => void;
  ignore: (id: string) => void;
}

export const useAlertStore = create<AlertState>((set, get) => ({
  alerts: [],
  lastGenerated: null,

  generateAlerts: () => {
    const app = useAppStore.getState();
    const cfg = useConfigStore.getState();
    if (!app.etlResult) return;
    const today = new Date(2026, 5, 15);
    const periodDays = Math.max(1, daysBetween(app.dateRange.start, app.dateRange.end) + 1);
    const alerts = runAlertEngine({
      etlResult: app.etlResult,
      shopBundles: app.shopBundles,
      alertConfig: cfg.alertConfig,
      today,
      periodDays,
    });
    set({ alerts, lastGenerated: new Date() });
  },

  acknowledge: (id) => set((s) => ({
    alerts: s.alerts.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)),
  })),

  acknowledgeAll: () => set((s) => ({
    alerts: s.alerts.map((a) => ({ ...a, acknowledged: true })),
  })),

  ignore: (id) => set((s) => ({
    alerts: s.alerts.filter((a) => a.id !== id),
  })),
}));
