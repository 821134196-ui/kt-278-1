import { create } from 'zustand';

export interface AlertConfig {
  lowTrafficThreshold: number;
  lowEfficiencyThreshold: number;
  lowEfficiencyPercentile: number;
  leaseExpiryDays: number;
  vacancyDays: number;
  enableLowTrafficAlert: boolean;
  enableLowEfficiencyAlert: boolean;
  enableLeaseExpiryAlert: boolean;
  enableVacancyAlert: boolean;
}

interface ConfigState {
  alertConfig: AlertConfig;
  setAlertConfig: (patch: Partial<AlertConfig>) => void;
  resetAlertConfig: () => void;
}

const DEFAULT_ALERT_CONFIG: AlertConfig = {
  lowTrafficThreshold: 30,
  lowEfficiencyThreshold: 300,
  lowEfficiencyPercentile: 0.15,
  leaseExpiryDays: 60,
  vacancyDays: 30,
  enableLowTrafficAlert: true,
  enableLowEfficiencyAlert: true,
  enableLeaseExpiryAlert: true,
  enableVacancyAlert: true,
};

export const useConfigStore = create<ConfigState>((set) => ({
  alertConfig: { ...DEFAULT_ALERT_CONFIG },
  setAlertConfig: (patch) => set((s) => ({ alertConfig: { ...s.alertConfig, ...patch } })),
  resetAlertConfig: () => set({ alertConfig: { ...DEFAULT_ALERT_CONFIG } }),
}));
