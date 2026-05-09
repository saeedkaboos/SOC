import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Crosshair, Globe, ShieldAlert, AlertTriangle, Fingerprint, Loader2, ShieldCheck } from 'lucide-react';
import { cn } from '../lib/utils';

export default function ThreatIntel() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch('/api/threat-intel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch threat intel');
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">Live OSINT & Threat Intelligence</h2>
          <p className="text-sm text-slate-400">Perform deep active reconnaissance across real IPs, domains, and email endpoints. We fetch live Reverse DNS, MX/TXT records, Spamhaus RBLs, and disposable checks.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col items-center justify-center min-h-[300px] relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-500 via-slate-900 to-slate-950"></div>
          
          <Globe className="w-32 h-32 text-blue-500/20 absolute opacity-50" />
          
          <div className="relative z-10 w-full mb-6">
            <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider text-center flex items-center justify-center">
              <Crosshair className="w-4 h-4 mr-2" />
              Active Target Reconnaissance
            </h3>
          </div>
          
          <div className="relative z-10 w-full max-w-md">
            <div className="flex">
              <input 
                type="text" 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
                placeholder="Enter IP (e.g. 8.8.8.8), Domain, or Email" 
                className="flex-1 bg-slate-900 border border-slate-700 rounded-l-lg px-4 py-3 text-sm focus:outline-none focus:border-blue-500 text-slate-200 placeholder:text-slate-600 font-mono"
              />
              <button 
                onClick={handleAnalyze}
                disabled={loading || !query.trim()}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-blue-600 px-6 py-3 flex items-center justify-center rounded-r-lg font-medium text-white transition-colors min-w-[100px]"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Analyze'}
              </button>
            </div>
            {error && (
              <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg text-center">
                {error}
              </div>
            )}
            {!error && !result && (
               <div className="mt-4 text-xs text-slate-500 text-center">
                 Powered by OSINT & Threat Feeds
               </div>
            )}
          </div>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-800 bg-slate-900/50">
            <h3 className="font-medium text-slate-200 flex items-center">
              <ShieldAlert className="w-4 h-4 mr-2 text-rose-500" />
              Analysis Results
            </h3>
          </div>
          <div className="flex-1 overflow-auto p-4 space-y-3 relative">
             {!result && !loading && (
                <div className="absolute inset-0 flex items-center justify-center text-slate-500 text-sm">
                   Awaiting query...
                </div>
             )}
             {loading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-blue-400 gap-3">
                   <Loader2 className="w-6 h-6 animate-spin" />
                   <span className="text-sm">Analyzing intelligence feeds...</span>
                </div>
             )}
             {result && (
                <div className="space-y-4">
                  <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                     <div>
                        <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">{result.type}</div>
                        <div className="text-lg font-mono text-slate-200">{result.query}</div>
                     </div>
                     <span className={cn(
                        "px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider border",
                        result.risk_level === 'Critical' ? "bg-red-500/20 text-red-400 border-red-500/30" :
                        result.risk_level === 'High' ? "bg-orange-500/20 text-orange-400 border-orange-500/30" :
                        result.risk_level === 'Medium' ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" :
                        "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                      )}>
                        {result.risk_level} Risk
                     </span>
                  </div>

                  {result.type === 'IP' && (
                     <div className="space-y-4">
                        <div>
                           <h4 className="text-sm font-medium text-slate-300 mb-2">GeoIP Localization</h4>
                           <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-sm text-slate-400 grid grid-cols-2 gap-3">
                             <div><span className="block text-xs text-slate-500 mb-0.5">ISP / Organization</span>{result.geoip.isp || 'N/A'}<br/><span className="text-[10px] text-slate-600">{result.geoip.domain || ''}</span></div>
                             <div><span className="block text-xs text-slate-500 mb-0.5">Location</span>{result.geoip.city || 'Unknown'}, {result.geoip.countryCode || 'N/A'}</div>
                             <div><span className="block text-xs text-slate-500 mb-0.5">Usage Type</span>
                                <span className={cn("px-1.5 py-0.5 rounded text-[10px]", result.geoip.usageType === 'Hosting' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-800 text-slate-300')}>{result.geoip.usageType || 'N/A'}</span>
                             </div>
                             <div><span className="block text-xs text-slate-500 mb-0.5">Reverse DNS (PTR)</span><span className="font-mono text-[10px] break-all">{result.osint.ptr || 'None'}</span></div>
                           </div>
                        </div>

                        <div>
                           <h4 className="text-sm font-medium text-slate-300 mb-2">Reputation & Blacklists</h4>
                           <div className="grid grid-cols-2 gap-3">
                               <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-sm text-slate-400 flex flex-col justify-center">
                                 <span className="block text-xs text-slate-500 mb-1">Spamhaus ZEN RBL</span>
                                 {result.osint.blacklisted ? (
                                    <span className="text-red-400 font-bold flex items-center gap-1"><ShieldAlert className="w-4 h-4"/> Blacklisted</span>
                                 ) : (
                                    <span className="text-emerald-400 font-bold flex items-center gap-1"><ShieldCheck className="w-4 h-4"/> Clean</span>
                                 )}
                               </div>

                               <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-sm text-slate-400 flex flex-col justify-center">
                                 <span className="block text-xs text-slate-500 mb-1">Abuse Confidence</span>
                                 <span className={cn("font-bold text-lg", (result.reputation.abuse_confidence_score || 0) > 50 ? "text-red-400" : "text-emerald-400")}>
                                    {result.reputation.abuse_confidence_score}%
                                 </span>
                               </div>
                           </div>
                           {result.reputation.error && (
                              <p className="text-[10px] text-amber-500/80 mt-2 italic px-1">{result.reputation.error}</p>
                           )}
                        </div>
                     </div>
                  )}

                  {result.type === 'Email' && (
                     <div className="space-y-4">
                        <div>
                           <h4 className="text-sm font-medium text-slate-300 mb-2 flex items-center gap-2">
                             Domain Security Analysis
                           </h4>
                           <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-sm flex flex-col gap-3">
                              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                                <span className="text-slate-400">Mail Servers (MX)</span>
                                {result.analysis.hasMX ? (
                                   <span className="text-emerald-400 text-xs font-mono bg-emerald-500/10 px-2 py-1 rounded">{result.analysis.mxExchanges[0] || 'Valid'}</span>
                                ) : (
                                   <span className="text-red-400 text-xs font-bold">No MX Records</span>
                                )}
                              </div>
                              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                                <span className="text-slate-400">Disposable/Burner</span>
                                {result.analysis.isDisposable ? (
                                   <span className="text-red-400 text-xs font-bold">Yes (High Risk)</span>
                                ) : (
                                   <span className="text-emerald-400 text-xs">No</span>
                                )}
                              </div>
                              <div className="flex flex-col gap-1">
                                <span className="text-slate-400 text-xs">Sender Policy Framework (SPF)</span>
                                <span className="font-mono text-[10px] text-slate-500 break-all bg-slate-950 p-1.5 rounded">{result.analysis.spf || 'None found'}</span>
                              </div>
                              <div className="flex flex-col gap-1">
                                <span className="text-slate-400 text-xs">DMARC Policy</span>
                                <span className="font-mono text-[10px] text-slate-500 break-all bg-slate-950 p-1.5 rounded">{result.analysis.dmarc || 'None found'}</span>
                              </div>
                           </div>
                        </div>
                     </div>
                  )}

                  {result.type === 'Domain' && (
                     <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           <div>
                              <h4 className="text-sm font-medium text-slate-300 mb-2">A Records</h4>
                              <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-xs font-mono text-slate-400 space-y-1">
                                 {result.dns.A && result.dns.A.length > 0 ? result.dns.A.map((ip: string) => <div key={ip}>{ip}</div>) : 'None'}
                              </div>
                           </div>
                           <div>
                              <h4 className="text-sm font-medium text-slate-300 mb-2">Mail Servers (MX)</h4>
                              <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-[10px] font-mono text-slate-400 space-y-1">
                                 {result.dns.MX && result.dns.MX.length > 0 ? result.dns.MX.map((x: string) => <div key={x} className="truncate">{x}</div>) : 'None'}
                              </div>
                           </div>
                        </div>

                        {result.dns.TXT && result.dns.TXT.length > 0 && (
                           <div>
                              <h4 className="text-sm font-medium text-slate-300 mb-2">TXT Records</h4>
                              <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 text-[10px] font-mono text-slate-500 max-h-32 overflow-y-auto space-y-2">
                                 {result.dns.TXT.map((txt: string, i: number) => (
                                    <div key={i} className="bg-slate-950 p-1.5 rounded break-all">{txt}</div>
                                 ))}
                              </div>
                           </div>
                        )}

                        <div>
                           <h4 className="text-sm font-medium text-slate-300 mb-2">WHOIS Data</h4>
                           <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-[10px] font-mono text-slate-400 whitespace-pre-wrap overflow-x-auto max-h-48 overflow-y-auto">
                             {result.whois}
                           </div>
                        </div>
                     </div>
                  )}
                </div>
             )}
          </div>
        </div>
      </div>
    </div>
  );
}
