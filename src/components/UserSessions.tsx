import React from 'react';
import { motion } from 'motion/react';
import { Users, Globe, Smartphone, Monitor, ShieldAlert, Activity, ArrowRightLeft } from 'lucide-react';

const mockSessions = [
  { id: 'sess_1', user: 'admin', ip: '192.168.1.5', location: 'Local Network', os: 'Windows 11', browser: 'Chrome', duration: '2h 15m', risk: 'Low', status: 'Active' },
  { id: 'sess_2', user: 'jdoe', ip: '45.33.22.11', location: 'United States', os: 'macOS', browser: 'Safari', duration: '45m', risk: 'Medium', status: 'Active', flag: 'New Location' },
  { id: 'sess_3', user: 'sconnors', ip: '10.0.0.12', location: 'VPN', os: 'Linux', browser: 'Firefox', duration: '5h 12m', risk: 'Low', status: 'Active' },
  { id: 'sess_4', user: 'unknown', ip: '185.220.101.44', location: 'Tor Network', os: 'Unknown', browser: 'Unknown', duration: '2m', risk: 'Critical', status: 'Terminated', flag: 'Tor Exit Node' },
  { id: 'sess_5', user: 'mjackson', ip: '82.11.43.1', location: 'United Kingdom', os: 'iOS 16', browser: 'Mobile Safari', duration: '12m', risk: 'Low', status: 'Active' },
];

export default function UserSessions() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">Behavior Analytics & Sessions</h2>
          <p className="text-sm text-slate-400">Monitor live user sessions and detect anomalous behavior like session hijacking or Tor usage.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center">
          <div className="p-3 bg-blue-500/10 rounded-lg text-blue-500 mr-4">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">42</div>
            <div className="text-xs text-slate-500 font-medium tracking-wide uppercase">Active Sessions</div>
          </div>
        </div>
        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center">
          <div className="p-3 bg-amber-500/10 rounded-lg text-amber-500 mr-4">
            <ArrowRightLeft className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">3</div>
            <div className="text-xs text-slate-500 font-medium tracking-wide uppercase">Concurrent Logins Detected</div>
          </div>
        </div>
        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex items-center">
          <div className="p-3 bg-rose-500/10 rounded-lg text-rose-500 mr-4">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-100">1</div>
            <div className="text-xs text-slate-500 font-medium tracking-wide uppercase">High Risk Sessions</div>
          </div>
        </div>
      </div>

      <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 bg-slate-900/50">
          <h3 className="font-medium text-slate-200">Live Session Tracking</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">User / IP</th>
                <th className="px-5 py-3 font-medium">Client Info</th>
                <th className="px-5 py-3 font-medium">Location</th>
                <th className="px-5 py-3 font-medium">Duration</th>
                <th className="px-5 py-3 font-medium">Risk Score</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {mockSessions.map((session, i) => (
                <motion.tr 
                  key={session.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className="hover:bg-slate-900/50 transition-colors"
                >
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-200">{session.user}</div>
                    <div className="text-xs text-slate-500 font-mono mt-0.5">{session.ip}</div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center text-slate-300">
                      {session.os.includes('iOS') || session.os.includes('Android') ? <Smartphone className="w-3.5 h-3.5 mr-2 text-slate-500" /> : <Monitor className="w-3.5 h-3.5 mr-2 text-slate-500" />}
                      <span className="text-xs">{session.os} • {session.browser}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center text-slate-300">
                      <Globe className="w-3.5 h-3.5 mr-2 text-slate-500" />
                      <span className="text-xs">{session.location}</span>
                    </div>
                    {session.flag && (
                      <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-rose-500/10 text-rose-400 border border-rose-500/20">
                        {session.flag}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-slate-400 text-xs">
                    {session.duration}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 bg-slate-800 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${
                          session.risk === 'Low' ? 'bg-emerald-500 w-1/4' : 
                          session.risk === 'Medium' ? 'bg-amber-500 w-1/2' : 'bg-rose-500 w-full'
                        }`}></div>
                      </div>
                      <span className="text-xs text-slate-400">{session.risk}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    {session.status === 'Active' ? (
                      <button className="text-xs font-medium text-rose-400 hover:text-white bg-rose-400/10 hover:bg-rose-500 transition-colors px-2.5 py-1.5 rounded outline-none w-full">
                        Kill Session
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500 font-medium px-2.5 py-1.5 border border-slate-800 rounded block text-center">Terminated</span>
                    )}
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
