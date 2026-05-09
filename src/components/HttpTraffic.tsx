import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Activity, ShieldAlert, Cpu, Network } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { cn } from '../lib/utils';

const httpData = Array.from({ length: 20 }, (_, i) => ({
  time: `${i}m ago`,
  reqs: Math.floor(Math.random() * 500) + 200,
  blocked: Math.floor(Math.random() * 50) + 5,
}));

export default function HttpTraffic() {
  const [recentRequests, setRecentRequests] = useState<any[]>([]);

  useEffect(() => {
    const fetchTraffic = () => {
       fetch('/api/traffic')
         .then(res => res.json())
         .then(data => setRecentRequests(data))
         .catch(console.error);
    };
    fetchTraffic();
    const int = setInterval(fetchTraffic, 2000);
    return () => clearInterval(int);
  }, []);
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">HTTP Traffic Analyzer (WAF)</h2>
          <p className="text-sm text-slate-400">Deep packet inspection and application layer traffic monitoring.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-950 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center text-slate-200 font-medium">
              <Activity className="w-4 h-4 mr-2 text-emerald-400" />
              Live Traffic Rate
            </div>
            <div className="flex items-center text-xs space-x-4">
              <span className="flex items-center text-slate-300"><span className="w-2 h-2 rounded-full bg-blue-500 mr-1.5"></span>Allowed</span>
              <span className="flex items-center text-slate-300"><span className="w-2 h-2 rounded-full bg-rose-500 mr-1.5"></span>Blocked</span>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={httpData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                <XAxis dataKey="time" stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', color: '#f8fafc' }} />
                <Area type="monotone" dataKey="reqs" stroke="#3b82f6" fillOpacity={0.1} fill="#3b82f6" strokeWidth={2} />
                <Area type="monotone" dataKey="blocked" stroke="#f43f5e" fillOpacity={0.2} fill="#f43f5e" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5">
          <h3 className="font-medium text-slate-200 mb-4 flex items-center">
            <ShieldAlert className="w-4 h-4 mr-2 text-amber-500" />
            WAF Rule Triggers
          </h3>
          <div className="space-y-4">
            {[
              { rule: 'SQL Injection', count: 1245, percent: 45 },
              { rule: 'Cross Site Scripting', count: 854, percent: 30 },
              { rule: 'Bad Bots / Scanners', count: 432, percent: 15 },
              { rule: 'Directory Traversal', count: 210, percent: 10 },
            ].map((item, i) => (
              <div key={item.rule}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300">{item.rule}</span>
                  <span className="text-slate-500 font-mono">{item.count}</span>
                </div>
                <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${item.percent}%` }}
                    transition={{ delay: 0.2 + i * 0.1, duration: 0.8 }}
                    className="h-full bg-amber-500 rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 bg-slate-900/50 flex justify-between items-center">
          <h3 className="font-medium text-slate-200">Detected Malicious Payloads</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Method</th>
                <th className="px-5 py-3 font-medium">Path / URI</th>
                <th className="px-5 py-3 font-medium">Source IP</th>
                <th className="px-5 py-3 font-medium">Matched Rule</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {recentRequests.map((req, i) => (
                <motion.tr 
                  key={req.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="hover:bg-slate-900/50"
                >
                  <td className="px-5 py-3">
                    <span className={cn(
                      "px-2 py-0.5 rounded text-[10px] font-bold",
                      req.method === 'GET' ? "bg-blue-500/10 text-blue-400" : "bg-emerald-500/10 text-emerald-400"
                    )}>
                      {req.method}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-rose-400 truncate max-w-xs">{req.path}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-400">{req.ip}</td>
                  <td className="px-5 py-3 text-slate-300 text-xs">{req.rule}</td>
                  <td className="px-5 py-3">
                    <span className="px-2 py-0.5 border border-rose-500/30 bg-rose-500/10 text-rose-500 rounded text-xs font-medium">
                      Blocked ({req.status})
                    </span>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
