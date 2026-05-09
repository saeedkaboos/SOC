# SecureSOC Honeypot Isolation Guide

## What is a Honeypot?
A honeypot is a deception mechanism designed to attract bad actors. It simulates an unsecured API or file structure. Because legitimate users have no reason to access these hidden endpoints (like `/admin/config.bak`), **any** traffic hitting these endpoints is immediately classified as malicious with 100% confidence.

## Recommended Directory Structure
```text
/microservices/
  ├── honeypot-go/
  │    ├── main.go      # The web server running the fake endpoints and returning fake data
  │    ├── go.mod
  │    └── README.md
```

## How to Securely Isolate the Honeypot Module

If a honeypot is compromised, it must yield zero access to your actual internal network. Do not run it on the same server, network, or process group as your production database.

### 1. Network Segmentation (DMZ)
Deploy the Honeypot in a completely isolated Subnet (DMZ) or VPC. It should have **zero** routing access to your internal subnets.

### 2. Zero-Trust Database Architecture (Write-Only Access)
Notice in `main.go`, the Honeypot **does not** connect to Supabase/PostgreSQL directly. 
It connects *only* to the Redis Message Broker (`securesoc_honeypot_queue`).
Furthermore, if you configure your Redis ACLs properly, the Honeypot should only have the `LPUSH` permission for that specific queue. Even if an attacker gains Remote Code Execution (RCE) on the Honeypot server, they cannot list, read, or delete alerts; they can only insert into the queue. 

### 3. Tarpitting (Resource Exhaustion Trap)
The script intentionally employs `time.Sleep(2 * time.Second)`. When automated vulnerability scanners (like WPScan or DirBuster) hit the Honeypot, responding slowly ties up the scanner's threads (Tarpitting), effectively slowing down their attack on your real infrastructure while alerting your team.

### 4. Psychological Deception (Canary Tokens)
As seen in the `/api/v1/users/export` mock, the data returned is fake but realistic. Advanced honeypots can embed "Canary Tokens" into these fake DB dumps. For example, injecting a unique fake email address. If that email ever receives spam out in the wild, you instantly confirm a data breach of that artifact.

---
## Integrating Honeypots in SIEM (Python Engine)
The Golang Honeypot intercepts the HTTP traffic, packages the raw payload into a native `HoneypotEvent` JSON, and pushes it to Redis.

The **Python Detection Engine** continuously listens to `securesoc_honeypot_queue` alongside its regular traffic queue. Once it pulls a honeypot event:
1. It immediately assigns it a **Critical** severity (bypassing normal rule evaluation).
2. It calls the `AbuseIPDB API` to append global Threat Intelligence insight to the attacker.
3. It stores the incident and alerts the frontend React Dashboard in real-time.
