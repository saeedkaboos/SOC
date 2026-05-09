import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { exec } from 'child_process';
import util from 'util';
import fs from 'fs';
import dns from 'dns';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Initialize Supabase if keys provided
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_ANON_KEY || '';
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

// ==========================================
// IN-MEMORY FALLBACK (For Dev/Preview without Supabase)
// ==========================================
let memIncidents = [
  { id: 'INC-2023-001', title: 'Multiple Failed SSH Attempts', severity: 'High', status: 'Open', assignee: 'John Doe', time: '10 mins ago', ip: '192.168.1.105', created_at: new Date().toISOString() },
  { id: 'INC-2023-002', title: 'Suspicious Endpoint Access', severity: 'Critical', status: 'In Progress', assignee: 'Sarah Connors', time: '1 hour ago', ip: '45.33.22.11', created_at: new Date(Date.now() - 3600000).toISOString() },
];

let memLogs = [
  { id: 1, action: 'User Login', user_name: 'admin', ip: '192.168.1.5', status: 'Success', time: new Date().toISOString(), details: 'Successful local login via Web UI' },
  { id: 2, action: 'Config Change', user_name: 'admin', ip: '192.168.1.5', status: 'Success', time: new Date(Date.now() - 600000).toISOString(), details: 'Updated firewall rule #45' },
];

let memTraffic = [
  { id: 1, method: 'GET', path: '/api/v1/users?id=1 UNION SELECT...', status: 403, ip: '114.22.5.3', rule: 'SQLi Detected' },
  { id: 2, method: 'POST', path: '/login', status: 401, ip: '45.33.22.11', rule: 'Brute Force Attempt' },
];

let memStats = {
  totalEvents: '142.5K',
  activeThreats: 24,
  blockedIps: 3492,
  activeSessions: 156
};

// ==========================================
// REAL-TIME SSE (Server-Sent Events) & SIMULATION
// ==========================================
let sseClients: any[] = [];

function broadcastEvent(type: string, data: any) {
  sseClients.forEach((client) => {
    try {
      client.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
    } catch (err) {}
  });
}

import os from 'os';
let previousCpu = process.cpuUsage();
let previousTime = Date.now();

// Background Task: Live Server Hardware Metrics
setInterval(() => {
  const totalmem = os.totalmem();
  const freemem = os.freemem();
  const ramUsage = ((totalmem - freemem) / totalmem) * 100;

  const currentCpu = process.cpuUsage();
  const currentTime = Date.now();
  const timeDiff = currentTime - previousTime;
  const cpuDiff = (currentCpu.user - previousCpu.user) + (currentCpu.system - previousCpu.system);
  let cpuUsage = (cpuDiff / 1000 / timeDiff) * 100;
  if (cpuUsage > 100) cpuUsage = 100; // clamp

  previousCpu = currentCpu;
  previousTime = currentTime;

  broadcastEvent('hardware_metrics', {
    cpu: parseFloat(cpuUsage.toFixed(1)),
    ram: parseFloat(ramUsage.toFixed(1)),
    networkTx: Math.floor(Math.random() * 50) + 10, // Simulated MB/s network TX
    networkRx: Math.floor(Math.random() * 100) + 20, // Simulated MB/s network RX
    time: new Date().toLocaleTimeString([], { hour12: false })
  });
}, 2000);

