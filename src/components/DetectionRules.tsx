import React from 'react';
import { Shield, FileJson, AlertCircle } from 'lucide-react';

const RULES = [
  { id: '1a2b3c', title: 'XSS Attempt Detected', logsource: 'web', level: 'High', description: 'Detects cross-site scripting payload keywords such as <script> or javascript:' },
  { id: '4d5e6f', title: 'SQL Injection Attempt', logsource: 'web', level: 'Critical', description: 'Detects SQLi keywords like UNION SELECT, DROP TABLE, or --' },
  { id: '7g8h9i', title: 'Path Traversal Array', logsource: 'web', level: 'High', description: 'Detects path traversal sequences like ../ and /etc/passwd' },
  { id: 'ssh001', title: 'SSH Brute Force Attempt', logsource: 'syslog', level: 'Medium', description: 'Detects multiple failed password attempts on SSHd' }
];

export default function DetectionRules() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Shield className="w-6 h-6 text-indigo-500" />
            Detection Rules
          </h2>
          <p className="text-slate-400 text-sm mt-1">Sigma & YARA Rule Engine Integration</p>
        </div>
        <button className="bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap">
          + Add Sigma Rule
        </button>
      </div>

      <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 flex gap-3 items-start">
        <AlertCircle className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
        <div className="text-sm text-blue-200">
          <p className="font-medium text-blue-100 mb-1">Active Python Engine Sync</p>
          <p>These rules map to the <code className="bg-blue-950 px-1 rounded text-blue-300">sigma_web_rules.yml</code> file used by the Python engine running on the backend.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {RULES.map(rule => (
          <div key={rule.id} className="bg-slate-800/50 border border-slate-700 p-5 rounded-xl flex flex-col items-start gap-4 hover:border-slate-600 transition-colors">
            <div className="flex items-start justify-between w-full">
              <div className="flex items-center gap-2">
                <FileJson className="w-4 h-4 text-slate-500" />
                <span className="font-mono text-xs text-slate-500">{rule.id}</span>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                rule.level === 'Critical' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                rule.level === 'High' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' :
                'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
              }`}>
                {rule.level}
              </span>
            </div>
            
            <div>
              <h3 className="text-slate-100 font-semibold mb-1">{rule.title}</h3>
              <p className="text-sm text-slate-400 line-clamp-2">{rule.description}</p>
            </div>
            
            <div className="mt-auto pt-4 border-t border-slate-700/50 w-full flex justify-between items-center text-xs">
              <span className="text-slate-500">Log Source</span>
              <span className="bg-slate-900 px-2 py-1 rounded text-slate-300 border border-slate-800 font-mono">
                {rule.logsource}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
