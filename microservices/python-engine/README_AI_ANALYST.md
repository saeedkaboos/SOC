# AI Security Log Analyst

This module uses Google GenAI (Gemini) to analyze raw, complex security logs and output plain English explanations, intents, and actionable remediation steps.

## Usage

You must expose your Gemini API key in the environment variables:
```bash
export GEMINI_API_KEY="your-api-key"
```

## Running the Example
```bash
cd microservices/python-engine
python3 ai_analyst.py
```

## Integration with Laravel
Your Laravel backend can invoke this Python script using `symfony/process` or this module can be integrated into the Redis queue processor (`analyzer.py`) and listen for logs requiring AI-based diagnosis. The resulting JSON includes a ready-to-use `chat_formatted_markdown` field constructed specifically to be styled nicely inside a React Component or Laravel blade view.
