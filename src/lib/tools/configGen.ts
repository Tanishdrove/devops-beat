export interface NginxOptions {
  domain: string;
  upstreamPort: number;
  enableTls: boolean;
  enableWebSockets: boolean;
  enableSecurityHeaders: boolean;
  enableGzip?: boolean;
  maxBodyMb?: number;
  rateLimitRps: number;
}

export interface SystemdOptions {
  serviceName: string;
  description: string;
  user: string;
  workingDir: string;
  execStart: string;
  envFile?: string;
  hardened: boolean;
}

export function generateNginxConfig(opts: NginxOptions): string {
  const domain = opts.domain.trim() || "app.example.com";
  const port = opts.upstreamPort || 3000;

  const rateZone =
    opts.rateLimitRps > 0
      ? `limit_req_zone $binary_remote_addr zone=${domain.replace(/[^a-z0-9]/gi, "_")}:10m rate=${opts.rateLimitRps}r/s;\n\n`
      : "";

  const headersBlock = opts.enableSecurityHeaders
    ? `    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;\n`
    : "";

  const wsBlock = opts.enableWebSockets
    ? `        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";\n`
    : "";

  const rateDirective =
    opts.rateLimitRps > 0
      ? `        limit_req zone=${domain.replace(/[^a-z0-9]/gi, "_")} burst=${opts.rateLimitRps * 2} nodelay;\n`
      : "";

  const tlsRedirect = opts.enableTls
    ? `server {
    listen 80;
    server_name ${domain};
    return 301 https://$host$request_uri;
}

`
    : "";

  const listenBlock = opts.enableTls
    ? `    listen 443 ssl http2;
    ssl_certificate     /etc/letsencrypt/live/${domain}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${domain}/privkey.pem;`
    : `    listen 80;`;

  const gzipBlock = opts.enableGzip
    ? `    gzip on;\n    gzip_types text/plain text/css application/json application/javascript;\n`
    : "";
  const bodySizeLine =
    opts.maxBodyMb && opts.maxBodyMb > 0
      ? `    client_max_body_size ${opts.maxBodyMb}M;\n`
      : "";

  return `${rateZone}${tlsRedirect}server {
${listenBlock}
    server_name ${domain};

${bodySizeLine}${gzipBlock}${headersBlock}    location / {
${rateDirective}        proxy_pass http://127.0.0.1:${port};
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
${wsBlock}    }
}`;
}

export function generateSystemdUnit(opts: SystemdOptions): string {
  const hardenedBlock = opts.hardened
    ? `
# Security hardening
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=${opts.workingDir || "/opt/app"}`
    : "";

  const envFileLine = opts.envFile?.trim()
    ? `\nEnvironmentFile=${opts.envFile.trim()}`
    : "";

  return `[Unit]
Description=${opts.description || "Production Service"}
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=${opts.user || "app"}
WorkingDirectory=${opts.workingDir || "/opt/app"}${envFileLine}
ExecStart=${opts.execStart || "/usr/bin/node server.js"}
Restart=on-failure
RestartSec=5
LimitNOFILE=65536${hardenedBlock}

[Install]
WantedBy=multi-user.target`;
}
