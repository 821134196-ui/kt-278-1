import React, { useState } from 'react';
import Sidebar from './Sidebar';
import { useAlertStore } from '../store/useAlertStore';
import { Calendar, RefreshCw, Settings, Bell } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { formatDate } from '../utils/dateUtils';

interface LayoutProps {
  children: React.ReactNode;
  currentPath: string;
  onNavigate: (path: string) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, currentPath, onNavigate }) => {
  const { alerts } = useAlertStore();
  const { dateRange, pipelineStatus, runPipeline } = useAppStore();
  const [showSettings, setShowSettings] = useState(false);

  const unacknowledgedCount = alerts.filter((a) => !a.acknowledged).length;
  const isRunning = pipelineStatus === 'loading';

  return (
    <div className="flex h-screen bg-slate-100">
      <Sidebar currentPath={currentPath} onNavigate={onNavigate} alertCount={unacknowledgedCount} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-1.5 border border-slate-200">
              <Calendar size={16} className="text-slate-500" />
              <span className="text-sm text-slate-700 font-medium">
                {formatDate(dateRange.start)} — {formatDate(dateRange.end)}
              </span>
            </div>
            {pipelineStatus === 'error' && (
              <span className="text-xs bg-rose-50 text-rose-600 px-2 py-1 rounded">数据加载异常</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => runPipeline()}
              disabled={isRunning}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors disabled:opacity-50"
            >
              <RefreshCw size={14} className={isRunning ? 'animate-spin' : ''} />
              {isRunning ? '刷新中...' : '刷新数据'}
            </button>
            <button className="relative p-2 rounded-lg hover:bg-slate-100 transition-colors">
              <Bell size={18} className="text-slate-600" />
              {unacknowledgedCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full" />
              )}
            </button>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <Settings size={18} className="text-slate-600" />
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </div>
  );
};

export default Layout;
