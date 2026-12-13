import React from "react";
import {
  INFRA_PALETTE,
  type CloudVendor,
  type InfraCategory,
} from "@/lib/tools/infraDiagram";

const LEGACY_ICON_IDS = new Set([
  "aws-cloudfront",
  "aws-alb",
  "aws-eks",
  "aws-ec2",
  "aws-lambda",
  "aws-rds",
  "aws-s3",
  "aws-sqs",
  "az-frontdoor",
  "az-appgw",
  "az-aks",
  "az-appservice",
  "az-functions",
  "az-sql",
  "az-blob",
  "az-kv",
]);

const AWS_CATEGORY_COLOR: Partial<Record<InfraCategory, string>> = {
  compute: "#ED7100",
  container: "#ED7100",
  serverless: "#ED7100",
  storage: "#7AA116",
  backup: "#7AA116",
  iot: "#7AA116",
  database: "#3B48CC",
  cache: "#3B48CC",
  devtools: "#3B48CC",
  network: "#8C4FFF",
  lb: "#8C4FFF",
  edge: "#8C4FFF",
  dns: "#8C4FFF",
  vpn: "#8C4FFF",
  firewall: "#DD344C",
  api: "#E7157B",
  security: "#DD344C",
  identity: "#DD344C",
  secret: "#DD344C",
  messaging: "#E7157B",
  queue: "#E7157B",
  mgmt: "#E7157B",
  monitoring: "#E7157B",
  analytics: "#01A88D",
  ai: "#01A88D",
};

const VENDOR_COLOR: Record<CloudVendor, string> = {
  aws: "#ED7100",
  azure: "#0078D4",
  gcp: "#1A73E8",
  common: "#6366F1",
};