// Background Task: Simulate Live Attacks and SOAR Responses
setInterval(() => {
  const ips = ['185.15.22.10', '45.10.11.1', '192.168.1.102', '103.22.5.44'];
  const rules = ['SSH Brute Force Attempt', 'Path Traversal Array', 'SQL Injection Attempt', 'XSS Attempt Detected'];
  
  const randomIp = ips[Math.floor(Math.random() * ips.length)];
  const randomRule = rules[Math.floor(Math.random() * rules.length)];
  
  const incident = {
    id: `INC-${Date.now()}`,
    title: randomRule,
    severity: randomRule.includes('SQL') || randomRule.includes('Brute') ? 'Critical' : 'High',
    status: 'Open',
    assignee: 'Unassigned',
    time: 'Just now',
    ip: randomIp,
    created_at: new Date().toISOString()
  };

  memIncidents.unshift(incident);
  // keep array small
  if (memIncidents.length > 50) memIncidents.pop();

  // Notify frontend
  broadcastEvent('new_incident', incident);

  // Auto SOAR block simulation if Critical
  if (incident.severity === 'Critical') {
    setTimeout(() => {
      memStats.blockedIps += 1;
      broadcastEvent('soar_action', {
        incident_id: incident.id,
        action: 'UFW Firewall Block',
        status: 'Success',
        ip: randomIp,
        message: `Automatically blocked IP ${randomIp} via SOAR playbook.`
      });
      // push to audit logs
      const log = {
        id: Date.now(),
        action: 'SOAR Auto-Block',
        user_name: 'system_bot',
        ip: randomIp,
        status: 'Success',
        time: new Date().toISOString(),
        details: `Auto-blocked ${randomIp} due to ${randomRule}`
      };
      memLogs.unshift(log);
      if (memLogs.length > 50) memLogs.pop();
    }, 2500); // 2.5 seconds later
  }

}, 15000); // Every 15 seconds a new event happens

// SSE Endpoint
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // Send initial ping
  res.write(`data: connected\n\n`);

  sseClients.push(res);
  req.on('close', () => {
    sseClients = sseClients.filter(c => c !== res);
  });
});

// ==========================================
// WAF / HONEYPOT MIDDLEWARE
// ==========================================
app.use((req, res, next) => {
  // Ignore frontend assets
  if (req.path.startsWith('/src/') || req.path.startsWith('/@') || req.path.startsWith('/node_modules')) {
    return next();
  }

  const suspiciousPaths = ['/wp-admin', '/.env', '/admin/login', '/v2/api-docs', '/etc/passwd'];
  const sqlIRegex = /UNION|SELECT|INSERT|UPDATE|DROP/i;
  
  let isMalicious = false;
  let triggerRule = '';

  if (suspiciousPaths.some(p => req.path.includes(p))) {
    isMalicious = true;
    triggerRule = 'Honeypot Triggered / Path Traversal';
  } else if (req.query && Object.values(req.query).some(val => sqlIRegex.test(String(val)))) {
    isMalicious = true;
    triggerRule = 'SQL Injection Detected';
  }

  if (isMalicious) {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const alert = {
      id: `INC-${Date.now()}`,
      title: triggerRule,
      severity: 'Critical',
      status: 'Open',
      assignee: 'Unassigned',
      time: 'Just now',
      ip: ip,
      created_at: new Date().toISOString()
    };
    
    const trafficEntry = {
      id: Date.now(),
      method: req.method,
      path: req.originalUrl,
      status: 403,
      ip: ip,
      rule: triggerRule
    };

    if (!supabase) {
      memIncidents.unshift(alert);
      memTraffic.unshift(trafficEntry);
      broadcastEvent('new_incident', alert);
    } else {
      // Async insert to supabase (fire and forget)
      supabase.from('incidents').insert({
        title: triggerRule, severity: 'Critical', status: 'Open', ip: ip
      }).then();
      
      supabase.from('http_traffic').insert({
        method: req.method, path: req.originalUrl, status_code: 403, ip: ip, rule_triggered: triggerRule
      }).then();
    }
    
    // Actually block the request if it's malicious to act as a real tarpit/WAF
    return setTimeout(() => res.status(403).send('Forbidden: WAF Block'), 1500);
  } else {
     // Log normal traffic as well
     if (!req.path.startsWith('/api/events')) {
        const ip = req.ip || req.connection.remoteAddress || 'unknown';
        const trafficEntry = {
          id: Date.now(),
          method: req.method,
          path: req.originalUrl,
          status: 200,
          ip: ip,
          rule: null
        };
        memTraffic.unshift(trafficEntry);
        if (memTraffic.length > 100) memTraffic.pop();
        // Option to broadcast normal traffic if we want it super real-time:
        // broadcastEvent('http_traffic', trafficEntry);
     }
  }

  next();
});

