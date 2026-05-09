import React from 'react';
import { Shield, Activity, Search, AlertTriangle, Users, Settings, Database, Crosshair, TerminalSquare, LogOut, X, Wifi } from 'lucide-react';
import { cn } from '../lib/utils';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpen?: boolean;
  setIsOpen?: (open: boolean) => void;
}

const navItems = [
  { name: 'Overview', icon: Activity },
  { name: 'Incidents', icon: AlertTriangle },
  { name: 'Audit Logs', icon: Search },
  { name: 'User Sessions', icon: Users },
  { name: 'Network Assets', icon: Database },
  { name: 'Local Network Scanner', icon: Wifi },
  { name: 'HTTP Traffic', icon: Activity },
  { name: 'Threat Intel', icon: Crosshair },
  { name: 'Honeypot Traps', icon: TerminalSquare },
  { name: 'WAF Integrations', icon: Shield },
];

export default function Sidebar({ activeTab, setActiveTab, isOpen, setIsOpen }: SidebarProps) {
  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsOpen?.(false)}
        />
      )}
      <aside className={cn(
        "w-64 bg-slate-950 border-r border-slate-800 flex flex-col shrink-0 transition-transform duration-300 z-50",
        "fixed inset-y-0 left-0 md:relative md:translate-x-0 md:flex",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800 bg-slate-950/50 backdrop-blur-md">
          <div className="flex items-center">
            <Shield className="w-6 h-6 text-emerald-500 mr-3" />
            <span className="font-bold text-lg text-slate-100 tracking-tight">SecureSOC</span>
          </div>
          <button className="md:hidden text-slate-400 hover:text-slate-200" onClick={() => setIsOpen?.(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>
      
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          <div className="px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Analysis</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.name;
            return (
              <button
                key={item.name}
                onClick={() => {
                  setActiveTab(item.name);
                  if (window.innerWidth < 768) setIsOpen?.(false);
                }}
                className={cn(
                "w-full flex items-center px-3 py-2.5 rounded-lg text-sm transition-all duration-200 group text-left",
                isActive 
                  ? "bg-slate-800/80 text-emerald-400 font-medium" 
                  : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
              )}
            >
              <Icon className={cn(
                "w-4 h-4 mr-3 transition-colors", 
                isActive ? "text-emerald-400" : "text-slate-500 group-hover:text-slate-400"
              )} />
              {item.name}
            </button>
          );
        })}
        
        <div className="px-3 mt-8 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Configuration</div>
        <button 
          onClick={() => {
            setActiveTab('Detection Rules');
            if (window.innerWidth < 768) setIsOpen?.(false);
          }}
          className={cn(
            "w-full flex items-center px-3 py-2.5 rounded-lg text-sm transition-all text-left group",
            activeTab === 'Detection Rules' ? "bg-slate-800/80 text-emerald-400 font-medium" : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
          )}
        >
          <Shield className={cn("w-4 h-4 mr-3", activeTab === 'Detection Rules' ? "text-emerald-400" : "text-slate-500 group-hover:text-slate-400")} />
          Detection Rules
        </button>
        <button className="w-full flex items-center px-3 py-2.5 rounded-lg text-sm text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 transition-all text-left">
          <Settings className="w-4 h-4 mr-3 text-slate-500" />
          Settings
        </button>
      </div>

      <div className="p-4 border-t border-slate-800 bg-slate-900/50">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
            <span className="text-sm font-medium text-emerald-400">A</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-200 truncate">Admin User</p>
            <p className="text-xs text-slate-500 truncate">Superadmin Role</p>
          </div>
        </div>
        <button className="w-full flex items-center justify-center px-3 py-2 rounded-md border border-slate-700 hover:bg-slate-800 text-sm text-slate-400 transition-colors">
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </button>
      </div>
    </aside>
    </>
  );
}
