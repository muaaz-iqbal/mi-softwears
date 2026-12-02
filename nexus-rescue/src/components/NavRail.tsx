import React from 'react';
import {
  Activity,
  History,
  LayoutDashboard,
  Radar,
  Settings,
  Sparkles,
} from 'lucide-react';

export type ActiveAppView = 'dashboard' | 'scanner' | 'repair' | 'sessions';

interface NavRailProps {
  activeView: ActiveAppView;
  activeScanRunning: boolean;
  savedSessionCount: number;
  onChangeView: (view: ActiveAppView) => void;
  onOpenSmartClone: () => void;
  onOpenSettings: () => void;
}

export const NavRail: React.FC<NavRailProps> = ({
  activeView,
  activeScanRunning,
  savedSessionCount,
  onChangeView,
  onOpenSmartClone,
  onOpenSettings,
}) => {
  const navItems: Array<{
    id: ActiveAppView;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: string | number;
  }> = [
    { id: 'dashboard', label: 'Drives', icon: LayoutDashboard },
    {
      id: 'scanner',
      label: 'Scanner',
      icon: Radar,
      badge: activeScanRunning ? 'LIVE' : undefined,
    },
    { id: 'repair', label: 'AI Repair', icon: Sparkles },
    {
      id: 'sessions',
      label: 'Sessions',
      icon: History,
      badge: savedSessionCount > 0 ? savedSessionCount : undefined,
    },
  ];

  return (
    <nav className="w-16 bg-[#050914] border-r border-slate-800/90 flex flex-col items-center py-3 justify-between shrink-0 select-none z-20">
      <div className="flex flex-col items-center gap-2 w-full px-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onChangeView(item.id)}
              className={`relative w-full py-2.5 rounded-xl flex flex-col items-center gap-1 transition-all ${
                active
                  ? 'bg-gradient-to-b from-cyan-500/20 to-emerald-500/10 text-cyan-300 border border-cyan-400/40 shadow-[0_0_18px_rgba(34,211,238,0.15)]'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/80 border border-transparent'
              }`}
              title={item.label}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-cyan-400" />
              )}
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-semibold tracking-tight">{item.label}</span>
              {item.badge !== undefined && (
                <span className="absolute top-1 right-1 px-1 rounded-full text-[8px] font-bold bg-emerald-500 text-slate-950">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-2 w-full px-1.5">
        <button
          onClick={onOpenSmartClone}
          className="w-full py-2.5 rounded-xl flex flex-col items-center gap-1 text-slate-400 hover:text-emerald-300 hover:bg-slate-900/80 transition"
          title="S.M.A.R.T. Disk Health & Safe .IMG Cloner"
        >
          <Activity className="w-4 h-4 text-emerald-400" />
          <span className="text-[9px] font-semibold">Health</span>
        </button>

        <button
          onClick={onOpenSettings}
          className="w-full py-2.5 rounded-xl flex flex-col items-center gap-1 text-slate-400 hover:text-white hover:bg-slate-900/80 transition"
          title="Application Settings & System Info"
        >
          <Settings className="w-4 h-4" />
          <span className="text-[9px] font-semibold">Settings</span>
        </button>
      </div>
    </nav>
  );
};
