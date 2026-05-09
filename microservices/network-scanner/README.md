# Network Scanner Module

This module is responsible for identifying active machines and services within the local infrastructure.

## Prerequisites
- **Python 3.x**
- **Nmap binary**: Installed on the host (`apt install nmap` or equivalent)
- Root/Administrator Privileges: Nmap requires `pcap` bindings or raw sockets (root privileges) to perform Operating System fingerprinting (`-O`) and resolve Link Layer MAC Addresses.

## Setup
```bash
cd microservices/network-scanner
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

## Running the Discovery Script
It is recommended to run this with `sudo` against your local subnet. The script separates operational logs (`stderr`) from the actual structured JSON data (`stdout`). This allows you to "pipe" the stdout directly into another tool or Laravel command.

```bash
sudo python3 asset_discovery.py 192.168.1.0/24 > network_assets.json
```

## Integration with Laravel
You can create a Laravel Artisan Command (e.g., `php artisan soc:import-assets`) that calls this python script using `symfony/process`. Because `stdout` only spits out JSON, Laravel can natively `json_decode()` the output and `upsert()` it directly into the PostgreSQL database!
