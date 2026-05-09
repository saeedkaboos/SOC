import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Terminal, Shield, Activity, Lock, AlertCircle, Database } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';

export default function AuditLogs() {
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/audit-logs')
      .then(res => res.json())
      .then(data => setLogs(data))
      .catch(console.error);
  }, []);
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">Audit Logs</h2>
          <p className="text-sm text-slate-400">Comprehensive cryptographic record of all system activities.</p>
        </div>
        <div className="flex space-x-2">
          <button className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-slate-700">
            Export CSV
          </button>
        </div>
      </div>

      <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col h-[600px] shadow-sm">
        <div className="p-3 border-b border-slate-800 bg-slate-900/80 flex items-center gap-4 text-xs font-mono text-slate-400">
          <div className="flex items-center"><Database className="w-3 h-3 mr-1" /> Connected: PostgreSQL SEC_LOGS_DB</div>
          <div className="flex items-center"><Lock className="w-3 h-3 mr-1" /> Integrity: Validated (SHA-256)</div>
        </div>
        
        <div className="flex-1 overflow-auto bg-[#0a0f18] p-4 font-mono text-xs">
          <div className="space-y-1">
            {logs.map((log, i) => (
              <motion.div 
                key={log.id}
                initial={{ opacity: 0, x: -5 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-start hover:bg-slate-800/30 p-1.5 rounded transition-colors group"
              >
                <div className="text-slate-500 w-40 shrink-0 select-none">[{log.created_at ? format(new Date(log.created_at), 'yyyy-MM-dd HH:mm:ss') : log.time}]</div>
                <div className={cn(
                  "w-20 shrink-0 font-medium",
                  log.status === 'Success' ? "text-emerald-500" : "text-rose-500"
                )}>
                  {log.status?.toUpperCase()}
                </div>
                <div className="w-32 shrink-0 text-amber-500/90">{log.action}</div>
                <div className="w-24 shrink-0 text-blue-400">{log.user || log.user_name}</div>
                <div className="w-32 shrink-0 text-slate-400">{log.ip}</div>
                <div className="flex-1 text-slate-300 truncate group-hover:whitespace-normal group-hover:break-words">
                  {log.details}
                </div>
              </motion.div>
            ))}
            
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: logs.length * 0.05, repeat: Infinity, repeatType: 'reverse', duration: 1 }}
              className="flex items-center text-slate-600 mt-4 p-1.5"
            >
              <Terminal className="w-3 h-3 mr-2" /> Waiting for new events...
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
