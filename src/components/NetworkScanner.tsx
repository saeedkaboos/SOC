import React, { useState, useEffect } from 'react';
import { Wifi, Search, Shield, Server, Loader2, Play, AlertTriangle, CheckCircle2, Info, Globe, Network, Radar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function NetworkScanner() {
  const [target, setTarget] = useState('');
  const [scanType, setScanType] = useState<'cloud' | 'local'>('cloud');
  const [publicIp, setPublicIp] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [progress, setProgress] = useState(0);
  const [currentScanningIp, setCurrentScanningIp] = useState<string>('');
  const [scanComplete, setScanComplete] = useState(false);
  const [hasAutoScanned, setHasAutoScanned] = useState(false);

  useEffect(() => {
    // Fetch users real public IP
    fetch('https://api.ipify.org?format=json')
      .then(r => r.json())
      .then(d => { 
        setPublicIp(d.ip);
        if (!target) setTarget(d.ip);
      })
      .catch();
  }, []);

  const handleUsePublicIp = () => {
    if (publicIp) setTarget(publicIp);
  };

  const startScan = async () => {
    if (!target.trim() || isScanning) return;
    setIsScanning(true);
    setResults([]);
    setProgress(0);
    setCurrentScanningIp('');
    setScanComplete(false);

    if (scanType === 'local') {
      await runLocalBrowserScan(target);
    } else {
      await runCloudScan(target);
    }
  };

  const testLocalPort = async (ip: string, port: number): Promise<boolean> => {
    return new Promise((resolve) => {
        let isDone = false;
        const start = performance.now();
        const timeoutMs = 800; // Intranet should be very fast (<100ms), wait 800ms to be safe
        
        const timeout = setTimeout(() => {
           if (!isDone) { isDone = true; resolve(false); }
        }, timeoutMs);

        fetch(`http://${ip}:${port}/`, {
            mode: 'no-cors',
            cache: 'no-store',
            credentials: 'omit'
        }).then(() => {
            if (!isDone) { isDone = true; clearTimeout(timeout); resolve(true); }
        }).catch((e) => {
            if (!isDone) { 
                 isDone = true; 
                 clearTimeout(timeout); 
                 // A quick connection refused means host is alive
                 const duration = performance.now() - start;
                 resolve(duration < timeoutMs); 
            }
        });
    });
  };

  const runLocalBrowserScan = async (targetIp: string) => {
      let ipsToScan: string[] = [];
      
      if (targetIp === 'all_local') {
          // Add most common home router subnets
          const subnets = ['192.168.1.', '192.168.0.', '10.0.0.'];
          for (const sn of subnets) {
             for (let i = 1; i < 255; i++) {
                 ipsToScan.push(`${sn}${i}`);
             }
          }
      } else if (targetIp.endsWith('.0/24') || targetIp.endsWith('.0')) {
          const base = targetIp.replace('.0/24', '').replace('.0', '');
          for (let i = 1; i < 255; i++) {
              ipsToScan.push(`${base}.${i}`);
          }
      } else {
          ipsToScan = [targetIp];
      }

      const commonPorts = [80, 443, 8080, 8443, 22, 53, 5000];
      const liveHosts: any[] = [];
      let totalScanned = 0;

      for (let i = 0; i < ipsToScan.length; i++) {
          // Break early if user stopped it? (We don't have a stop button yet, but keeping loop is fine)
          const ip = ipsToScan[i];
          if (i % 5 === 0) {
              setCurrentScanningIp(ip + ' (Chunk ' + Math.floor(i/5) + '/' + Math.floor(ipsToScan.length/5) + ')');
          } else {
              setCurrentScanningIp(ip);
          }
          
          let isAlive = false;
          let openPorts: any[] = [];

          // Try ports in parallel for faster scanning
          const portResults = await Promise.all(
              commonPorts.map(p => testLocalPort(ip, p))
          );

          portResults.forEach((isOpen, idx) => {
              if (isOpen) {
                  isAlive = true;
                  let protocol = 'tcp';
                  if (commonPorts[idx] === 53) protocol = 'udp/tcp';
                  openPorts.push({ port: commonPorts[idx], protocol, service: commonPorts[idx] === 80 || commonPorts[idx] === 8080 ? 'http' : 'unknown' });
              }
          });

          if (isAlive) {
              liveHosts.push({ ip, hostname: 'local-device', ports: openPorts });
              setResults([...liveHosts]);
          }

          totalScanned++;
          setProgress(Math.floor((totalScanned / ipsToScan.length) * 100));
          
          if (i % 2 === 0) {
              await new Promise(r => setTimeout(r, 10)); // Yield to keep UI smooth
          }
      }

      setCurrentScanningIp('Complete');
      setProgress(100);
      setScanComplete(true);
      setIsScanning(false);
  };

  const runCloudScan = async (targetIp: string) => {
    try {
      const res = await fetch('/api/network-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: targetIp })
      });
      
      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      
      let currentResults: any[] = [];
      
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value);
          const lines = chunk.split('\n').filter(l => l.trim().length > 0);
          
          for (const line of lines) {
            try {
              const data = JSON.parse(line);
              if (data.type === 'progress') {
                setProgress(data.percent);
                if (data.currentIp) setCurrentScanningIp(data.currentIp);
              } else if (data.type === 'result') {
                currentResults.push(data.host);
                setResults([...currentResults]);
              } else if (data.type === 'done') {
                setProgress(100);
                setScanComplete(true);
              } else if (data.type === 'error') {
                currentResults.push({ ip: targetIp, error: data.message });
                setResults([...currentResults]);
              }
            } catch (e) {}
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsScanning(false);
      setScanComplete(true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-slate-100 flex items-center gap-2">
            <Network className="text-blue-500 w-6 h-6" /> Live Recon Scanner
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Perform an active TCP connect scan on a target IP or subnet. 
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4 mb-6">
        <div className="flex bg-slate-900 border border-slate-800 rounded-lg p-1 w-fit">
          <button
            onClick={() => setScanType('cloud')}
            className={cn(
               "px-4 py-2 text-sm font-medium rounded-md transition-all",
               scanType === 'cloud' ? "bg-blue-600 text-white shadow-md" : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            )}
          >
             Cloud Scanner (External Assessment)
          </button>
          <button
            onClick={() => setScanType('local')}
            className={cn(
               "px-4 py-2 text-sm font-medium rounded-md transition-all flex items-center gap-2",
               scanType === 'local' ? "bg-amber-600 text-white shadow-md" : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            )}
          >
             <span className="relative flex h-2 w-2">
               {scanType === 'local' && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>}
               <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
             </span>
             Browser Scanner (Home Wi-Fi Sweep)
          </button>
        </div>
      </div>

      <div className={cn("border rounded-xl p-5 flex gap-4 transition-colors", scanType === 'cloud' ? "bg-blue-900/20 border-blue-500/20 text-blue-200" : "bg-amber-900/20 border-amber-500/20 text-amber-200")}>
        <Info className={cn("w-6 h-6 shrink-0 mt-0.5", scanType === 'cloud' ? "text-blue-400" : "text-amber-400")} />
        <div className="text-sm">
          {scanType === 'cloud' ? (
             <>
               <p className="font-semibold text-blue-300 mb-1 text-base">Cloud Scanner Mode (External)</p>
               <p className="mb-2 text-slate-300">
                 The scan runs from the remote SecureSOC datacenter. It cannot see your local devices (e.g. <code className="bg-blue-950/50 px-1 rounded">192.168.x.x</code>). It maps your real-world exposure footprint on the open internet.
               </p>
               <p className="text-emerald-300 font-medium">
                 🎯 Try scanning your public IP to see your router's external perimeter defenses!
               </p>
             </>
          ) : (
             <>
               <p className="font-semibold text-amber-300 mb-1 text-base">Browser Scanner Mode (Intranet)</p>
               <p className="mb-2 text-slate-300">
                 The scan executes securely <strong>inside your browser</strong> using timing heuristics to bypass Cloud NAT. It CAN map devices on your actual home Wi-Fi network (e.g. <code className="bg-amber-950/50 text-amber-200 px-1 rounded">192.168.1.0/24</code>).
               </p>
               <p className="text-emerald-300 font-medium">
                 ⚠️ Some devices may evade detection. This method leverages 'no-cors' rapid timeouts to deduce live host presence.
               </p>
             </>
          )}
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div className="flex flex-col max-w-3xl gap-4">
          <div className="flex items-center gap-3">
             <div className="relative flex-1">
               <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
               <input 
                 type="text" 
                 value={target}
                 onChange={(e) => setTarget(e.target.value)}
                 onKeyDown={(e) => e.key === 'Enter' && !isScanning && startScan()}
                 placeholder={scanType === 'local' ? "e.g. 192.168.1.0/24 or 10.0.0.0/24" : "e.g. 8.8.8.8 or your Public IP"}
                 className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-blue-500 font-mono shadow-inner"
                 disabled={isScanning}
               />
             </div>
             <button 
               onClick={startScan}
               disabled={isScanning || !target.trim()}
               className={cn("flex items-center gap-2 px-6 py-3 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50",
                 scanType === 'local' ? "bg-amber-600 hover:bg-amber-500" : "bg-blue-600 hover:bg-blue-500"
               )}
             >
               {isScanning ? (
                 <><Loader2 className="w-4 h-4 animate-spin" /> Scanning...</>
               ) : (
                 <><Play className="w-4 h-4" /> Start Scan</>
               )}
             </button>
          </div>
          
          <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
            <span className="font-medium text-slate-500">Quick Targets:</span>
            {scanType === 'cloud' ? (
              <>
                {publicIp && (
                   <button onClick={handleUsePublicIp} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors flex items-center gap-1 font-mono">
                      <Globe className="w-3 h-3 text-emerald-400"/> My Public IP ({publicIp})
                   </button>
                )}
                <button onClick={() => setTarget('scanme.nmap.org')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors flex items-center gap-1 font-mono">
                   <Server className="w-3 h-3 text-blue-400"/> scanme.nmap.org
                </button>
              </>
            ) : (
              <>
                <button onClick={() => setTarget('all_local')} className="px-3 py-1 bg-amber-900/50 hover:bg-amber-800 rounded border border-amber-500/50 transition-colors flex items-center gap-1 font-mono text-amber-200">
                   <Radar className="w-3 h-3"/> Auto-Scan All Networks
                </button>
                <button onClick={() => setTarget('192.168.1.0/24')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors flex items-center gap-1 font-mono">
                   <Wifi className="w-3 h-3 text-amber-400"/> 192.168.1.0/24
                </button>
                <button onClick={() => setTarget('192.168.0.0/24')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors flex items-center gap-1 font-mono">
                   <Wifi className="w-3 h-3 text-amber-400"/> 192.168.0.0/24
                </button>
                <button onClick={() => setTarget('10.0.0.0/24')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors flex items-center gap-1 font-mono">
                   <Wifi className="w-3 h-3 text-amber-400"/> 10.0.0.0/24
                </button>
                <button onClick={() => setTarget('127.0.0.1')} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition-colors flex items-center gap-1 font-mono">
                   <Server className="w-3 h-3 text-indigo-400"/> localhost
                </button>
              </>
            )}
          </div>
        </div>

        <AnimatePresence>
          {isScanning && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-8 overflow-hidden bg-slate-950 p-4 border mx-auto max-w-3xl border-blue-500/20 rounded-lg shadow-[0_0_15px_rgba(59,130,246,0.1)]"
            >
              <div className="flex justify-between items-center text-xs text-blue-400 mb-3 font-mono">
                <span className="flex items-center gap-2">
                   <Loader2 className="w-3 h-3 animate-spin"/> {currentScanningIp ? `Active Tgt: ${currentScanningIp}` : 'Initializing Sweep...'}
                </span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div 
                  className="h-full bg-blue-500 relative transition-all duration-300"
                  style={{ width: progress + '%' }}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]"></div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {(results.length > 0 || scanComplete) && (
        <div className="space-y-4 pt-4">
          <h3 className="text-sm font-medium text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Shield className="w-4 h-4" /> Discovery Report
          </h3>
          
          <div className="grid grid-cols-1 gap-6">
            {results.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 flex flex-col items-center">
                <Shield className="w-10 h-10 text-slate-600 mb-3" />
                <p className="text-lg text-slate-300 font-medium">No open ports accessible.</p>
                <p className="mt-2 max-w-md">Target actively dropped or rejected connection attempts across known service ports. This indicates strong external firewall posture.</p>
              </div>
            ) : (
              results.map((host, idx) => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  key={idx}
                  className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-lg shadow-black/20"
                >
                  <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
                      <span className="font-mono text-slate-100 text-lg">{host.ip}</span>
                    </div>
                    {host.hostname && <span className="text-xs text-slate-400 bg-slate-800 px-2.5 py-1 rounded-md font-mono">{host.hostname}</span>}
                  </div>
                  <div className="p-0">
                    {host.error ? (
                      <p className="text-sm text-red-400 p-4">{host.error}</p>
                    ) : host.ports && host.ports.length > 0 ? (
                      <div className="overflow-x-auto w-full">
                        <table className="w-full text-left border-collapse min-w-[600px]">
                          <thead>
                            <tr className="bg-slate-900/50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                              <th className="p-4 border-b border-slate-800">Port/Protocol</th>
                              <th className="p-4 border-b border-slate-800">State</th>
                              <th className="p-4 border-b border-slate-800">Service</th>
                              <th className="p-4 border-b border-slate-800">Context & Vulnerabilities</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/50 text-sm">
                          {host.ports.map((port: any, pIdx: number) => (
                            <tr key={pIdx} className="hover:bg-slate-800/30 transition-colors">
                              <td className="p-4 font-mono text-slate-300 align-top whitespace-nowrap">{port.port}/{port.protocol || 'tcp'}</td>
                              <td className="p-4 align-top"><span className="text-emerald-400 text-[10px] font-bold px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full w-fit whitespace-nowrap">OPEN</span></td>
                              <td className="p-4 text-slate-400 align-top whitespace-nowrap">{port.service || 'unknown'}</td>
                              <td className="p-4 align-top min-w-[300px]">
                                {port.banner ? (
                                  <div className="font-mono text-[11px] text-slate-400 bg-slate-950 p-3 rounded mb-3 border border-slate-800 overflow-x-auto">
                                    {port.banner}
                                  </div>
                                ) : null}
                                
                                <div className="space-y-2 flex flex-col">
                                  {port.protocol === 'udp' && <Warning text="UDP port found open. Subject to spoofing and reflection attacks." type="warn" />}
                                  {port.port === 21 && <Warning text="FTP is unencrypted and vulnerable to MITM packet sniffing." type="danger" />}
                                  {port.port === 22 && <Warning text="Ensure SSH is configured for Key-Based Auth only. Disable Root Login." type="warn" />}
                                  {port.port === 23 && <Warning text="Telnet sends credentials in plain text. Disable immediately." type="danger" />}
                                  {port.port === 53 && <Warning text="DNS endpoint detected. Ensure it is protected against zone transfers and UDP amplification." type="warn" />}
                                  {port.port === 80 && <Warning text="HTTP conveys data in plaintext. Implement 301 redirection to HTTPS." type="warn" />}
                                  {port.port === 161 && <Warning text="SNMP exposed. Default community strings (public/private) can leak full system data." type="danger" />}
                                  {port.port === 443 && <Warning text="Ensure TLS 1.3 is forced, and TLS 1.0/1.1 are explicitly disabled." type="info" />}
                                  {port.port === 445 && <Warning text="SMB exposed to WAN is a Critical zero-day risk (e.g. EternalBlue)." type="danger" />}
                                  {port.port === 3306 && <Warning text="Database ports should NEVER be exposed externally. Use VPNs." type="danger" />}
                                  {port.port === 3389 && <Warning text="RDP exposed to internet is the #1 vector for Ransomware." type="danger" />}
                                  {port.port === 27017 && <Warning text="Ensure MongoDB is bound strictly to localhost or requires Auth." type="danger" />}
                                </div>
                              </td>
                            </tr>
                          ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500 italic p-4">No open external ports detected.</p>
                    )}
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Warning({ text, type }: { text: string, type: 'danger' | 'warn' | 'info' }) {
  if (type === 'danger') return (
    <div className="flex items-start gap-1.5 text-[11px] text-red-400 bg-red-400/5 p-2 rounded border border-red-500/10">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> <span>{text}</span>
    </div>
  );
  if (type === 'warn') return (
    <div className="flex items-start gap-1.5 text-[11px] text-amber-400 bg-amber-400/5 p-2 rounded border border-amber-500/10">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> <span>{text}</span>
    </div>
  );
  return (
    <div className="flex items-start gap-1.5 text-[11px] text-blue-400 bg-blue-400/5 p-2 rounded border border-blue-500/10">
      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" /> <span>{text}</span>
    </div>
  );
}
