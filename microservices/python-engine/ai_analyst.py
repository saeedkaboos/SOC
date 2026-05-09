import os
import json
from google import genai
from google.genai import types

def analyze_security_log(raw_log: str) -> dict:
    """
    Analyzes a raw, cryptic security log using an LLM and returns a structured
    response suitable for displaying in a chat bubble on a SOC dashboard.
    """
    api_key = os.environ.get("GEMINI_API_KEY")
    
    if not api_key:
        return {
            "error": "LLM API Key not configured. Please set GEMINI_API_KEY."
        }

    client = genai.Client(api_key=api_key)
    
    prompt = f"""
    You are a Senior Cyber Security AI Expert mentoring a junior SOC analyst.
    Please analyze the following raw security log.

    RAW LOG:
    {raw_log}

    Provide your analysis strictly in the following JSON format:
    {{
        "summary": "A clear, plain English summary of what happened (1-2 sentences).",
        "attacker_intent": "The likely goal of the attacker (e.g., Data Theft, Privilege Escalation, Reconnaissance, Service Disruption).",
        "remediation_steps": [
            "Step 1",
            "Step 2",
            "Step 3"
        ],
        "chat_formatted_markdown": "A nicely formatted markdown string containing the summary, intent, and steps, designed to be rendered directly into a dashboard chat bubble."
    }}
    
    Respond ONLY with valid JSON.
    """

    try:
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            ),
        )
        
        # Parse the JSON response returned by the model
        result = json.loads(response.text)
        return result
        
    except Exception as e:
        return {
            "error": f"Failed to analyze log using AI: {str(e)}"
        }

# Example Usage
if __name__ == "__main__":
    example_modsec_log = '[client 192.168.1.100] ModSecurity: Warning. Pattern match "(?i)(?:\\\\x22|\\\\x27|\\\\x60).*(?:\\\\x22|\\\\x27|\\\\x60)" at ARGS:username. [file "REQUEST-942-APPLICATION-ATTACK-SQLI.conf"] [id "942100"] [msg "SQL Injection Attack Detected via libinjection"] [data "Matched Data: 1\' OR \'1\'=\'1 found within ARGS:username: admin\' OR \'1\'=\'1"] [severity "CRITICAL"]'
    
    analysis = analyze_security_log(example_modsec_log)
    print(json.dumps(analysis, indent=4))
