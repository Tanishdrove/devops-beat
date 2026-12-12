# DevOps Beat

[![CI](https://github.com/Tanishdrove/devops-beat/actions/workflows/ci.yml/badge.svg)](https://github.com/Tanishdrove/devops-beat/actions/workflows/ci.yml)

**Live Website:** [https://devops-beat.vercel.app](https://devops-beat.vercel.app)

A unified, privacy-first **14-in-1 DevOps Workbench** built with Next.js, Tailwind CSS, Web Crypto API, and React Flow.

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

8. **X.509 SSL Cert & JWT Decoder**
   - Decodes JWT headers/claims with expiry & `alg: none` checks, and parses X.509 PEM certificates (Subject, Issuer, validity dates, SANs) 100% locally.

9. **SRE Incident Postmortem Builder**
   - Guided blameless postmortem generator (severity, impact, root cause, 5 Whys, UTC timeline, action items) with live Preview & Markdown export.

10. **AWS IAM & K8s RBAC Least-Privilege Analyzer**
    - Flags wildcard `Action:*` / `Resource:*`, `PassRole`, `pods/exec`, and `secrets` read access in IAM JSON and K8s Role/ClusterRole YAML.

11. **SLO & Error Budget Calculator**
    - Computes daily, weekly, monthly, and annual downtime budgets and generates Prometheus multi-window burn-rate alert YAML.

12. **Nginx & `systemd` Unit Generator**
    - Generates production Nginx reverse-proxy configs (TLS, rate limiting, WebSockets, security headers) and hardened `systemd` `.service` units.

13. **DevOps Log & Regex Tester**
    - Tests regexes & named capture groups against Nginx, Kubernetes, IPv4, and SemVer logs 100% locally.

14. **Cloud Infra Diagram Builder**
    - Interactive architecture canvas with AWS, Azure, GCP, and K8s service icons, starter templates, PNG export, and Mermaid (`flowchart LR`) export.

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
