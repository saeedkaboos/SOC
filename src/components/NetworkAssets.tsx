import React, { useState, useEffect } from 'react';
import { Database, Search, Server, Monitor, HardDrive, Wifi, ShieldAlert } from 'lucide-react';

export default function NetworkAssets() {
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/network-assets')
      .then(res => res.json())
      .then(data => {
        setAssets(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load network assets", err);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Database className="w-6 h-6 text-emerald-500" />
            Network Assets
          </h2>
          <p className="text-slate-400 text-sm mt-1">Discovered by `python-nmap` pipeline</p>
        </div>
        <div className="flex gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search IPs or Vendors..." 
              className="bg-slate-900 border border-slate-700 text-sm rounded-lg pl-9 pr-4 py-2 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 w-full sm:w-64 transition-colors"
            />
          </div>
          <button className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap">
            Scan Network
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-500/10 rounded-lg">
              <Server className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">Total Scanned</p>
              <p className="text-2xl font-bold text-slate-100">{assets.length > 0 ? '254' : '0'}</p>
            </div>
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/10 rounded-lg">
              <Monitor className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">Active Devices</p>
              <p className="text-2xl font-bold text-slate-100">{assets.filter(a => a.status === 'Active').length}</p>
            </div>
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-orange-500/10 rounded-lg">
              <ShieldAlert className="w-5 h-5 text-orange-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">Risky Devices (Exposed Ports)</p>
              <p className="text-2xl font-bold text-slate-100">{assets.filter(a => a.open_ports?.length > 0).length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-800/80 text-slate-400 uppercase text-xs">
              <tr>
                <th className="px-6 py-4 font-medium">IP & MAC</th>
                <th className="px-6 py-4 font-medium">OS Guess & Vendor</th>
                <th className="px-6 py-4 font-medium">Open Ports</th>
                <th className="px-6 py-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-500 italic">
                    Loading network assets...
                  </td>
                </tr>
              ) : assets.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-500 italic">
                    No assets found. Run a network scan.
                  </td>
                </tr>
              ) : (
                assets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-slate-800/80 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-mono text-emerald-400">{asset.ip_address}</div>
                      <div className="text-xs text-slate-500 mt-1">{asset.mac_address}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-200">{asset.os_guess}</div>
                      <div className="text-xs text-slate-500 mt-1">{asset.vendor}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-2">
                        {!asset.open_ports || asset.open_ports.length === 0 ? (
                          <span className="text-slate-500 text-xs italic">No open ports</span>
                        ) : (
                          asset.open_ports.map((p: any) => (
                            <span key={p.port} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono bg-slate-900 border border-slate-700 text-slate-300">
                              {p.port} <span className="text-slate-500 ml-1">({p.service})</span>
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                        asset.status === 'Active' 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}>
                        {asset.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