const S = { fill: "none", stroke: "#fff", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function Glyph({ category }: { category: InfraCategory }) {
  switch (category) {
    case "container":
      return (
        <>
          <polygon points="16,7 23.5,11.5 23.5,20.5 16,25 8.5,20.5 8.5,11.5" {...S} />
          <circle cx="16" cy="16" r="2.6" fill="#fff" />
        </>
      );
    case "serverless":
      return <path d="M17 7L10 17H15.5L14 25L22 14.5H16.5L17 7Z" fill="#fff" />;
    case "database":
      return (
        <>
          <ellipse cx="16" cy="10" rx="7" ry="2.8" {...S} />
          <path d="M9 10V21C9 22.6 12.1 24 16 24C19.9 24 23 22.6 23 21V10" {...S} />
          <path d="M9 15.5C9 17 12.1 18.3 16 18.3C19.9 18.3 23 17 23 15.5" {...S} />
        </>
      );
    case "storage":
      return (
        <>
          <rect x="8" y="9" width="16" height="4" rx="1" fill="#fff" />
          <rect x="8" y="14.5" width="16" height="4" rx="1" fill="#fff" opacity="0.8" />
          <rect x="8" y="20" width="16" height="4" rx="1" fill="#fff" opacity="0.6" />
        </>
      );
    case "network":
      return (
        <>
          <path d="M16 11L10 21M16 11L22 21M10 21H22" {...S} />
          <circle cx="16" cy="10" r="2.8" fill="#fff" />
          <circle cx="10" cy="21" r="2.8" fill="#fff" />
          <circle cx="22" cy="21" r="2.8" fill="#fff" />
        </>
      );
    case "lb":
      return (
        <>
          <path d="M7 16H14M14 16L24 9M14 16L24 23" {...S} />
          <circle cx="7" cy="16" r="2" fill="#fff" />
          <circle cx="25" cy="9" r="2" fill="#fff" />
          <circle cx="25" cy="23" r="2" fill="#fff" />
        </>
      );
    case "edge":
      return (
        <>
          <circle cx="16" cy="16" r="8" {...S} />
          <ellipse cx="16" cy="16" rx="3.5" ry="8" {...S} />
          <path d="M8 16H24" {...S} />
        </>
      );
    case "dns":
      return (
        <text x="16" y="19" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="bold" fontFamily="monospace">
          DNS
        </text>
      );
    case "api":
      return (
        <text x="16" y="19" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="bold" fontFamily="monospace">
          API
        </text>
      );
    case "security":
      return <path d="M16 7L23 10V16C23 20 20 23 16 25C12 23 9 20 9 16V10Z" {...S} />;
    case "identity":
      return (
        <>
          <circle cx="16" cy="12" r="4" fill="#fff" />
          <path d="M8 25C8 20 11.5 18 16 18C20.5 18 24 20 24 25" {...S} />
        </>
      );
    case "secret":
      return (
        <>
          <circle cx="13" cy="15" r="4" {...S} />
          <path d="M17 15H24M21 15V18.5M23.5 15V18" {...S} />
        </>
      );
    case "messaging":
      return (
        <>
          <rect x="7" y="10" width="18" height="13" rx="2" {...S} />
          <path d="M7 11L16 18L25 11" {...S} />
        </>
      );
    case "queue":
      return (
        <>
          <rect x="8" y="10" width="4" height="12" rx="1" fill="#fff" />
          <rect x="14" y="10" width="4" height="12" rx="1" fill="#fff" />
          <rect x="20" y="10" width="4" height="12" rx="1" fill="#fff" />
        </>
      );
    case "analytics":
      return (
        <>
          <rect x="8" y="16" width="4" height="8" fill="#fff" />
          <rect x="14" y="11" width="4" height="13" fill="#fff" />
          <rect x="20" y="7" width="4" height="17" fill="#fff" />
        </>
      );
    case "ai":
      return (
        <path d="M16 6L18.5 13.5L26 16L18.5 18.5L16 26L13.5 18.5L6 16L13.5 13.5Z" fill="#fff" />
      );
    case "monitoring":
      return <path d="M6 17H11L14 9L18 24L21 15H26" {...S} />;
    case "devtools":
      return <path d="M12 11L7 16L12 21M20 11L25 16L20 21" {...S} />;
    case "cache":
      return (
        <>
          <path d="M16 8L25 13L16 18L7 13Z" {...S} />
          <path d="M7 18L16 23L25 18" {...S} />
        </>
      );
    case "vpn":
      return (
        <>
          <rect x="9" y="15" width="14" height="10" rx="2" fill="#fff" />
          <path d="M12 15V12C12 9.8 13.8 8 16 8C18.2 8 20 9.8 20 12V15" {...S} />
        </>
      );
    case "firewall":
      return (
        <>
          <rect x="7" y="9" width="8" height="4" fill="#fff" />
          <rect x="17" y="9" width="8" height="4" fill="#fff" />
          <rect x="7" y="14" width="4" height="4" fill="#fff" />
          <rect x="13" y="14" width="6" height="4" fill="#fff" />
          <rect x="21" y="14" width="4" height="4" fill="#fff" />
          <rect x="7" y="19" width="8" height="4" fill="#fff" />
          <rect x="17" y="19" width="8" height="4" fill="#fff" />
        </>
      );
    case "iot":
      return (
        <>
          <circle cx="16" cy="16" r="2.5" fill="#fff" />
          <path d="M10 10A8.5 8.5 0 0 0 10 22M22 10A8.5 8.5 0 0 1 22 22" {...S} />
        </>
      );
    case "backup":
      return (
        <>
          <path d="M9 16A7 7 0 1 0 12 10.5" {...S} />
          <path d="M8 7V12H13" {...S} />
        </>
      );
    case "mgmt":
      return (
        <>
          <circle cx="16" cy="16" r="4" {...S} />
          <path d="M16 7V10M16 22V25M7 16H10M22 16H25" {...S} />
        </>
      );
    case "client":
      return (
        <>
          <rect x="7" y="9" width="18" height="12" rx="2" {...S} />
          <path d="M12 25H20M16 21V25" {...S} />
        </>
      );
    default:
      return (
        <>
          <rect x="9" y="9" width="14" height="14" rx="2" {...S} />
          <rect x="13" y="13" width="6" height="6" fill="#fff" />
        </>
      );
  }
}

interface CloudServiceIconProps {
  id?: string;
  label: string;
  vendor: CloudVendor;
  className?: string;
}

export function CloudServiceIcon({
  id,
  label,
  vendor,
  className = "w-6 h-6 shrink-0",
}: CloudServiceIconProps) {
  const key = (id || label).toLowerCase();

  const palItem =
    INFRA_PALETTE.find((p) => p.id === id) ??
    INFRA_PALETTE.find((p) => p.label === label && p.vendor === vendor);
  if (palItem?.category && !LEGACY_ICON_IDS.has(palItem.id)) {
    const bg =
      vendor === "aws"
        ? AWS_CATEGORY_COLOR[palItem.category] ?? VENDOR_COLOR.aws
        : VENDOR_COLOR[vendor];
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <rect x="2" y="2" width="28" height="28" rx="6" fill={bg} />
        <Glyph category={palItem.category} />
      </svg>
    );
  }

  // AWS Architecture Icons (Orange #FF9900 / #ED7100)
  if (vendor === "aws" || key.startsWith("aws-")) {
    if (key.includes("lambda")) {
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="#ED7100" />
          <path
            d="M11 23L15.5 13.5L13 9H16.2L21 23H18.2L16.3 17.3L13.6 23H11Z"
            fill="#fff"
          />
        </svg>
      );
    }
    if (key.includes("s3")) {
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="#3F8624" />
          <path
            d="M9 10L16 7L23 10V21L16 25L9 21V10Z"
            fill="none"
            stroke="#fff"
            strokeWidth="2"
          />
          <path d="M9 11L16 14L23 11" stroke="#fff" strokeWidth="1.8" fill="none" />
        </svg>
      );
    }
    if (key.includes("rds")) {
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="#3B48CC" />
          <ellipse cx="16" cy="10" rx="7" ry="2.8" fill="none" stroke="#fff" strokeWidth="1.8" />
          <path d="M9 10V21C9 22.6 12.1 24 16 24C19.9 24 23 22.6 23 21V10" fill="none" stroke="#fff" strokeWidth="1.8" />
          <path d="M9 15.5C9 17 12.1 18.2 16 18.2C19.9 18.2 23 17 23 15.5" fill="none" stroke="#fff" strokeWidth="1.4" />
        </svg>
      );
    }
    if (key.includes("eks")) {
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="#ED7100" />
          <polygon
            points="16,7 24,11.5 24,20.5 16,25 8,20.5 8,11.5"
            fill="none"
            stroke="#fff"
            strokeWidth="1.8"
          />
          <text x="16" y="18.5" textAnchor="middle" fill="#fff" fontSize="7.5" fontWeight="bold" fontFamily="monospace">
            EKS
          </text>
        </svg>
      );
    }
    if (key.includes("alb") || key.includes("cloudfront")) {
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="#8C4FFF" />
          <circle cx="10" cy="16" r="2.5" fill="#fff" />
          <circle cx="22" cy="10" r="2.5" fill="#fff" />
          <circle cx="22" cy="22" r="2.5" fill="#fff" />
          <path d="M12.5 15L19.5 11M12.5 17L19.5 21" stroke="#fff" strokeWidth="1.8" />
        </svg>
      );
    }
    if (key.includes("sqs")) {
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="#E7157B" />
          <rect x="8" y="10" width="4" height="12" rx="1" fill="#fff" />
          <rect x="14" y="10" width="4" height="12" rx="1" fill="#fff" />
          <rect x="20" y="10" width="4" height="12" rx="1" fill="#fff" />
        </svg>
      );
    }
    // Default AWS Compute (EC2)
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <rect x="2" y="2" width="28" height="28" rx="6" fill="#ED7100" />
        <rect x="9" y="9" width="14" height="14" rx="2" fill="none" stroke="#fff" strokeWidth="2" />
        <rect x="13" y="13" width="6" height="6" fill="#fff" />
      </svg>
    );
  }

  // Azure Architecture Icons (Azure Blue #0078D4)
  if (vendor === "azure" || key.startsWith("az-")) {
    if (key.includes("aks")) {
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="#0078D4" />
          <polygon
            points="16,7 23.5,11.5 23.5,20.5 16,25 8.5,20.5 8.5,11.5"
            fill="none"
            stroke="#fff"
            strokeWidth="1.8"
          />
          <text x="16" y="18.5" textAnchor="middle" fill="#fff" fontSize="7.5" fontWeight="bold" fontFamily="monospace">
            AKS
          </text>
        </svg>
      );
    }
    if (key.includes("sql")) {
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="#0078D4" />
          <ellipse cx="16" cy="10" rx="7" ry="2.8" fill="none" stroke="#fff" strokeWidth="1.8" />
          <path d="M9 10V21C9 22.6 12.1 24 16 24C19.9 24 23 22.6 23 21V10" fill="none" stroke="#fff" strokeWidth="1.8" />
          <text x="16" y="18" textAnchor="middle" fill="#fff" fontSize="6" fontWeight="bold" fontFamily="monospace">
            SQL
          </text>
        </svg>
      );
    }
    if (key.includes("functions")) {
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="#FFB900" />
          <path d="M17 7L10 17H15.5L14 25L22 14.5H16.5L17 7Z" fill="#18181b" />
        </svg>
      );
    }
    if (key.includes("kv") || key.includes("vault")) {
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="#0078D4" />
          <circle cx="13" cy="15" r="4" fill="none" stroke="#fff" strokeWidth="2" />
          <path d="M17 15H24M21 15V18.5M23.5 15V18" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }
    if (key.includes("blob")) {
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="6" fill="#0078D4" />
          <rect x="8" y="9" width="16" height="4" rx="1" fill="#fff" />
          <rect x="8" y="14.5" width="16" height="4" rx="1" fill="#93c5fd" />
          <rect x="8" y="20" width="16" height="4" rx="1" fill="#bfdbfe" />
        </svg>
      );
    }
    // Default Azure Networking / App Service
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <rect x="2" y="2" width="28" height="28" rx="6" fill="#0078D4" />
        <path d="M9 22L15 9L20 19H23L15 22H9Z" fill="#fff" />
      </svg>
    );
  }

  // GCP Architecture Icons (Google Cloud Blue/Green)
  if (vendor === "gcp" || key.startsWith("gcp-")) {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <rect x="2" y="2" width="28" height="28" rx="6" fill="#1A73E8" />
        <polygon
          points="16,7 24,11.5 24,20.5 16,25 8,20.5 8,11.5"
          fill="none"
          stroke="#fff"
          strokeWidth="1.8"
        />
        <circle cx="16" cy="16" r="3.2" fill="#34A853" stroke="#fff" strokeWidth="1.4" />
      </svg>
    );
  }

  // Common / K8s Icons
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="6" fill="#6366F1" />
      <circle cx="16" cy="16" r="6" fill="none" stroke="#fff" strokeWidth="2" />
      <circle cx="16" cy="16" r="2" fill="#fff" />
    </svg>
  );
}
