import React, { useState } from 'react';
import { Shield, Code, Server, Copy, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';

export default function WafIntegrations() {
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);

  const handleCopy = (code: string, type: string) => {
    navigator.clipboard.writeText(code);
    setCopiedSnippet(type);
    setTimeout(() => setCopiedSnippet(null), 2000);
  };

  const currentUrl = typeof window !== 'undefined' ? window.location.origin : 'https://your-soc-dashboard.com';

  const nodeJsSnippet = `
// Install node-fetch if necessary
import fetch from 'node-fetch';

// Add this middleware BEFORE your routes
app.use(async (req, res, next) => {
  try {
    const wafRes = await fetch('${currentUrl}/api/external-waf/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        siteKey: 'my-production-app',
        ip: req.ip || req.connection.remoteAddress,
        path: req.path,
        method: req.method,
        userAgent: req.headers['user-agent']
      })
    });
    
    const decision = await wafRes.json();
    if (decision.action === 'block') {
      return res.status(403).json({ error: 'Blocked by SecureSOC WAF', reason: decision.reason });
    }
  } catch (err) {
    console.error('WAF analysis failed', err);
  }
  next();
});
`.trim();

  const phpSnippet = `
<?php
function check_waf() {
    $url = '${currentUrl}/api/external-waf/analyze';
    $data = [
        'siteKey' => 'my-php-site',
        'ip' => $_SERVER['REMOTE_ADDR'],
        'path' => parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH),
        'method' => $_SERVER['REQUEST_METHOD'],
        'userAgent' => $_SERVER['HTTP_USER_AGENT']
    ];

    $options = [
        'http' => [
            'header'  => "Content-type: application/json\r\n",
            'method'  => 'POST',
            'content' => json_encode($data),
            'timeout' => 2 // Keep it fast so it doesn't block site
        ]
    ];
    $context  = stream_context_create($options);
    
    // Suppress warning if WAF is unreachable
    $result = @file_get_contents($url, false, $context);
    if ($result !== FALSE) {
        $decision = json_decode($result, true);
        if (isset($decision['action']) && $decision['action'] === 'block') {
            header('HTTP/1.0 403 Forbidden');
            echo "Access Denied by SecureSOC WAF: " . htmlspecialchars($decision['reason']);
            exit;
        }
    }
}

// Call the function on every request
check_waf();
?>
`.trim();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white mb-1">External WAF Integrations</h2>
          <p className="text-slate-400">Protect any external server or website using our centralized SOC Intelligence engine.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Node.js Integration Card */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col"
        >
          <div className="p-5 border-b border-slate-800 bg-slate-950 flex items-center gap-3">
            <Server className="text-emerald-500 w-6 h-6" />
            <h3 className="text-lg font-semibold text-white">Node.js (Express) Endpoint</h3>
          </div>
          <div className="p-5 flex-1 space-y-4">
            <p className="text-sm text-slate-300">
              Integrate SecureSOC seamlessly into your Express apps. This middleware will evaluate login attempts and block brute-force attacks automatically on your remote Node instances.
            </p>
            <div className="relative">
              <div className="absolute top-0 right-0 p-2">
                <button 
                  onClick={() => handleCopy(nodeJsSnippet, 'node')}
                  className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded-md text-slate-300 transition-colors"
                  title="Copy to clipboard"
                >
                  {copiedSnippet === 'node' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <pre className="bg-slate-950 text-slate-300 p-4 rounded-lg text-xs overflow-x-auto border border-slate-800">
                <code>{nodeJsSnippet}</code>
              </pre>
            </div>
          </div>
        </motion.div>

        {/* PHP Integration Card */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col"
        >
          <div className="p-5 border-b border-slate-800 bg-slate-950 flex items-center gap-3">
            <Code className="text-blue-500 w-6 h-6" />
            <h3 className="text-lg font-semibold text-white">PHP Backend Integration</h3>
          </div>
          <div className="p-5 flex-1 space-y-4">
            <p className="text-sm text-slate-300">
              Protect your WordPress or bespoke PHP sites. Add this snippet at the top of your <code>index.php</code> to enforce blocklists across all web paths.
            </p>
            <div className="relative">
              <div className="absolute top-0 right-0 p-2">
                <button 
                  onClick={() => handleCopy(phpSnippet, 'php')}
                  className="p-1.5 bg-slate-700 hover:bg-slate-600 rounded-md text-slate-300 transition-colors"
                  title="Copy to clipboard"
                >
                  {copiedSnippet === 'php' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <pre className="bg-slate-950 text-slate-300 p-4 rounded-lg text-xs overflow-x-auto border border-slate-800">
                <code>{phpSnippet}</code>
              </pre>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="bg-indigo-900/40 border border-indigo-500/30 rounded-xl p-5 flex items-start gap-4">
        <Shield className="w-6 h-6 text-indigo-400 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-indigo-200 font-medium mb-1">How External WAF Analysis Works</h4>
          <p className="text-indigo-300 text-sm leading-relaxed">
            The external scripts make an outbound API request to your SecureSOC server <strong>(/api/external-waf/analyze)</strong>.
            The SOC dashboard analyzes the metadata (IP, path, HTTP method). If a brute-force pattern is detected (e.g., &gt;5 requests to <code>/login</code> within 60 seconds), the SOC dashboard blocks the IP immediately across all endpoints linked to the system, and raises an emergency <strong>Critical SOAR Alert</strong> here on the dashboard.
          </p>
        </div>
      </div>
    </div>
  );
}
