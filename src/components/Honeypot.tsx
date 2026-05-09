import React, { useState } from 'react';
import { motion } from 'motion/react';
import { TerminalSquare, Shield, Power, Wifi, Cpu, Hexagon } from 'lucide-react';
import { cn } from '../lib/utils';

export default function Honeypot() {
  const [isActive, setIsActive] = useState(true);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-slate-100 flex items-center">
            Isolated Honeypot Environment
            <span className={cn(
              "ml-3 px-2 py-0.5 text-[10px] uppercase tracking-wider font-bold rounded-full border",
              isActive ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500" : "bg-slate-800 border-slate-700 text-slate-500"
            )}>
              {isActive ? "Active" : "Offline"}
            </span>
          </h2>
          <p className="text-sm text-slate-400 mt-1">Simulated vulnerable endpoints to trap and analyze attacker behavior in a safe sandbox.</p>
        </div>
        <button 
          onClick={() => setIsActive(!isActive)}
          className={cn(
            "flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors outline-none",
            isActive ? "bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/20" : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-900/20"
          )}
        >
          <Power className="w-4 h-4 mr-2" />
          {isActive ? 'Deactivate Node' : 'Activate Node'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <div className="bg-slate-950 border border-slate-800 p-5 rounded-xl">
            <h3 className="text-sm font-medium text-slate-200 mb-4 uppercase tracking-wider flex items-center">
              <Hexagon className="w-4 h-4 mr-2 text-blue-400" /> Emulated Services
            </h3>
            <div className="space-y-3">
              {[
                { name: 'SSH (Simulated Ubuntu)', port: 22, status: 'listening' },
                { name: 'MySQL Database', port: 3306, status: 'listening' },
                { name: 'Redis Cache (Unauth)', port: 6379, status: 'listening' },
                { name: 'Vulnerable WordPress API', port: 8080, status: 'listening' },
              ].map(service => (
                <div key={service.name} className="flex justify-between items-center p-3 bg-slate-900 rounded-lg border border-slate-800/80">
                  <div>
                    <div className="text-sm font-medium text-slate-300">{service.name}</div>
                    <div className="text-xs text-slate-500 font-mono mt-0.5">Port {service.port}</div>
                  </div>
                  <div className="w-2 h-2 rounded-full relative">
                    <span className={cn("absolute inset-0 rounded-full", isActive ? "bg-emerald-500" : "bg-slate-600")} />
                    {isActive && <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-75" />}
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="bg-slate-950 border border-slate-800 p-5 rounded-xl">
             <h3 className="text-sm font-medium text-slate-200 mb-2">Sandbox Metrics</h3>
             <div className="space-y-4 mt-4">
                <div>
                  <div className="flex justify-between text-xs mb-1 text-slate-400"><span>CPU Utilization</span><span>12%</span></div>
                  <div className="w-full bg-slate-900 h-1.5 rounded-full"><div className="bg-blue-500 h-1.5 rounded-full w-[12%]"></div></div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1 text-slate-400"><span>Memory (Isolated)</span><span>485 MB</span></div>
                  <div className="w-full bg-slate-900 h-1.5 rounded-full"><div className="bg-blue-500 h-1.5 rounded-full w-[45%]"></div></div>
                </div>
             </div>
          </div>
        </div>

        <div className="md:col-span-2 bg-[#0a0f18] border border-slate-800 rounded-xl overflow-hidden flex flex-col h-[500px]">
          <div className="p-3 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between text-xs font-mono text-slate-400">
            <div className="flex items-center"><TerminalSquare className="w-4 h-4 mr-2" /> Honeypot stdout</div>
            <div className="flex items-center"><Wifi className="w-3 h-3 mr-1 text-emerald-500" /> Network Captured</div>
          </div>
          
          <div className="flex-1 overflow-auto p-4 font-mono text-xs text-slate-300 leading-relaxed bg-[#0a0f18]">
            {isActive ? (
              <div className="space-y-2">
                 <div className="text-slate-500">[System] Honeypot node initialized and isolated.</div>
                 <div className="text-slate-500">[System] Binding listeners to eth1 (10.0.99.10)... Done.</div>
                 <br />
                 {Array.from({ length: 6 }).map((_, i) => (
                   <motion.div 
                     key={i} 
                     initial={{ opacity: 0 }} 
                     animate={{ opacity: 1 }} 
                     transition={{ delay: 0.5 + i * 1.5 }}
                   >
                     {i === 0 && <span className="text-amber-400">[TCP] Connection established from 88.134.2.1 on port 22</span>}
                     {i === 1 && <span className="text-rose-400">[SSH] Failed auth for user 'root' from 88.134.2.1</span>}
                     {i === 2 && <span className="text-rose-400">[SSH] Failed auth for user 'admin' from 88.134.2.1</span>}
                     {i === 3 && <span className="text-blue-400">[HTTP] GET /wp-login.php HTTP/1.1 from 104.22.5.3 (404)</span>}
                     {i === 4 && <span className="text-blue-400">[HTTP] POST /xmlrpc.php HTTP/1.1 from 104.22.5.3 (200 OK - Fake Response)</span>}
                     {i === 5 && <span className="text-emerald-400">[Analysis] Payload signature extracted and sent to Threat Intel module.</span>}
                   </motion.div>
                 ))}
                 <motion.div 
                   initial={{ opacity: 0 }}
                   animate={{ opacity: 1 }}
                   transition={{ delay: 10, repeat: Infinity, repeatType: 'reverse', duration: 1 }}
                   className="text-slate-600 mt-2"
                 >
                   _
                 </motion.div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-600">
                Node offline. Activate to start capturing.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
