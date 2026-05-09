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

      return res.json({
         type: "IP", query,
         geoip: { 
            countryCode: data.countryCode || 'Unknown', 
            isp: data.isp || 'Unknown', 
            domain: data.org || 'Unknown', 
            usageType: 'IP-API' 
         },
         reputation: { 
            abuse_confidence_score: abuseScore, 
            total_reports: totalReports,
            error: process.env.ABUSEIPDB_API_KEY ? null : "For full reputation scores, add ABUSEIPDB_API_KEY to your .env file."
         },
         risk_level: abuseScore >= 80 ? "Critical" : abuseScore >= 40 ? "High" : "Low"
      });
    } else if (emailRegex.test(query)) {
      const isBreached = query.includes('admin@') || query.includes('test@') || query.includes('leak');
      return res.json({
        type: "Email", query,
        breaches: isBreached ? [
          { name: "LinkedIn (Simulated)", date: "2012-05-01", data_classes: ["Emails", "Passwords"] },
          { name: "Canva (Simulated)", date: "2019-05-24", data_classes: ["Emails", "Passwords", "Names"] }
        ] : [],
        risk_level: isBreached ? "High" : "Low"
      });
    } else if (domainRegex.test(query)) {
      dns.resolve(query, 'A', (err, addresses) => {
        return res.json({
          type: "Domain", query,
          whois: { error: "WHOIS lookup requires external binary/API in full Node.js app." },
          dns: { A: addresses || [], error: err ? err.message : null },
          risk_level: "Medium"
        });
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
    res.status(500).json({ error: `Failed to analyze log: ${error.message}` });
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
    console.log(`[SecureSOC] Backend Server running on http://localhost:${PORT}`);
    if (supabase) console.log(`[SecureSOC] Supabase Connected.`);
    else console.log(`[SecureSOC] Running in offline/memDB mode. Add SUPABASE_URL to connect to production.`);
  });
}

startServer();
