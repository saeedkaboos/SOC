import React, { useState, useEffect, useRef } from 'react';
import { Bell, Search as SearchIcon, Menu, ShieldAlert, AlertTriangle, Info, Bot } from 'lucide-react';
import { cn } from '../lib/utils';
import { formatDistanceToNow } from 'date-fns';

export default function Header({ activeTab, onMenuClick }: { activeTab: string, onMenuClick: () => void }) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([
    { id: '1', type: 'System', msg: 'System initialized. Monitoring traffic...', time: new Date().toISOString(), icon: Info, color: 'text-blue-500' }
  ]);
  const [unreadCounts, setUnreadCounts] = useState(0);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const actSse = new EventSource('/api/events');
    
    actSse.addEventListener('new_incident', (e) => {
      try {
        const inc = JSON.parse(e.data);
        setNotifications(prev => [{
           id: inc.id,
           type: inc.severity,
           msg: inc.title + ' from ' + inc.ip,
           time: inc.created_at || new Date().toISOString(),
           icon: inc.severity === 'Critical' ? ShieldAlert : AlertTriangle,
           color: inc.severity === 'Critical' ? 'text-rose-500' : 'text-amber-500'
        }, ...prev].slice(0, 10)); // Keep last 10
        setUnreadCounts(prev => prev + 1);
      } catch(err) {}
    });

    actSse.addEventListener('soar_action', (e) => {
      try {
        const action = JSON.parse(e.data);
        setNotifications(prev => [{
           id: Date.now().toString(),
           type: 'SOAR Action',
           msg: action.message,
           time: new Date().toISOString(),
           icon: Bot,
           color: 'text-emerald-500'
        }, ...prev].slice(0, 10));
        setUnreadCounts(prev => prev + 1);
      } catch(err) {}
    });

    return () => actSse.close();
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }
    if (showNotifications) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showNotifications]);

  return (
    <header className="h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-20">
      <div className="flex items-center">
        <button onClick={onMenuClick} className="md:hidden mr-4 p-2 text-slate-400 hover:text-slate-200 relative z-50">
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-semibold text-slate-100 hidden sm:block">{activeTab}</h1>
      </div>
      
      <div className="flex items-center space-x-4">
        <div className="relative hidden md:block w-64">
          <SearchIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input 
            type="text" 
            placeholder="Search events, IPs, analysts..." 
            className="w-full bg-slate-950 border border-slate-800 rounded-full pl-9 pr-4 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 transition-colors text-slate-300 placeholder:text-slate-600"
          />
        </div>
        
        <div className="relative z-50" ref={notifRef}>
          <button 
            onClick={() => {
               setShowNotifications(!showNotifications);
               if (!showNotifications) setUnreadCounts(0);
            }}
            className="relative p-2 text-slate-400 hover:text-slate-200 transition-colors rounded-full hover:bg-slate-800"
          >
            <Bell className="w-5 h-5" />
            {unreadCounts > 0 && (
               <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full border border-slate-900 font-bold flex items-center justify-center text-[8px] text-white">
                  {unreadCounts > 9 ? '9+' : unreadCounts}
               </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-slate-950 border border-slate-800 rounded-xl shadow-2xl overflow-hidden z-50">
              <div className="p-3 border-b border-slate-800 bg-slate-900/50 flex justify-between items-center">
                <span className="font-medium text-slate-200 text-sm">Real-time Alerts</span>
                <span onClick={() => setUnreadCounts(0)} className="text-xs text-blue-400 cursor-pointer hover:text-blue-300">Mark all read</span>
              </div>
              <div className="divide-y divide-slate-800/50 max-h-80 overflow-y-auto">
                {notifications.map(n => {
                  const Icon = n.icon;
                  return (
                    <div key={n.id} className="p-3 hover:bg-slate-900/50 transition-colors cursor-pointer flex gap-3">
                      <Icon className={cn("w-5 h-5 shrink-0 mt-0.5", n.color)} />
                      <div>
                        <div className="text-sm font-medium text-slate-200 leading-snug">{n.msg}</div>
                        <div className="text-xs text-slate-500 mt-1">{formatDistanceToNow(new Date(n.time), { addSuffix: true })}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="p-2 border-t border-slate-800 text-center bg-slate-950">
                <button className="text-xs font-medium text-slate-400 hover:text-slate-300">Live stream connected</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
