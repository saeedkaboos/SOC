import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Filter, AlertTriangle, ShieldCheck, Clock, ChevronRight, User, X, CheckCircle2, History, Bot, Loader2 } from 'lucide-react';
import Markdown from 'react-markdown';
import { formatDistanceToNow, format } from 'date-fns';
import { cn } from '../lib/utils';

export default function Incidents() {
  const [filter, setFilter] = useState('All');
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIncident, setSelectedIncident] = useState<any | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<any | null>(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [liveToast, setLiveToast] = useState<{title: string, message: string, type: string} | null>(null);

  useEffect(() => {
    fetch('/api/incidents')
      .then(res => res.json())
      .then(data => {
        setIncidents(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });

    // Real-time Event Stream
    const actSse = new EventSource('/api/events');
    
    actSse.addEventListener('new_incident', (e) => {
      try {
        const newInc = JSON.parse(e.data);
        setIncidents(prev => [newInc, ...prev.filter(i => i.id !== newInc.id)]);
        setLiveToast({
          title: '🚨 New Security Alert',
          message: `${newInc.title} from ${newInc.ip}`,
          type: 'alert'
        });
        setTimeout(() => setLiveToast(null), 5000);
      } catch (err) {}
    });

    actSse.addEventListener('soar_action', (e) => {
      try {
        const action = JSON.parse(e.data);
        setLiveToast({
          title: '🤖 SOAR Action Executed',
          message: action.message,
          type: 'success'
        });
        setTimeout(() => setLiveToast(null), 6000);
      } catch (err) {}
    });

    return () => {
      actSse.close();
    };
  }, []);

  const handleAnalyzeWithAI = async (incident: any) => {
    if (!incident) return;
    setAnalyzingAi(true);
    setAiAnalysis(null);
    try {
      // Simulate raw log generation based on the incident detail
      const fakeRawLog = `[client ${incident.ip}] ModSecurity: Warning. Pattern match "..." at ARGS:data. [file "REQ.conf"] [id "${incident.id}"] [msg "${incident.title}"] [severity "${incident.severity.toUpperCase()}"]`;
      
      const res = await fetch('/api/ai-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ log: fakeRawLog })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAiAnalysis(data);
    } catch (err) {
      console.error(err);
      setAiAnalysis({ error: "Failed to generate AI analysis. Please check your Gemini API Key configuration." });
    } finally {
      setAnalyzingAi(false);
    }
  };

  const filteredIncidents = filter === 'All' 
    ? incidents 
    : incidents.filter(inc => inc.status === filter);

  return (
    <div className="space-y-6 relative">
      <AnimatePresence>
        {liveToast && (
          <motion.div 
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className={cn(
              "fixed top-4 left-1/2 z-50 px-4 py-3 rounded-xl border flex items-center gap-3 shadow-2xl backdrop-blur-md",
              liveToast.type === 'alert' ? "bg-rose-500/20 border-rose-500/50 text-rose-200" : "bg-emerald-500/20 border-emerald-500/50 text-emerald-200"
            )}
          >
            {liveToast.type === 'alert' ? <AlertTriangle className="w-5 h-5 text-rose-400" /> : <ShieldCheck className="w-5 h-5 text-emerald-400" />}
            <div>
              <div className="font-bold text-sm tracking-wide">{liveToast.title}</div>
              <div className="text-xs opacity-80">{liveToast.message}</div>
            </div>
            <button onClick={() => setLiveToast(null)} className="ml-4 opacity-50 hover:opacity-100">
               <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">Incident Management</h2>
          <p className="text-sm text-slate-400">Track, investigate, and resolve security incidents.</p>
        </div>
        <button className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm shadow-emerald-900/20">
          + Create Incident
        </button>
      </div>

      <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col h-[600px]">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-800 bg-slate-950/50 flex flex-wrap gap-4 items-center justify-between">
          <div className="flex gap-2">
            {['All', 'Open', 'In Progress', 'Resolved'].map(tab => (
              <button 
                key={tab}
                onClick={() => setFilter(tab)}
                className={cn(
                  "px-3 py-1.5 rounded-md text-sm font-medium transition-all",
                  filter === tab ? "bg-slate-800 text-slate-200" : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-300"
                )}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="relative w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search incidents..." 
              className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-4 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-300"
            />
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-900/80 sticky top-0 border-b border-slate-800 text-slate-400">
              <tr>
                <th className="px-6 py-3 font-medium">Incident ID</th>
                <th className="px-6 py-3 font-medium">Title</th>
                <th className="px-6 py-3 font-medium">Severity</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium">Assignee</th>
                <th className="px-6 py-3 font-medium">Time</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50 text-slate-300">
              {filteredIncidents.map((incident, i) => (
                <motion.tr 
                  onClick={() => {
                     setSelectedIncident(incident);
                     setAiAnalysis(null);
                  }}
                  key={incident.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="hover:bg-slate-900/50 transition-colors group cursor-pointer"
                >
                  <td className="px-6 py-4 font-mono text-xs text-slate-400">{incident.id}</td>
                  <td className="px-6 py-4 font-medium text-slate-200">{incident.title}</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                      incident.severity === 'Critical' ? "bg-rose-500/10 text-rose-500 border border-rose-500/20" :
                      incident.severity === 'High' ? "bg-amber-500/10 text-amber-500 border border-amber-500/20" :
                      "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                    )}>
                      {incident.severity}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="flex items-center text-xs">
                      {incident.status === 'Resolved' ? <ShieldCheck className="w-3 h-3 mr-1 text-emerald-500" /> :
                       incident.status === 'In Progress' ? <Clock className="w-3 h-3 mr-1 text-blue-500" /> :
                       <AlertTriangle className="w-3 h-3 mr-1 text-amber-500" />}
                      {incident.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center mr-2 border border-slate-700">
                        {incident.assignee === 'Unassigned' ? <User className="w-3 h-3 text-slate-500" /> : <span className="text-[10px] font-medium">{incident.assignee.charAt(0)}</span>}
                      </div>
                      <span className={incident.assignee === 'Unassigned' ? 'text-slate-500 text-xs' : 'text-slate-300'}>
                        {incident.assignee}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-xs">
                    {incident.created_at ? formatDistanceToNow(new Date(incident.created_at), {addSuffix: true}) : incident.time || 'Unknown'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-slate-500 group-hover:text-emerald-400 transition-colors p-1">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {selectedIncident && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-40"
              onClick={() => setSelectedIncident(null)}
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-full sm:w-[500px] bg-slate-950 border-l border-slate-800 shadow-2xl z-50 flex flex-col"
            >
              <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/50">
                <h3 className="font-semibold text-slate-100 flex items-center gap-2">
                  Incident Details
                  <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700">
                    {selectedIncident.id || 'INC-NEW'}
                  </span>
                </h3>
                <button 
                  onClick={() => setSelectedIncident(null)}
                  className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-8">
                <div>
                  <h2 className="text-xl font-bold text-slate-100 mb-2">{selectedIncident.title}</h2>
                  <div className="flex items-center gap-2 mb-4">
                    <span className={cn(
                      "px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider",
                      selectedIncident.severity === 'Critical' ? "bg-rose-500/10 text-rose-500 border border-rose-500/20" :
                      selectedIncident.severity === 'High' ? "bg-amber-500/10 text-amber-500 border border-amber-500/20" :
                      "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                    )}>
                      {selectedIncident.severity}
                    </span>
                    <span className="text-sm text-slate-400 ml-2">Reported by System WAF</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mt-6">
                    <div className="bg-slate-900 border border-slate-800 p-3 rounded-lg">
                      <div className="text-xs text-slate-500 font-medium tracking-wide uppercase mb-1">Status</div>
                      <select 
                        className="w-full bg-slate-950 border border-slate-700 text-sm text-slate-200 rounded p-1.5 focus:outline-none focus:border-emerald-500"
                        defaultValue={selectedIncident.status}
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>
                    <div className="bg-slate-900 border border-slate-800 p-3 rounded-lg">
                      <div className="text-xs text-slate-500 font-medium tracking-wide uppercase mb-1">Assignee</div>
                      <select 
                        className="w-full bg-slate-950 border border-slate-700 text-sm text-slate-200 rounded p-1.5 focus:outline-none focus:border-emerald-500"
                        defaultValue={selectedIncident.assignee}
                      >
                        <option value="Unassigned">Unassigned</option>
                        <option value="Admin User">Admin User (You)</option>
                        <option value="John Doe">John Doe</option>
                        <option value="Sarah Connors">Sarah Connors</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-4">
                     <h3 className="text-sm font-medium text-indigo-400 flex items-center">
                       <Bot className="w-4 h-4 mr-2" />
                       AI Analyst Summary
                     </h3>
                     {!aiAnalysis && !analyzingAi && (
                        <button 
                           onClick={() => handleAnalyzeWithAI(selectedIncident)}
                           className="text-xs bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 px-2 py-1 rounded transition-colors"
                        >
                           Ask AI to Analyze
                        </button>
                     )}
                  </div>
                  
                  {analyzingAi && (
                     <div className="flex flex-col items-center justify-center p-4 text-indigo-400/70">
                        <Loader2 className="w-6 h-6 animate-spin mb-2" />
                        <span className="text-xs">Analyzing raw logs with Gemini...</span>
                     </div>
                  )}

                  {aiAnalysis && (
                     <motion.div initial={{opacity: 0, y: 5}} animate={{opacity: 1, y: 0}} className="text-sm text-slate-300">
                        {aiAnalysis.error ? (
                           <div className="text-rose-400 text-xs">{aiAnalysis.error}</div>
                        ) : (
                           <div className="space-y-3">
                              <div className="markdown-body text-xs text-slate-300 prose prose-invert max-w-none">
                                 <Markdown>{aiAnalysis.chat_formatted_markdown}</Markdown>
                              </div>
                           </div>
                        )}
                     </motion.div>
                  )}
                  
                  {!aiAnalysis && !analyzingAi && (
                     <p className="text-xs text-slate-500 leading-relaxed text-center py-2">
                        Click the button above to have Gemini automatically analyze the cryptic system logs associated with this incident and propose remediation steps.
                     </p>
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-medium text-slate-200 mb-4 flex items-center">
                    <History className="w-4 h-4 mr-2" />
                    Investigation Timeline
                  </h3>
                  
                  <div className="relative pl-6 space-y-6 before:absolute before:inset-0 before:ml-2.5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-800 before:to-transparent">
                    <div className="relative z-10">
                      <div className="absolute -left-[33px] bg-slate-950 border border-emerald-500 rounded-full w-5 h-5 flex items-center justify-center">
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      </div>
                      <div className="bg-slate-900 border border-slate-800 p-3 rounded-lg">
                        <div className="text-sm font-medium text-slate-200 mb-1">Incident Created</div>
                        <div className="text-xs text-slate-400">Automated alarm triggered for IP address <span className="font-mono text-emerald-400">{selectedIncident.ip || 'Unknown'}</span>.</div>
                        <div className="text-[10px] text-slate-500 mt-2">
                           {selectedIncident.created_at ? format(new Date(selectedIncident.created_at), 'MMM dd, yyyy HH:mm:ss') : selectedIncident.time}
                        </div>
                      </div>
                    </div>
                    
                    {selectedIncident.status !== 'Open' && (
                      <div className="relative z-10">
                        <div className="absolute -left-[33px] bg-slate-950 border border-blue-500 rounded-full w-5 h-5 flex items-center justify-center">
                          <User className="w-3 h-3 text-blue-500" />
                        </div>
                        <div className="bg-slate-900 border border-slate-800 p-3 rounded-lg">
                          <div className="text-sm font-medium text-slate-200 mb-1">Assigned & Investigating</div>
                          <div className="text-xs text-slate-400">Assigned to {selectedIncident.assignee}. Investigation in progress.</div>
                          <div className="text-[10px] text-slate-500 mt-2">Recently</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-slate-800 bg-slate-900/50 flex justify-end gap-3">
                <button 
                  onClick={() => setSelectedIncident(null)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Close
                </button>
                <button className="px-4 py-2 rounded-lg text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-500 transition-colors">
                  Save Changes
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
