import type { Metadata } from "next";
import { WorkbenchApp } from "@/components/WorkbenchApp";
import { ToolDirectory } from "@/components/seo/ToolSections";
import { REPO_URL, SITE_NAME, SITE_URL } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: "DevOps Beat — Free Online DevOps Tools (Privacy-First)",
  description:
    "Free browser-based DevOps tools: secure .env sharing, CI/CD converter, Dockerfile & Kubernetes linters, Terraform plan analyzer, VPC CIDR planner, cron explainer, JWT decoder, SLO calculator and cloud diagram maker. Nothing leaves your browser.",
  alternates: { canonical: "/" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
    },
    {
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any (web browser)",
      url: SITE_URL,
      sameAs: [REPO_URL],
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <WorkbenchApp initialTool="home">
        <ToolDirectory />
      </WorkbenchApp>
    </>
  );
}
