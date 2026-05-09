import sys
import json
import os
import re
import requests
import dns.resolver
import whois

ABUSEIPDB_API_KEY = os.environ.get("ABUSEIPDB_API_KEY", "")

def analyze_ip(ip):
    # Determine GeoIP and Reputation (using AbuseIPDB as primary)
    profile = {
        "type": "IP",
        "query": ip,
        "geoip": {},
        "reputation": {},
        "risk_level": "Low"
    }

    if not ABUSEIPDB_API_KEY:
        profile["reputation"]["error"] = "No AbuseIPDB API key provided. Using mock data for demonstration."
        # Mock values for education
        profile["geoip"] = {"countryCode": "US", "isp": "Simulated ISP", "usageType": "Data Center"}
        profile["reputation"] = {"abuse_confidence_score": 85, "total_reports": 10}
        profile["risk_level"] = "Critical"
        return profile

    try:
        url = 'https://api.abuseipdb.com/api/v2/check'
        querystring = {'ipAddress': ip, 'maxAgeInDays': '90'}
        headers = {'Accept': 'application/json', 'Key': ABUSEIPDB_API_KEY}
        
        response = requests.get(url, headers=headers, params=querystring, timeout=10)
        if response.status_code == 200:
            data = response.json().get('data', {})
            profile["geoip"] = {
                "countryCode": data.get("countryCode"),
                "isp": data.get("isp"),
                "domain": data.get("domain"),
                "usageType": data.get("usageType")
            }
            score = data.get("abuseConfidenceScore", 0)
            profile["reputation"] = {
                "abuse_confidence_score": score,
                "total_reports": data.get("totalReports"),
            }
            if score >= 80:
                profile["risk_level"] = "Critical"
            elif score >= 40:
                profile["risk_level"] = "High"
            elif score > 0:
                profile["risk_level"] = "Medium"
    except Exception as e:
        profile["reputation"]["error"] = str(e)

    return profile

def analyze_email(email):
    profile = {
        "type": "Email",
        "query": email,
        "breaches": [],
        "risk_level": "Low"
    }
    # Simulate Have I Been Pwned API (as it typically requires a paid key)
    # If email matches certain test cases, return simulated breach
    if "admin@" in email or "test@" in email or "leak" in email:
        profile["breaches"] = [
            {"name": "LinkedIn (Simulated)", "date": "2012-05-01", "data_classes": ["Emails", "Passwords"]},
            {"name": "Canva (Simulated)", "date": "2019-05-24", "data_classes": ["Emails", "Passwords", "Names"]}
        ]
        profile["risk_level"] = "High"
    else:
        profile["breaches"] = []
        profile["risk_level"] = "Low"
        
    return profile

def analyze_domain(domain):
    profile = {
        "type": "Domain",
        "query": domain,
        "whois": {},
        "dns": {},
        "risk_level": "Low"
    }

    # WHOIS Lookup
    try:
        w_info = whois.whois(domain)
        profile["whois"] = {
            "registrar": w_info.registrar,
            "creation_date": str(w_info.creation_date[0]) if isinstance(w_info.creation_date, list) else str(w_info.creation_date),
            "expiration_date": str(w_info.expiration_date[0]) if isinstance(w_info.expiration_date, list) else str(w_info.expiration_date),
            "name_servers": w_info.name_servers
        }
    except Exception as e:
        profile["whois"]["error"] = str(e)

    # DNS Record Analysis
    dns_info = {}
    try:
        for qtype in ['A', 'MX', 'TXT']:
            try:
                answers = dns.resolver.resolve(domain, qtype)
                dns_info[qtype] = [rdata.to_text() for rdata in answers]
            except Exception:
                dns_info[qtype] = []
        profile["dns"] = dns_info
    except Exception as e:
        profile["dns"]["error"] = str(e)
    
    return profile

def analyze_query(query):
    query = query.strip()
    # Simple regexes to determine the query type
    ip_regex = r"^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$"
    email_regex = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
    domain_regex = r"^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$"

    if re.match(ip_regex, query):
        return analyze_ip(query)
    elif re.match(email_regex, query):
        return analyze_email(query)
    elif re.match(domain_regex, query):
        return analyze_domain(query)
    else:
        return {"error": "Invalid query format. Must be IP, Email, or Domain.", "query": query}

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No query provided. Usage: python3 threat_intel_analyst.py <query>"}))
        sys.exit(1)
        
    target_query = sys.argv[1]
    result = analyze_query(target_query)
    
    # Output only JSON to stdout so it can be parsed easily by a consumer process
    print(json.dumps(result, indent=4))
