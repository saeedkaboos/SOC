import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ShieldAlert, Activity, Users, FileWarning, TerminalSquare } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '../lib/utils';

export default function DashboardOverview() {
  const [stats, setStats] = useState<any>({
    totalEvents: '142.5K',
    activeThreats: 24,
    blockedIps: 3492,
    activeSessions: 156
  });
  
  const [recentAlerts, setRecentAlerts] = useState<any[]>([]);

  const [hardwareData, setHardwareData] = useState<any[]>([
    { time: '...', cpu: 0, ram: 0, network: 0 },
    { time: '...', cpu: 0, ram: 0, network: 0 },
    { time: '...', cpu: 0, ram: 0, network: 0 },
  ]);

  useEffect(() => {
    fetch('/api/stats')
      .then(res => res.json())
      .then(data => setStats(data))
      .catch(console.error);

    fetch('/api/incidents')
      .then(res => res.json())
      .then(data => setRecentAlerts(data.slice(0, 4)))
      .catch(console.error);

    // Live SSE Updates for Stats and Alerts
    const actSse = new EventSource('/api/events');
    actSse.addEventListener('new_incident', (e) => {
       try {
          const inc = JSON.parse(e.data);
          setRecentAlerts(prev => [inc, ...prev].slice(0, 4));
          setStats((prev: any) => ({
             ...prev,
             activeThreats: prev.activeThreats + 1,
             totalEvents: (parseFloat(prev.totalEvents) + 0.1).toFixed(1) + 'K'
          }));
       } catch (e) {}
    });
    
    actSse.addEventListener('soar_action', (e) => {
       try {
          setStats((prev: any) => ({
             ...prev,
             blockedIps: prev.blockedIps + 1,
          }));
       } catch (e) {}
    });

    actSse.addEventListener('hardware_metrics', (e) => {
       try {
          const metrics = JSON.parse(e.data);
          setHardwareData(prev => {
             const newData = [...prev, { time: metrics.time, cpu: metrics.cpu, ram: metrics.ram, network: metrics.networkRx + metrics.networkTx }];
             if (newData.length > 20) newData.shift();
             return newData;
          });
       } catch (e) {}
    });

    return () => {
       actSse.close();
    }
  }, []);

  const networkData = [
    { time: '00:00', traffic: 400, anomalies: 24, blocks: 10 },
    { time: '04:00', traffic: 300, anomalies: 13, blocks: 5 },
    { time: '08:00', traffic: 800, anomalies: 45, blocks: 22 },
    { time: '12:00', traffic: 1200, anomalies: 85, blocks: 64 },
    { time: '16:00', traffic: 1500, anomalies: 120, blocks: 98 },
    { time: '20:00', traffic: 900, anomalies: 60, blocks: 45 },
    { time: '24:00', traffic: 600, anomalies: 35, blocks: 15 },
  ];

  const threatTypes = [
    { name: 'SQL Injection', count: 145 },
    { name: 'XSS', count: 89 },
    { name: 'Brute Force', count: 324 },
    { name: 'Path Traversal', count: 45 },
    { name: 'DDoS Attempt', count: 12 },
  ];
  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Events (24h)', value: stats?.totalEvents || '0', change: '+12%', icon: Activity, color: 'text-blue-500' },
          { label: 'Active Threats', value: stats?.activeThreats || '0', change: '-5', icon: ShieldAlert, color: 'text-rose-500' },
          { label: 'Blocked IPs', value: stats?.blockedIps || '0', change: '+142', icon: FileWarning, color: 'text-amber-500' },
          { label: 'Active Sessions', value: stats?.activeSessions || '0', change: '+24', icon: Users, color: 'text-emerald-500' },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div 
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-slate-950 border border-slate-800 p-5 rounded-xl shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-slate-400 text-sm font-medium">{stat.label}</p>
                  <p className="text-slate-100 text-2xl font-semibold mt-1">{stat.value}</p>
                </div>
                <div className={cn("p-2 rounded-lg bg-slate-900 border border-slate-800", stat.color)}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-xs">
                <span className={cn(
                  "font-medium",
                  stat.change.startsWith('+') && stat.icon !== ShieldAlert ? "text-emerald-400" : 
                  stat.change.startsWith('-') && stat.icon === ShieldAlert ? "text-emerald-400" : "text-rose-400"
                )}>
                  {stat.change}
                </span>
                <span className="text-slate-500 ml-2">vs previous 24h</span>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2 bg-slate-950 border border-slate-800 p-5 rounded-xl flex flex-col"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-slate-100 font-medium">Live Server Hardware & OS Metrics</h3>
            <div className="text-xs text-emerald-400 animate-pulse flex items-center">
              <span className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></span>
              Live Feed
            </div>
          </div>
          <div className="h-72 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hardwareData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorRam" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="time" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc', borderRadius: '8px' }}
                  itemStyle={{ fontSize: '13px' }}
                />
                <Area type="monotone" dataKey="cpu" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorCpu)" name="CPU Usage (%)" />
                <Area type="monotone" dataKey="ram" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorRam)" name="RAM Usage (%)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Top Threat Types */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="bg-slate-950 border border-slate-800 p-5 rounded-xl flex flex-col"
        >
          <h3 className="text-slate-100 font-medium mb-4">Threats by Type</h3>
          <div className="flex-1 w-full relative -left-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={threatTypes} margin={{ top: 0, right: 0, bottom: 0, left: 40}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                <XAxis type="number" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} hide />
                <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{fill: '#1e293b'}}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc', borderRadius: '8px' }}
                />
                <Bar dataKey="count" fill="#10b981" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Real-time Event Feed */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-800 flex justify-between items-center">
          <h3 className="text-slate-100 font-medium">Recent Security Alerts</h3>
          <button className="text-xs text-blue-400 hover:text-blue-300">View All</button>
        </div>
        <div className="divide-y divide-slate-800/50">
          {recentAlerts.map((alert) => (
            <div key={alert.id} className="p-4 hover:bg-slate-900/50 transition-colors flex items-center justify-between group">
              <div className="flex items-center space-x-4">
                <div className={cn(
                  "px-2 py-1 flex items-center justify-center rounded text-[10px] font-bold uppercase tracking-wider w-20 text-center",
                  alert.severity === 'Critical' ? "bg-rose-500/10 text-rose-500 border border-rose-500/20" :
                  alert.severity === 'High' ? "bg-amber-500/10 text-amber-500 border border-amber-500/20" :
                  "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                )}>
                  {alert.severity || alert.type}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200 group-hover:text-white transition-colors">{alert.title || alert.message}</p>
                  <div className="flex items-center mt-1 space-x-3 text-xs text-slate-500">
                    <span className="flex items-center"><TerminalSquare className="w-3 h-3 mr-1" /> {alert.ip}</span>
                    <span>•</span>
                    <span>{alert.created_at ? formatDistanceToNow(new Date(alert.created_at), {addSuffix: true}) : alert.time}</span>
                  </div>
                </div>
              </div>
              <button className="opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded text-xs font-medium">
                Investigate
              </button>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