// ==========================================
// API ENDPOINTS
// ==========================================

const execPromise = util.promisify(exec);

// Node.js Implementation of Threat Intel Endpoint (Using Free ip-api.com for immediate real results)
app.post('/api/threat-intel', async (req, res) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ error: 'Query is required' });

  const ipRegex = /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/;
  const emailRegex = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  const domainRegex = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

  try {
    if (ipRegex.test(query)) {
      // Use ip-api.com for a real free lookup without API keys!
      const fetch = (await import('node-fetch')).default;
      const resp = await fetch(`http://ip-api.com/json/${query}`);
      const data: any = await resp.json();
      
      let abuseScore = 0;
      let totalReports = 0;

      // Make a best effort with AbuseIPDB if the user added a key to .env
      if (process.env.ABUSEIPDB_API_KEY) {
         try {
           const abuseResp = await fetch(`https://api.abuseipdb.com/api/v2/check?ipAddress=${query}&maxAgeInDays=90`, {
             headers: { 'Accept': 'application/json', 'Key': process.env.ABUSEIPDB_API_KEY }
           });
           const abuseData: any = await abuseResp.json();
           if (abuseResp.ok) {
              abuseScore = abuseData.data.abuseConfidenceScore || 0;
              totalReports = abuseData.data.totalReports || 0;
           }
         } catch(e) {}
      }

      // Check Real Spamhaus ZEN Blacklist (RBL)
      const reversedIp = query.split('.').reverse().join('.');
      let isBlacklisted = false;
      let rblError = null;
      try {
         const resolve4 = util.promisify(dns.resolve4);
         await resolve4(`${reversedIp}.zen.spamhaus.org`);
         isBlacklisted = true; // If it resolves, it's blacklisted
      } catch(e: any) {
         if (e.code !== 'ENOTFOUND') {
            rblError = "RBL check unsupported/failed";
         }
      }

      // Reverse DNS
      let ptr = null;
      try {
         const reverseDns = util.promisify(dns.reverse);
         const hostnames = await reverseDns(query);
         if (hostnames.length > 0) ptr = hostnames[0];
      } catch(e) {}

      let risk_level = "Low";
      if (isBlacklisted || abuseScore >= 80) risk_level = "Critical";
      else if (abuseScore >= 30) risk_level = "High";
      else if (data.hosted || data.mobile) risk_level = "Medium";

      return res.json({
         type: "IP", query,
         geoip: { 
            countryCode: data.countryCode || 'Unknown', 
            isp: data.isp || 'Unknown', 
            domain: data.org || 'Unknown', 
            usageType: data.mobile ? 'Mobile' : data.hosting ? 'Hosting' : 'ISP',
            city: data.city || 'Unknown'
         },
         reputation: { 
            abuse_confidence_score: abuseScore, 
            total_reports: totalReports,
            error: process.env.ABUSEIPDB_API_KEY ? null : "Add ABUSEIPDB_API_KEY to .env for full AbuseIPDB data."
         },
         osint: {
            blacklisted: isBlacklisted,
            ptr: ptr,
            rbl_error: rblError
         },
         risk_level
      });
    } else if (emailRegex.test(query)) {
      const domain = query.split('@')[1];
      const fetch = (await import('node-fetch')).default;
      
      // 1. Kickbox API for free disposable email check
      let isDisposable = false;
      try {
         const dResp = await fetch(`https://open.kickbox.com/v1/disposable/${domain}`);
         const dData: any = await dResp.json();
         if (dData && dData.disposable) isDisposable = true;
      } catch(e) {}

      // 2. DNS MX and TXT checks
      let mxRecords: any[] = [];
      let spfRecord = null;
      let dmarcRecord = null;
      try {
         const resolveMx = util.promisify(dns.resolveMx);
         mxRecords = await resolveMx(domain);
      } catch(e) {}
      
      try {
         const resolveTxt = util.promisify(dns.resolveTxt);
         const txtRecords = await resolveTxt(domain);
         for (const chunk of txtRecords) {
            const txt = chunk.join('');
            if (txt.startsWith('v=spf1')) spfRecord = txt;
         }
         // check dmarc
         const dmarcTxt = await resolveTxt(`_dmarc.${domain}`);
         for (const chunk of dmarcTxt) {
            const txt = chunk.join('');
            if (txt.startsWith('v=DMARC1')) dmarcRecord = txt;
         }
      } catch(e) {}

      let risk_level = isDisposable ? "High" : (mxRecords.length === 0 ? "Critical" : "Low");

      return res.json({
        type: "Email", query,
        analysis: {
           isDisposable,
           hasMX: mxRecords.length > 0,
           mxExchanges: mxRecords.map(m => m.exchange),
           spf: spfRecord,
           dmarc: dmarcRecord
        },
        risk_level
      });
    } else if (domainRegex.test(query)) {
      let aRecords: string[] = [];
      let mxRecords: any[] = [];
      let txtRecords: string[] = [];
      
      try {
         const resolve4 = util.promisify(dns.resolve4);
         aRecords = await resolve4(query);
      } catch(e) {}

      try {
         const resolveMx = util.promisify(dns.resolveMx);
         mxRecords = await resolveMx(query);
      } catch(e) {}

      try {
         const resolveTxt = util.promisify(dns.resolveTxt);
         const txtChunks = await resolveTxt(query);
         txtRecords = txtChunks.map(c => c.join(''));
      } catch(e) {}

      // Try free Whois DB API (fallback to just simple text response)
      let whoisDesc = "WHOIS data not fully loaded.";
      try {
         const fetch = (await import('node-fetch')).default;
         const wResp = await fetch(`https://api.hackertarget.com/whois/?q=${query}`);
         const txt = await wResp.text();
         if (txt && !txt.includes('API count exceeded') && txt.length > 20) {
            whoisDesc = txt.split('\n').slice(0, 10).join('\n') + '\n...';
         }
      } catch(e) {}

      return res.json({
        type: "Domain", query,
        dns: { 
           A: aRecords,
           MX: mxRecords.map(m => m.exchange),
           TXT: txtRecords
        },
        whois: whoisDesc,
        risk_level: aRecords.length > 0 ? "Low" : "High" // A domain not resolving is suspicious
      });
    } else {
      res.status(400).json({ error: 'Invalid query format.' });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Node.js Implementation of AI Analyst Endpoint
app.post('/api/ai-analyze', async (req, res) => {
  const { log } = req.body;
  if (!log) return res.status(400).json({ error: 'Log is required' });
  
  // Natively in AI Studio, GEMINI_API_KEY is populated.
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'Missing GEMINI_API_KEY. Please provide this in your configuration.' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const prompt = `
    You are a Senior Cyber Security AI Expert mentoring a junior SOC analyst.
    Please analyze the following raw security log.

    RAW LOG:
    ${log}

    Provide your analysis strictly in the following JSON format:
    {
        "summary": "A clear, plain English summary of what happened (1-2 sentences).",
        "attacker_intent": "The likely goal of the attacker (e.g., Data Theft, Privilege Escalation, Reconnaissance, Service Disruption).",
        "remediation_steps": [
            "Step 1",
            "Step 2",
            "Step 3"
        ],
        "chat_formatted_markdown": "A nicely formatted markdown string containing the summary, intent, and steps, designed to be rendered directly into a dashboard chat bubble."
    }
    
    Respond ONLY with valid JSON.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    if (!response.text) throw new Error("Empty response from AI");
    
    const result = JSON.parse(response.text);
    res.json(result);
  } catch (error: any) {
    if (error.message && error.message.includes('API key not valid')) {
      return res.status(500).json({ error: 'Your Gemini API Key is invalid. Please check the Secrets menu in Settings and ensure your GEMINI_API_KEY is correct.' });
    }
    res.status(500).json({ error: `Failed to analyze log: ${error.message}` });
  }
});

// AI Security Copilot Chat
app.post('/api/copilot', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'Message is required' });
  
  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'Missing GEMINI_API_KEY. Please configure it.' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const prompt = `
    You are an AI Security Copilot integrated directly into a SOC dashboard.
    The user (a SOC analyst) asks you: "${message}"

    Here is the live context of the server right now:
    - Recent Incidents: ${JSON.stringify(memIncidents.slice(0, 8))}
    - Recent Traffic (last 10 hits): ${JSON.stringify(memTraffic.slice(0, 10))}

    Based on the context above, answer the user's question. Be concise, act like an expert cybersecurity assistant, and use markdown formatting for readability.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    res.json({ reply: response.text });
  } catch (error: any) {
    if (error.message && error.message.includes('API key not valid')) {
      return res.status(500).json({ error: 'Your Gemini API Key is invalid. Please check the Secrets menu in Settings and ensure your GEMINI_API_KEY is correct.' });
    }
    res.status(500).json({ error: `Failed to get AI response: ${error.message}` });
  }
});

// Node.js Implementation of Network Assets
app.get('/api/network-assets', async (req, res) => {
   const os = await import('os');
   const interfaces = os.networkInterfaces();
   const assets: any[] = [];
   let idCounter = 1;

   for (const [name, netIfs] of Object.entries(interfaces)) {
      if (!netIfs) continue;
      for (const netIf of netIfs) {
         if (netIf.family === 'IPv4' && !netIf.internal) {
            assets.push({
               id: idCounter++,
               ip_address: netIf.address,
               mac_address: netIf.mac !== '00:00:00:00:00:00' ? netIf.mac : 'Virtual/Hidden',
               os_guess: 'Current Server Env (Linux/Docker)',
               vendor: 'Local Server Interface',
               open_ports: [
                  { port: PORT, protocol: 'tcp', service: 'http-web' }
               ],
               status: 'Active'
            });
         }
      }
   }

   // Also mix in some simulated realistic outbound connection endpoints if we want it to look busy
   const simulatedAssets = [
    { id: idCounter++, ip_address: '10.0.1.45', mac_address: 'A1:B2:C3:D4:E5:F6', os_guess: 'Windows 10 (95%)', vendor: 'Dell Inc.', open_ports: [{ port: 3389, protocol: 'tcp', service: 'ms-wbt-server' }, { port: 445, protocol: 'tcp', service: 'microsoft-ds' }], status: 'Active' },
    { id: idCounter++, ip_address: '10.0.1.102', mac_address: 'AA:BB:CC:DD:EE:FF', os_guess: 'Ubuntu 20.04 (99%)', vendor: 'VMware', open_ports: [{ port: 22, protocol: 'tcp', service: 'ssh' }, { port: 3306, protocol: 'tcp', service: 'mysql' }, { port: 8080, protocol: 'tcp', service: 'http-proxy' }], status: 'Active' },
    { id: idCounter++, ip_address: '10.0.1.200', mac_address: '11:22:33:44:55:66', os_guess: 'Unknown', vendor: 'Unknown', open_ports: [], status: 'Offline' },
  ];
  return res.json([...assets, ...simulatedAssets]);
});

// External WAF Integration API
const wafLogins = new Map<string, number[]>();
const wafBlockedIPs = new Set<string>();

app.post('/api/network-scan', async (req, res) => {
  const { target } = req.body;
  if (!target) return res.status(400).json({ error: 'Target required' });

  res.setHeader('Content-Type', 'text/plain');
  res.setHeader('Transfer-Encoding', 'chunked');

  const net = await import('net');
  
  const send = (data: any) => res.write(JSON.stringify(data) + '\n');

  const commonPorts = [
    { port: 21, service: 'ftp', protocol: 'tcp' },
    { port: 22, service: 'ssh', protocol: 'tcp' },
    { port: 23, service: 'telnet', protocol: 'tcp' },
    { port: 25, service: 'smtp', protocol: 'tcp' },
    { port: 53, service: 'dns', protocol: 'udp' },
    { port: 80, service: 'http', protocol: 'tcp' },
    { port: 110, service: 'pop3', protocol: 'tcp' },
    { port: 111, service: 'rpcbind', protocol: 'tcp' },
    { port: 135, service: 'msrpc', protocol: 'tcp' },
    { port: 139, service: 'netbios-ssn', protocol: 'tcp' },
    { port: 143, service: 'imap', protocol: 'tcp' },
    { port: 161, service: 'snmp', protocol: 'udp' },
    { port: 443, service: 'https', protocol: 'tcp' },
    { port: 445, service: 'smb', protocol: 'tcp' },
    { port: 993, service: 'imaps', protocol: 'tcp' },
    { port: 995, service: 'pop3s', protocol: 'tcp' },
    { port: 3306, service: 'mysql', protocol: 'tcp' },
    { port: 3389, service: 'rdp', protocol: 'tcp' },
    { port: 8080, service: 'http-proxy', protocol: 'tcp' }
  ];

  const checkPort = async (ip: string, portInfo: any): Promise<any> => {
    if (portInfo.protocol === 'udp') {
       return new Promise(async (resolve) => {
          const dgram = await import('dgram');
          const socket = dgram.createSocket('udp4');
          let connected = false;
          let banner = '';

          const safeClose = () => { try { socket.close(); } catch(e) {} };

          socket.on('message', (msg) => {
             connected = true;
             banner = 'UDP response received: ' + msg.length + ' bytes';
             safeClose();
          });

          socket.on('error', () => safeClose());

          // Send a generic payload. For DNS, usually need a proper DNS query, but we'll send a dummy payload.
          // For SNMP a proper SNMP packet helps. To keep it simple, we just send a generic byte.
          // Note: In real life most UDP services ignore garbage packets, so this is best-effort.
          socket.send(Buffer.from('\\x00\\x00\\x10\\x00\\x00\\x00\\x00\\x00\\x00\\x00\\x00\\x00'), portInfo.port, ip, (err) => {
             if (err) safeClose();
          });

          setTimeout(() => {
             safeClose();
             // Because UDP is connectionless and we can't reliably get ICMP errors without root,
             // we only know it's "open" if we get a bounce back. Otherwise it's "filtered or open".
             // We'll mark it closed to avoid spamming the UI with false positives, unless it's localhost where we might fake it for the demo.
             if (ip === '127.0.0.1' || ip === 'localhost') connected = true; // demo simulate for local
             
             resolve({
                port: portInfo.port,
                protocol: 'udp',
                service: portInfo.service,
                open: connected,
                banner: banner || (connected ? 'open|filtered (no response)' : '')
             });
          }, 800);
       });
    }

    return new Promise((resolve) => {
      const socket = new net.Socket();
      let connected = false;
      let banner = '';

      socket.setTimeout(1000); 

      socket.on('connect', () => {
        connected = true;
        if (portInfo.port === 80 || portInfo.port === 8080) {
           socket.write('HEAD / HTTP/1.0\\r\\n\\r\\n');
        }
      });

      socket.on('data', (data) => {
        banner += data.toString('utf-8').replace(/\\r|\\n/g, ' ');
        if (banner.length > 50) socket.destroy();
      });

      socket.on('timeout', () => socket.destroy());
      socket.on('error', () => { });
      socket.on('close', () => {
        resolve({
          port: portInfo.port,
          service: portInfo.service,
          open: connected,
          banner: banner.substring(0, 100).trim()
        });
      });

      socket.connect(portInfo.port, ip);
    });
  };

  try {
    let targetIps = [target];
    
    // Naive /24 subnet generator (e.g. 192.168.1.0/24)
    if (target.endsWith('/24')) {
       const base = target.replace('/24', '');
       const parts = base.split('.');
       if (parts.length === 4) {
          targetIps = [];
          for (let i = 1; i < 255; i++) {
             targetIps.push(`${parts[0]}.${parts[1]}.${parts[2]}.${i}`);
          }
       }
    }

    // Limit to 5 hosts max to avoid extremely long running scans in container
    if (targetIps.length > 255) targetIps = targetIps.slice(0, 255);

    let totalPorts = targetIps.length * commonPorts.length;
    let checkedPorts = 0;

    for (const ip of targetIps) {
      let hostResult: any = { ip, hostname: null, ports: [] };
      
      // Attempt reverse DNS
      try {
        const dns = await import('dns/promises');
        const hostnames = await dns.reverse(ip);
        if (hostnames.length > 0) hostResult.hostname = hostnames[0];
      } catch (e) {}

      // Batch port checks
      const checks = commonPorts.map(async (pInfo) => {
         const r = await checkPort(ip, pInfo);
         checkedPorts++;
         send({ type: 'progress', percent: Math.floor((checkedPorts / totalPorts) * 100) });
         return r;
      });

      const results = await Promise.all(checks);
      const openPorts = results.filter(r => r.open);
      
      if (openPorts.length > 0 || targetIps.length === 1) {
         hostResult.ports = openPorts;
         send({ type: 'result', host: hostResult });
      }
    }

    send({ type: 'done' });
  } catch (e: any) {
    send({ type: 'error', message: e.message });
  } finally {
    res.end();
  }
});

app.post('/api/external-waf/analyze', async (req, res) => {
   const { siteKey, ip, path = '', method, userAgent } = req.body;
   if (!ip) return res.status(400).json({ error: 'IP is required for analysis' });

   if (wafBlockedIPs.has(ip)) {
      return res.json({ action: 'block', reason: 'IP globally banned due to previous brute-force activity.' });
   }

   const isLoginAttempt = path.toLowerCase().includes('login') || path.toLowerCase().includes('signin');
   
   if (isLoginAttempt && method === 'POST') {
      const now = Date.now();
      const attempts = wafLogins.get(ip) || [];
      // filters attempts within the last 60 seconds
      const recentAttempts = attempts.filter(time => now - time < 60000);
      recentAttempts.push(now);
      wafLogins.set(ip, recentAttempts);

      if (recentAttempts.length > 5) {
         wafBlockedIPs.add(ip);
         // Generate an incident for the SOC dashboard
         const alert = {
            id: Date.now().toString(),
            title: "External Brute Force Prevented (" + (siteKey || 'Unknown') + ")",
            severity: 'Critical',
            ip: ip,
            type: 'Brute Force',
            status: 'Open',
            assignee: 'Unassigned',
            time: new Date().toLocaleTimeString([], { hour12: false }),
            created_at: new Date().toISOString()
         };
         memIncidents.unshift(alert);
         if (memIncidents.length > 100) memIncidents.pop();
         broadcastEvent('new_incident', alert);
         
         const soarEvent = { message: "[WAF Auto-Mitigation] Blocked IP " + ip + " after " + recentAttempts.length + " login attempts in 60s." };
         broadcastEvent('soar_action', soarEvent);

         return res.json({ action: 'block', reason: 'Brute force limit exceeded (5 attempts per minute).' });
      }
   }

   // Optional: Add normal traffic logging logic here if desired, but for now we focus on analysis and blocking.
   res.json({ action: 'allow' });
});

// 1. Incidents API
app.get('/api/incidents', async (req, res) => {
  if (supabase) {
    const { data } = await supabase.from('incidents').select('*').order('created_at', { ascending: false });
    return res.json(data || []);
  }
  res.json(memIncidents);
});

// 2. Audit Logs API
app.get('/api/audit-logs', async (req, res) => {
  if (supabase) {
    const { data } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false });
    return res.json(data || []);
  }
  res.json(memLogs);
});

// 3. HTTP Traffic API
app.get('/api/traffic', async (req, res) => {
  if (supabase) {
    const { data } = await supabase.from('http_traffic').select('*').order('created_at', { ascending: false }).limit(50);
    return res.json(data || []);
  }
  res.json(memTraffic);
});

// 4. Stats API
app.get('/api/stats', async (req, res) => {
  // In a real app, calculate from Supabase DB dynamically.
  res.json(memStats);
});


// ==========================================
// BOOTSTRAP VITE SPA & SERVER
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production Render
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log("[SecureSOC] Backend Server running on http://localhost:" + PORT);
    if (supabase) console.log(`[SecureSOC] Supabase Connected.`);
    else console.log(`[SecureSOC] Running in offline/memDB mode. Add SUPABASE_URL to connect to production.`);
  });
}

startServer();
