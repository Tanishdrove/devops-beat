import React from "react";
import type { CloudVendor } from "@/lib/tools/infraDiagram";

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
