export type AlertLevel = 'critical' | 'warning' | 'info';
export type AlertType = 'low_traffic' | 'low_efficiency' | 'lease_expiry' | 'vacancy' | 'low_conversion' | 'high_refund';

export interface AlertDefinition {
  type: AlertType;
  name: string;
  description: string;
  defaultLevel: AlertLevel;
}

export const ALERT_DEFINITIONS: Record<AlertType, AlertDefinition> = {
  low_traffic: {
    type: 'low_traffic',
    name: '低客流告警',
    description: '店铺客流量低于预设阈值或低于同楼层平均水平',
    defaultLevel: 'warning',
  },
  low_efficiency: {
    type: 'low_efficiency',
    name: '低坪效告警',
    description: '店铺坪效低于预设阈值或位于整体排名后 X%',
    defaultLevel: 'critical',
  },
  lease_expiry: {
    type: 'lease_expiry',
    name: '租约到期提醒',
    description: '租约将在 N 天内到期，需提前续约或启动招商',
    defaultLevel: 'warning',
  },
  vacancy: {
    type: 'vacancy',
    name: '空铺预警',
    description: '店铺处于空置状态且空置期超过阈值',
    defaultLevel: 'critical',
  },
  low_conversion: {
    type: 'low_conversion',
    name: '低转化率告警',
    description: '进店转化率显著低于同类店铺平均水平',
    defaultLevel: 'warning',
  },
  high_refund: {
    type: 'high_refund',
    name: '高退款率告警',
    description: '退款率超过预设阈值，可能存在商品或服务质量问题',
    defaultLevel: 'info',
  },
};

export interface AlertRule<T = unknown> {
  type: AlertType;
  evaluate: (ctx: AlertContext, extra: T) => AlertResult | null;
}

export interface AlertContext {
  today: Date;
  periodDays: number;
}

export interface AlertResult {
  id: string;
  type: AlertType;
  level: AlertLevel;
  title: string;
  message: string;
  shopId?: string;
  floorId?: string;
  metricValue?: number;
  metricName?: string;
  threshold?: number;
  createdAt: Date;
  acknowledged: boolean;
}

export const LEVEL_COLOR: Record<AlertLevel, string> = {
  critical: 'bg-rose-500',
  warning: 'bg-amber-500',
  info: 'bg-sky-500',
};

export const LEVEL_TEXT_COLOR: Record<AlertLevel, string> = {
  critical: 'text-rose-700',
  warning: 'text-amber-700',
  info: 'text-sky-700',
};

export const LEVEL_BG_COLOR: Record<AlertLevel, string> = {
  critical: 'bg-rose-50 border-rose-200',
  warning: 'bg-amber-50 border-amber-200',
  info: 'bg-sky-50 border-sky-200',
};

export const LEVEL_LABEL: Record<AlertLevel, string> = {
  critical: '严重',
  warning: '警告',
  info: '提示',
};

export const TYPE_LABEL: Record<AlertType, string> = {
  low_traffic: '低客流',
  low_efficiency: '低坪效',
  lease_expiry: '租约到期',
  vacancy: '空铺',
  low_conversion: '低转化',
  high_refund: '高退款',
};
