# SecureSOC Deploy Guide (Render + Supabase + GitHub)

This repository contains the full Microservices architecture exactly as requested:

## Architecture Structure

1. **Go Agent (`/microservices/go-agent`)**: Acts as a high-speed reverse proxy. It intercepts traffic, copies the metadata (Headers, Path, Payloads), sends it instantly to a Redis Queue, and forwards the genuine traffic to the target web app without latency.
2. **Python Detection Engine (`/microservices/python-engine`)**: Connects to the Redis Queue. Pulls the traffic logs, analyzes them against Regex Signatures (SQLi, XSS, Path Traversal), and inserts alerts directly into the Supabase PostgreSQL database.
3. **PHP/Laravel Backend (`/microservices/laravel-backend`)**: Connects to the exact same Supabase PostgreSQL database to fetch the Incidents and Logs, and manages the dashboard access / websockets rules.
4. **React Dashboard (`/src`)**: The beautiful SOC interface you previewed.

## How to Deploy to Render & Supabase

### Step 1: Push to GitHub
1. Export this project to your GitHub account (You can download the ZIP and push it, or use the GitHub export button).

### Step 2: Set up Supabase (Database)
1. Go to [Supabase](https://supabase.com) and create a new project.
2. Open the **SQL Editor** in Supabase and copy paste the contents of `supabase-schema.sql` (located in the root of this repo) and run it. This creates the required Tables.
3. Go to **Project Settings -> API** and copy:
   - `Project URL`
   - `service_role` secret key
4. Go to **Project Settings -> Database** and copy your `Host` connection string for PostgreSQL.

### Step 3: Deploy on Render
1. Go to [Render](https://render.com) and connect your GitHub repository.
2. Render uses `render.yaml` as Infrastructure as Code (IaC). To deploy the architecture automatically via the Blueprint:
   - Go to the **Blueprints** tab on Render -> Click **New Blueprint Instance**.
   - Select your SecureSOC GitHub repository.
   - Render will read the `render.yaml` file and automatically configure:
     1. A private Redis instance.
     2. The Go Proxy Web Service.
     3. The Python Worker Service.
     4. The PHP Web Service.
3. Render will pause to ask you to fill in the Missing Environment Variables set as `sync: false`. You will need to paste your:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `DB_HOST` (From Supabase PostgreSQL settings)
   - `TARGET_URL` (The address of the website you want the Go agent to protect).
4. Click **Apply**. Render will build and deploy all microservices and link them together perfectly.
