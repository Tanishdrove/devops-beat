# DevOps Beat

[![CI](https://github.com/Tanishdrove/devops-beat/actions/workflows/ci.yml/badge.svg)](https://github.com/Tanishdrove/devops-beat/actions/workflows/ci.yml)

A unified, privacy-first **6-in-1 DevOps Workbench** built with Next.js, Tailwind CSS, Web Crypto API, and React Flow.

## Tools Included

1. **Zero-Knowledge `.env` & Secret Sharer**
   - Client-side `AES-256-GCM` encryption (plus optional `PBKDF2` passphrase) and QR code sharing.
   - Decryption key lives in the URL `#fragment` and is never sent to the server.
   - Configurable burn-after-views (`1`, `3`, or `5` views) with Upstash Redis (`SET EX` + `GETDEL`) or in-memory TTL fallback locally.
   - Dedicated `.env` masked key-value viewer (`Copy as export`), `kubeconfig`, and `SSH Private Key` modes.

2. **5-Platform CI/CD Pipeline Converter & DAG Visualizer**
   - Convert between **GitHub Actions**, **GitLab CI**, **Bitbucket Pipelines**, **Azure DevOps Pipelines** (including a searchable **29-task Azure Marketplace Library** + custom `Task@Version` builder), and declarative **Jenkinsfile**.
   - Interactive DAG graph powered by `@xyflow/react` + `dagre` with critical-path bottleneck highlighting and clickable node inspection.

3. **Dockerfile Best-Practice Analyzer**
   - 100% client-side checks for layer caching order, multi-stage builds, image bloat (`apt`/`apk`/`pip`), root user, and hardcoded secrets, plus **Auto-Fix** and **`.dockerignore` generator**.

4. **Kubernetes & Helm Manifest Linter**
   - Multi-document YAML & Helm `{{ ... }}` template support with **A–F** grading and **Restricted / Baseline** Pod Security profiles.

5. **Cron & `systemd` Timer Debugger**
   - Validates 5-field cron expressions, previews the next 10 UTC & local runs, and generates `systemd` `.timer` units (`OnCalendar`).

6. **VPC CIDR & Subnet Planner**
   - Carves Public, Private, and Database subnets across 2 or 3 Availability Zones, checks Site-to-Site VPN on-premises CIDR overlaps, and exports Terraform `locals`.

7. **Terraform Plan & Drift Analyzer**
   - Parses `terraform plan` output (with ANSI color stripping) to highlight out-of-band drift, forced replacements, and destructive changes.

## Run Locally

```bash
npm install
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Self-Host with Docker

```bash
docker compose up --build -d
```

## Zero-Cost Production Deployment ($0/month)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FTanishdrove%2Fdevops-beat&env=UPSTASH_REDIS_REST_URL,UPSTASH_REDIS_REST_TOKEN)

1. Click **Deploy with Vercel** above (or import `Tanishdrove/devops-beat` into Vercel Hobby Free Tier).
2. Create a free **Upstash Redis** database and add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to Vercel Environment Variables.
3. Deploy — 5 of the 6 tools run 100% in the user's browser (zero server CPU), and Upstash handles ephemeral secret TTL + burn-on-read.
