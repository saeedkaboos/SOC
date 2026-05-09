import asyncio
import asyncpg
import os
import subprocess
import logging

# Configuration
DB_DSN = os.environ.get("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/securesoc")

# Safety Check - IP Whitelist
WHITELISTED_IPS = [
    "127.0.0.1",
    "0.0.0.0",
    "::1",
    "192.168.1.100", # Example Admin IP
    "192.168.1.1",   # Example Gateway
]

logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(message)s')

def execute_firewall_block(ip):
    """
    Executes a system command to block an IP using UFW.
    Requires the script to run with sudo privileges or proper passwordless sudoers configuration.
    """
    logging.info(f"Attempting to block IP {ip} at the system level...")
    try:
        # Using UFW for simplicity, but iptables could be used like:
        # result = subprocess.run(["sudo", "iptables", "-A", "INPUT", "-s", ip, "-j", "DROP"], ...
        result = subprocess.run(
            ["sudo", "-n", "ufw", "deny", "from", ip],
            capture_output=True,
            text=True
        )
        if result.returncode == 0:
            logging.info(f"System successfully added UFW deny rule for {ip}.")
            return True, "UFW block rule successfully applied."
        else:
            logging.error(f"Failed to block {ip}. Error: {result.stderr}")
            return False, f"CLI Error: {result.stderr.strip()}"
    except Exception as e:
        logging.error(f"Exception during system call to block {ip}: {e}")
        return False, str(e)

async def process_alert(conn, alert):
    alert_id = alert['id']
    ip = alert['ip_address'] # Assuming 'ip_address' column
    
    if not ip:
        logging.warning(f"Alert ID {alert_id} has no IP address. Skipping.")
        return

    logging.info(f"Processing Alert ID {alert_id} | Type: {alert['type']} | Target IP: {ip}")
    
    # -------------------------
    # SAFETY CHECK (WHITELIST)
    # -------------------------
    if ip in WHITELISTED_IPS:
        logging.warning(f"SAFETY CHECK: IP {ip} is whitelisted. ABORTING block action.")
        await log_action(conn, alert_id, "Firewall Block", "Skipped", f"IP is whitelisted. Safety check passed.")
        await mark_alert_processed(conn, alert_id)
        return

    # -------------------------
    # EXECUTE AUTOMATION
    # -------------------------
    success, details = execute_firewall_block(ip)
    status = "Success" if success else "Failed"

    # -------------------------
    # LOG ACTION TO SOAR DB
    # -------------------------
    await log_action(conn, alert_id, "Firewall Block (UFW)", status, details)

    # Mark the alert as processed so we don't block recursively
    await mark_alert_processed(conn, alert_id)

async def log_action(conn, alert_id, action_type, status, details):
    try:
        await conn.execute('''
            INSERT INTO action_logs (alert_id, action_type, status, details, executed_at)
            VALUES ($1, $2, $3, $4, NOW())
        ''', alert_id, action_type, status, details)
        logging.info(f"Logged action '{action_type}' for Alert ID {alert_id} -> {status}")
    except Exception as e:
        logging.error(f"Failed to insert into action_logs: {e}")

async def mark_alert_processed(conn, alert_id):
    try:
        await conn.execute('UPDATE security_alerts SET status = $1 WHERE id = $2', 'Processed', alert_id)
    except Exception as e:
        logging.error(f"Failed to update alert status for ID {alert_id}: {e}")


async def poll_alerts(pool):
    """
    Polls the 'security_alerts' table for unprocessed Critical Brute Force alerts.
    """
    async with pool.acquire() as conn:
        try:
            records = await conn.fetch('''
                SELECT id, type, severity, ip_address 
                FROM security_alerts 
                WHERE severity = 'Critical' 
                  AND type = 'Brute Force'
                  AND status != 'Processed'
            ''')
            
            for record in records:
                await process_alert(conn, record)
        except Exception as e:
            logging.error(f"Error fetching alerts: {e}")


async def main():
    logging.info("Starting SOAR Automation Playbook...")
    pool = None
    try:
        # Create connection pool
        pool = await asyncpg.create_pool(dsn=DB_DSN)
        logging.info("Connected to SOAR PostgreSQL database.")
    except Exception as e:
        logging.error(f"Could not connect to PostgreSQL: {e}")
        return

    # Polling Loop
    try:
        while True:
            await poll_alerts(pool)
            await asyncio.sleep(5) # Poll every 5 seconds
    except asyncio.CancelledError:
        logging.info("Stopping SOAR playbooks...")
    finally:
        if pool:
            await pool.close()

if __name__ == "__main__":
    asyncio.run(main())
