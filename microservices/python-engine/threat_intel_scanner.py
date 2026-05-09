import asyncio
import aiohttp
import asyncpg
import os
import logging
from datetime import datetime, timedelta

# Configuration
DB_DSN = os.environ.get("DATABASE_URL", "postgresql://user:pass@localhost:5432/dbname")
ABUSEIPDB_API_KEY = os.environ.get("ABUSEIPDB_API_KEY", "")
API_URL = "https://api.abuseipdb.com/api/v2/check"

# Cache and Rate Limiting
# Memory cache format: {ip: (timestamp, data)}
CACHE = {}
CACHE_TTL = timedelta(hours=24)
RATE_LIMIT = 5  # requests per second
SEMAPHORE = asyncio.Semaphore(RATE_LIMIT)

logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(message)s')

async def check_ip_abuseipdb(session, ip):
    """Fetch Threat Intel data from AbuseIPDB with caching and rate limiting."""
    # Check cache
    if ip in CACHE:
        timestamp, data = CACHE[ip]
        if datetime.now() - timestamp < CACHE_TTL:
            logging.info(f"Cache hit for {ip}")
            return data

    headers = {
        'Accept': 'application/json',
        'Key': ABUSEIPDB_API_KEY
    }
    params = {'ipAddress': ip, 'maxAgeInDays': '90'}
    
    async with SEMAPHORE:
        try:
            async with session.get(API_URL, headers=headers, params=params) as response:
                if response.status == 200:
                    data = await response.json()
                    info = data.get('data', {})
                    result = {
                        'score': info.get('abuseConfidenceScore', 0),
                        'countryCode': info.get('countryCode', ''),
                        'isp': info.get('isp', ''),
                        'domain': info.get('domain', '')
                    }
                    # Update cache
                    CACHE[ip] = (datetime.now(), result)
                    return result
                elif response.status == 429:
                    logging.warning("Rate limit exceeded, backing off for 60 seconds...")
                    await asyncio.sleep(60)
                else:
                    logging.error(f"API Error {response.status} for IP {ip}")
        except Exception as e:
            logging.error(f"Error fetching IP {ip}: {e}")
            
    # Small delay to spread out requests and respect rate limits further
    await asyncio.sleep(1.0 / RATE_LIMIT)
    return None

async def process_ip(session, conn, record):
    """Fetch Threat Intel for a single IP and update the database."""
    ip_id = record['id']
    ip = record['ip']
    
    intel_data = await check_ip_abuseipdb(session, ip)
    
    if intel_data is not None:
        try:
            await conn.execute('''
                UPDATE suspicious_ips 
                SET 
                    threat_score = $1,
                    country = $2,
                    isp = $3,
                    domain = $4,
                    last_scanned = NOW()
                WHERE id = $5
            ''', intel_data['score'], intel_data['countryCode'], intel_data['isp'], intel_data['domain'], ip_id)
            logging.info(f"Updated DB for IP {ip} -> Score: {intel_data['score']}, Country: {intel_data['countryCode']}")
        except Exception as e:
            logging.error(f"Database error updating IP {ip}: {e}")

async def scan_and_update(pool):
    """Query the database for outdated IPs and process them."""
    async with pool.acquire() as conn:
        # Fetch IPs that haven't been scanned recently (e.g., in the last 24 hours) or have never been scanned
        records = await conn.fetch('''
            SELECT id, ip FROM suspicious_ips 
            WHERE last_scanned IS NULL OR last_scanned < NOW() - INTERVAL '1 day'
            LIMIT 50
        ''')
        
        if not records:
            logging.info("No new suspicious IPs to scan at this time.")
            return

        logging.info(f"Found {len(records)} IPs to scan.")
        
        async with aiohttp.ClientSession() as session:
            tasks = []
            for record in records:
                tasks.append(process_ip(session, conn, record))
                
            # Process concurrently, SEMAPHORE handles rate limiting
            await asyncio.gather(*tasks)

async def main():
    if not ABUSEIPDB_API_KEY:
        logging.warning("ABUSEIPDB_API_KEY is not set. Threat Intel scanner requires an API key to function.")
        # Proceeding could fail or just do nothing, we return for safety
        return

    # Initialize connection pool
    try:
        pool = await asyncpg.create_pool(dsn=DB_DSN)
        logging.info("Connected to PostgreSQL database.")
    except Exception as e:
        logging.error(f"Database connection failed: {e}")
        return

    logging.info("Asynchronous Threat Intel Scanner started.")
    
    try:
        while True:
            await scan_and_update(pool)
            
            # Wait 5 minutes before pulling the next batch
            logging.info("Sleeping for 5 minutes before next scan cycle...")
            await asyncio.sleep(300)
    except asyncio.CancelledError:
        logging.info("Scanner stopped.")
    finally:
        await pool.close()

if __name__ == "__main__":
    asyncio.run(main())
