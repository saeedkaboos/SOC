import os
import json
import redis
import requests
import yaml
from supabase import create_client, Client

# Connect to Redis
REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379")
r = redis.Redis.from_url(REDIS_URL)

# Connect to Supabase
SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY) if SUPABASE_URL else None

# Threat Intel APIs
ABUSEIPDB_API_KEY = os.environ.get("ABUSEIPDB_API_KEY", "")

# Load Sigma-like Rules
try:
    RULES_PATH = os.path.join(os.path.dirname(__file__), 'rules', 'sigma_web_rules.yml')
    with open(RULES_PATH, 'r') as f:
        SIGMA_RULES = yaml.safe_load(f).get('rules', [])
except Exception as e:
    print(f"Warning: Could not load Sigma rules. {e}")
    SIGMA_RULES = []

def check_abuseipdb(ip):
    if not ABUSEIPDB_API_KEY or ip in ["127.0.0.1", "localhost", "::1"] or not ip:
        return None
    try:
        url = 'https://api.abuseipdb.com/api/v2/check'
        querystring = {
            'ipAddress': ip,
            'maxAgeInDays': '90'
        }
        headers = {
            'Accept': 'application/json',
            'Key': ABUSEIPDB_API_KEY
        }
        response = requests.get(url, headers=headers, params=querystring, timeout=5)
        if response.status_code == 200:
            data = response.json()
            score = data['data']['abuseConfidenceScore']
            if score > 0:
                print(f"[Intel] IP {ip} has a malicious confidence score of {score}% on AbuseIPDB")
                return f"AbuseIPDB Score: {score}%"
    except Exception as e:
        print(f"Threat Intel API Error: {e}")
    return None

def analyze_payload_sigma(log_data):
    payload = f"{log_data.get('path', '')} {log_data.get('body', '')}".lower()
    
    for rule in SIGMA_RULES:
        # Simple Sigma match engine simulater
        selections = rule.get('detection', {}).get('selection', {}).get('payload', [])
        for pattern in selections:
            if pattern.lower() in payload:
                return rule.get('title'), rule.get('level')
    
    return None, 'Low'

def run_engine():
    print("Python Detection Engine Started (Sigma Enabled). Listening for traffic, syslogs, and honeypot traps...")
    while True:
        # Block until a message is available in one of our Queues
        queue, message = r.brpop(["securesoc_traffic_queue", "securesoc_syslog_queue", "securesoc_honeypot_queue"])
        queue_name = queue.decode("utf-8")
        
        try:
            log_data = json.loads(message)
            ip = log_data.get('ip') or log_data.get('source_ip')
            
            if queue_name == "securesoc_traffic_queue":
                threat, severity = analyze_payload_sigma(log_data)
                
                # Log to HTTP traffic
                if supabase:
                    supabase.table('http_traffic').insert({
                        "method": log_data.get('method', 'UNKNOWN'),
                        "path": log_data.get('path', '/'),
                        "ip": ip,
                        "rule_triggered": threat if threat else "None",
                    }).execute()

                # Trigger Incident if threat detected
                if threat:
                    # Enqueue Threat Intel Query
                    intel_data = check_abuseipdb(ip)
                    incident_title = threat
                    if intel_data:
                        incident_title = f"{threat} | Threat Intel: {intel_data}"
                        severity = "Critical" # Elevate severity if known malicious IP

                    print(f"[ALERT] {severity} Threat from {ip}: {incident_title}")
                    
                    if supabase:
                        supabase.table('incidents').insert({
                            "title": incident_title,
                            "severity": severity,
                            "status": "Open",
                            "ip": ip,
                            "assignee": "Unassigned"
                        }).execute()

            elif queue_name == "securesoc_syslog_queue":
                # Detect SSH Brute-force via raw syslog
                process = log_data.get('process', '')
                msg = log_data.get('message', '').lower()
                
                # Simulated detection Rule
                if "sshd" in process and "failed password" in msg:
                    intel_data = check_abuseipdb(ip)
                    issue_title = "SSH Brute Force Attempt (Syslog)"
                    if intel_data:
                        issue_title += f" [Known Malicious IP: {intel_data}]"
                        
                    print(f"[SYSLOG ALERT] {issue_title} from {ip}")
                    if supabase:
                        supabase.table('incidents').insert({
                            "title": issue_title,
                            "severity": "High" if intel_data else "Medium",
                            "status": "Open",
                            "ip": ip,
                            "assignee": "Unassigned"
                        }).execute()
                        
            elif queue_name == "securesoc_honeypot_queue":
                endpoint = log_data.get('endpoint', '/')
                trap_ip = log_data.get('source_ip', 'Unknown')
                
                intel_data = check_abuseipdb(trap_ip)
                incident_title = f"Honeypot Triggered against Trap Endpoint: {endpoint}"
                if intel_data:
                    incident_title += f" [Intel: {intel_data}]"
                    
                print(f"[HONEYPOT ALERT] CRITICAL Threat from {trap_ip}: {incident_title}")
                
                if supabase:
                    supabase.table('incidents').insert({
                        "title": incident_title,
                        "severity": "Critical",
                        "status": "Open",
                        "ip": trap_ip,
                        "assignee": "Unassigned"
                    }).execute()
                    
                    supabase.table('http_traffic').insert({
                        "method": log_data.get('method', 'GET'),
                        "path": endpoint,
                        "ip": trap_ip,
                        "rule_triggered": "Honeypot Decoy Trap",
                    }).execute()
                
        except Exception as e:
            print(f"Error processing message from Redis: {e}")

if __name__ == "__main__":
    run_engine()
