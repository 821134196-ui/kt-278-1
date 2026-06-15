import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useAlertStore } from '../store/useAlertStore';
import { GeneratedReport, ReportType, ReportContext } from '../reports/reportGenerator';
import { buildDailyReport } from '../reports/dailyReport';
import { buildWeeklyReport } from '../reports/weeklyReport';
import { buildMonthlyReport } from '../reports/monthlyReport';
import { buildLeasingReport } from '../reports/leasingReport';
import { exportReportToPDF } from '../reports/exporters/pdfExporter';
import { exportReportToExcel } from '../reports/exporters/excelExporter';

export function useBuildReport(type: ReportType): GeneratedReport | null {
  const { etlResult, shopBundles } = useAppStore();
  const { alerts } = useAlertStore();
  return useMemo(() => {
    if (!etlResult || !shopBundles.length) return null;
    const ctx: ReportContext = { type, etlResult, bundles: shopBundles, alerts };
    switch (type) {
      case 'daily': return buildDailyReport(ctx);
      case 'weekly': return buildWeeklyReport(ctx);
      case 'monthly': return buildMonthlyReport(ctx);
      case 'leasing': return buildLeasingReport(ctx);
    }
  }, [type, etlResult, shopBundles, alerts]);
}

export function useReportActions(): {
  exportPDF: (r: GeneratedReport) => void;
  exportExcel: (r: GeneratedReport) => void;
} {
  return {
    exportPDF: (r) => { if (r) exportReportToPDF(r); },
    exportExcel: (r) => { if (r) exportReportToExcel(r); },
  };
}
