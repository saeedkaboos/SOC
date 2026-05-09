import React from 'react';
import { TerminalSquare, Target, Ghost, ServerCrash } from 'lucide-react';

const TRAPS = [
  { path: '/admin/config.bak', hits: 142, last_hit: '2 mins ago', type: 'Database Backup Trap' },
  { path: '/api/v1/users/export', hits: 87, last_hit: '1 hr ago', type: 'PII Export Canary' },
  { path: '/.env', hits: 1056, last_hit: 'Just now', type: 'Env Variables Scraper Trap' },
];

const RECENT_HITS = [
  { id: 1, ip: '185.15.22.10', trap: '/.env', time: 'Just now', intel: 'AbuseIPDB Score: 100%' },
  { id: 2, ip: '45.10.11.1', trap: '/admin/config.bak', time: '2 mins ago', intel: 'Tor Exit Node' },
  { id: 3, ip: '192.168.1.102', trap: '/api/v1/users/export', time: '1 hr ago', intel: 'Internal Scan' },
];

export default function HoneypotTraps() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <TerminalSquare className="w-6 h-6 text-fuchsia-500" />
            Honeypot Traps
          </h2>
          <p className="text-slate-400 text-sm mt-1">Isolated Deception Module (Tarpitting & Canary Tokens)</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-700 bg-slate-800/80">
              <h3 className="font-semibold text-slate-100 flex items-center gap-2">
                <Target className="w-4 h-4 text-fuchsia-400" />
                Active Deception Endpoints
              </h3>
            </div>
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-800/40 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Trap Endpoint</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Total Hits</th>
                  <th className="px-4 py-3 font-medium">Last Hit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {TRAPS.map((trap, i) => (
                  <tr key={i} className="hover:bg-slate-800/80 transition-colors">
                    <td className="px-4 py-3 font-mono text-fuchsia-400">{trap.path}</td>
                    <td className="px-4 py-3 text-slate-400">{trap.type}</td>
                    <td className="px-4 py-3 font-medium text-slate-200">{trap.hits.toLocaleString()}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{trap.last_hit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-700 bg-slate-800/80">
              <h3 className="font-semibold text-slate-100 flex items-center gap-2">
                <Ghost className="w-4 h-4 text-red-400" />
                Recent Trap Collisions
              </h3>
            </div>
            <div className="p-4 bg-slate-900/50">
              <div className="space-y-3">
                {RECENT_HITS.map((hit) => (
                  <div key={hit.id} className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3 bg-slate-800 border border-slate-700 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      <div>
                        <div className="text-sm font-mono text-slate-200">{hit.ip}</div>
                        <div className="text-xs text-slate-500 mt-0.5">Triggered: <span className="text-fuchsia-400">{hit.trap}</span></div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-semibold text-red-400 bg-red-400/10 border border-red-400/20 px-2 py-1 rounded">
                        {hit.intel}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">{hit.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
            <div className="w-12 h-12 bg-fuchsia-500/10 border border-fuchsia-500/20 rounded-xl flex items-center justify-center mb-4">
              <ServerCrash className="w-6 h-6 text-fuchsia-400" />
            </div>
            <h3 className="text-base font-semibold text-slate-100 mb-2">Tarpit Module Active</h3>
            <p className="text-sm text-slate-400 leading-relaxed mb-4">
              The honeypot is currently introducing a <span className="text-slate-200 font-mono text-xs bg-slate-900 px-1 rounded">2000ms</span> delay (Tarpitting) to all deceptive endpoint requests to tie up automated vulnerability scanners.
            </p>
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs text-slate-500 space-y-1">
              <div className="flex justify-between">
                <span>Wasted Attacker Time:</span>
                <span className="text-emerald-400 font-medium">~45 mins today</span>
              </div>
              <div className="flex justify-between">
                <span>Blocked IPs:</span>
                <span className="text-slate-300">14</span>
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
