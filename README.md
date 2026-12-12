# DevOps Beat

A unified, privacy-first **4-in-1 DevOps Workbench** built with Next.js, Tailwind CSS, Web Crypto API, and React Flow.

## Tools Included

1. **Zero-Knowledge `.env` & Secret Sharer**
   - Client-side `AES-256-GCM` encryption (plus optional `PBKDF2` passphrase).
   - Decryption key lives in the URL `#fragment` and is never sent to the server.
   - Atomic burn-after-reading (`GETDEL` on Upstash Redis, or in-memory TTL fallback locally).
   - Dedicated `.env` masked key-value viewer (`Copy as export`), `kubeconfig`, and `SSH Private Key` modes.

2. **CI/CD Pipeline Converter & DAG Visualizer**
   - Convert between **GitHub Actions**, **GitLab CI**, and declarative **Jenkinsfile**.
   - Interactive DAG graph powered by `@xyflow/react` + `dagre` with critical-path bottleneck highlighting.

3. **Dockerfile Best-Practice Analyzer**
   - 100% client-side checks for layer caching order, multi-stage builds, image bloat (`apt`/`apk`/`pip`), root user, and hardcoded secrets.

4. **Kubernetes & Helm Manifest Linter**
   - Multi-document YAML & Helm `{{ ... }}` template support.
   - Flags deprecated APIs, missing `resources.requests`/`limits`, `runAsNonRoot`, `:latest` tags, and missing probes.

## Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Zero-Cost Production Deployment ($0/month)

1. Push to GitHub and import into **Vercel** (Hobby Free Tier).
2. Create a free **Upstash Redis** database and add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to Vercel Environment Variables.
3. Deploy — the 3 analyzers run 100% in the user's browser (zero server CPU), and Upstash handles ephemeral secret TTL + atomic burn-on-read.
