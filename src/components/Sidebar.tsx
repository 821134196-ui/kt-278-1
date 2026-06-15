import React from 'react';
import { LayoutDashboard, Users, TrendingUp, Map, AlertTriangle, FileBarChart } from 'lucide-react';
import clsx from 'clsx';

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { path: '/', label: '经营驾驶舱', icon: <LayoutDashboard size={20} /> },
  { path: '/traffic', label: '客流分析', icon: <Users size={20} /> },
  { path: '/efficiency', label: '坪效分析', icon: <TrendingUp size={20} /> },
  { path: '/heatmap', label: '楼层热力图', icon: <Map size={20} /> },
  { path: '/alerts', label: '告警中心', icon: <AlertTriangle size={20} /> },
  { path: '/reports', label: '报表中心', icon: <FileBarChart size={20} /> },
];

interface SidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  alertCount?: number;
}

const Sidebar: React.FC<SidebarProps> = ({ currentPath, onNavigate, alertCount = 0 }) => {
  return (
    <aside className="w-60 bg-slate-900 text-white flex flex-col h-full">
      <div className="p-5 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center font-bold text-lg">
            M
          </div>
          <div>
            <h1 className="font-bold text-base">Mall Insights</h1>
            <p className="text-xs text-slate-400">商业综合体运营平台</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const isActive = currentPath === item.path;
          return (
            <button
              key={item.path}
              onClick={() => onNavigate(item.path)}
              className={clsx(
                'w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all',
                isActive
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              )}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.path === '/alerts' && alertCount > 0 && (
                <span className="ml-auto bg-rose-500 text-white text-xs px-2 py-0.5 rounded-full min-w-[20px] text-center">
                  {alertCount > 99 ? '99+' : alertCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      <div className="p-4 border-t border-slate-700 text-xs text-slate-500">
        <p>v1.0.0 · Data Studio</p>
      </div>
    </aside>
  );
};

export default Sidebar;
