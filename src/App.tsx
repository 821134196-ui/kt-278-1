import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import TrafficAnalysis from './pages/TrafficAnalysis';
import EfficiencyAnalysis from './pages/EfficiencyAnalysis';
import HeatmapPage from './pages/HeatmapPage';
import AlertCenter from './pages/AlertCenter';
import ReportCenter from './pages/ReportCenter';
import { useAppStore } from './store/useAppStore';
import { useAlertStore } from './store/useAlertStore';

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const { runPipeline, pipelineStatus, etlResult } = useAppStore();
  const { generateAlerts } = useAlertStore();
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const init = async () => {
      await runPipeline();
      setInitialized(true);
    };
    init();
  }, [runPipeline]);

  useEffect(() => {
    if (etlResult && initialized) {
      generateAlerts();
    }
  }, [etlResult, initialized, generateAlerts]);

  if (!initialized || pipelineStatus === 'running') {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
        <div className="mb-8 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center font-bold text-3xl mb-4 shadow-lg shadow-emerald-500/30">
            M
          </div>
          <h1 className="text-2xl font-bold mb-2">Mall Insights</h1>
          <p className="text-sm text-slate-400">商业综合体经营健康度分析平台</p>
        </div>
        <div className="flex items-center gap-3 bg-slate-800/50 backdrop-blur px-5 py-3 rounded-xl border border-slate-700">
          <Loader2 className="animate-spin text-emerald-400" size={20} />
          <span className="text-sm text-slate-300">
            {pipelineStatus === 'loading' ? '正在接入与处理数据...' : '初始化系统...'}
          </span>
        </div>
        <p className="mt-6 text-xs text-slate-500 max-w-md text-center">
          ETL Pipeline: 客流相机 / POS / 租约 / 主数据 → 时间对齐 → 指标计算 → 渲染
        </p>
      </div>
    );
  }

  if (pipelineStatus === 'error') {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-slate-100">
        <div className="bg-white rounded-2xl p-8 shadow-lg text-center max-w-md border border-slate-200">
          <div className="w-16 h-16 rounded-full bg-rose-100 flex items-center justify-center mx-auto mb-4">
            <span className="text-rose-500 text-2xl font-bold">!</span>
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">数据加载失败</h2>
          <p className="text-sm text-slate-500 mb-5">ETL Pipeline 执行异常，请检查数据源或稍后重试。</p>
          <button
            onClick={() => runPipeline()}
            className="px-5 py-2 bg-emerald-500 text-white rounded-lg font-medium hover:bg-emerald-600 transition-colors shadow-sm"
          >
            重新加载
          </button>
        </div>
      </div>
    );
  }

  const pageElement = (path: string) => {
    switch (path) {
      case '/': return <Dashboard />;
      case '/traffic': return <TrafficAnalysis />;
      case '/efficiency': return <EfficiencyAnalysis />;
      case '/heatmap': return <HeatmapPage />;
      case '/alerts': return <AlertCenter />;
      case '/reports': return <ReportCenter />;
      default: return <Dashboard />;
    }
  };

  return (
    <Layout currentPath={location.pathname} onNavigate={(p) => navigate(p)}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/traffic" element={<TrafficAnalysis />} />
        <Route path="/efficiency" element={<EfficiencyAnalysis />} />
        <Route path="/heatmap" element={<HeatmapPage />} />
        <Route path="/alerts" element={<AlertCenter />} />
        <Route path="/reports" element={<ReportCenter />} />
        <Route path="*" element={<Dashboard />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

