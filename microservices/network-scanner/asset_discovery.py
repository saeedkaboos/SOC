import nmap
import json
import os
import sys

def scan_network(target_network):
    # Initialize the PortScanner
    try:
        nm = nmap.PortScanner()
    except nmap.PortScannerError:
        print("Error: Nmap not found. Please ensure nmap is installed on your system.", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"Unexpected error initializing nmap: {e}", file=sys.stderr)
        sys.exit(1)

    print(f"Starting asset discovery on {target_network}...", file=sys.stderr)
    
    # Nmap Arguments:
    # -O: Enable OS detection (requires root privileges)
    # -p 22,80,443,3306,8080: Scan specific ports
    # -T4: Aggressive timing for faster execution
    # -n: Never do DNS resolution (speeds up scan on LAN)
    
    # OS Fingerprinting and MAC address resolution strictly require root privileges.
    if os.geteuid() != 0:
        print(
            "WARNING: You are not running as root. OS Fingerprinting (-O) and accurate MAC Address "
            "identification will likely fail or output 'Unknown'. Please run this via sudo.", 
            file=sys.stderr
        )

    scan_args = "-O -p 22,80,443,3306,8080 -T4 -n"
    
    try:
        nm.scan(hosts=target_network, arguments=scan_args)
    except Exception as e:
        print(f"Error during nmap scan: {e}", file=sys.stderr)
        sys.exit(1)

    discovered_assets = []

    for host in nm.all_hosts():
        # Only process hosts that are alive
        if nm[host].state() != 'up':
            continue
            
        asset = {
            "ip_address": host,
            "mac_address": "Unknown",
            "vendor": "Unknown",
            "os_guess": "Unknown",
            "open_ports": []
        }

        # Extract MAC address (Requires root and scanning same subnet)
        if 'mac' in nm[host]['addresses']:
            asset['mac_address'] = nm[host]['addresses']['mac']
            
        # Extract Vendor lookup (usually provided by nmap-mac-prefixes)
        if 'vendor' in nm[host] and asset['mac_address'] in nm[host]['vendor']:
            asset['vendor'] = nm[host]['vendor'][asset['mac_address']]

        # Extract OS Fingerprint match
        if 'osmatch' in nm[host] and len(nm[host]['osmatch']) > 0:
            best_match = nm[host]['osmatch'][0] # Take the highest accuracy match
            asset['os_guess'] = f"{best_match['name']} ({best_match['accuracy']}%)"
            
        # Extract Open Ports targeting our specific port list
        if 'tcp' in nm[host]:
            for port in sorted(nm[host]['tcp'].keys()):
                state = nm[host]['tcp'][port]['state']
                if state == 'open':
                    service = nm[host]['tcp'][port]['name']
                    asset['open_ports'].append({
                        "port": port,
                        "protocol": "tcp",
                        "service": service
                    })

        discovered_assets.append(asset)

    return discovered_assets

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: sudo python3 asset_discovery.py <target_network_cidr>", file=sys.stderr)
        print("Example: sudo python3 asset_discovery.py 192.168.1.0/24", file=sys.stderr)
        sys.exit(1)

    target = sys.argv[1]
    assets = scan_network(target)
    
    # Output ONLY structured JSON to stdout so it can be easily piped/imported into Laravel
    print(json.dumps(assets, indent=4))
