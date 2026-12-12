import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DevOps Beat — Privacy-First DevOps Workbench",
    short_name: "DevOps Beat",
    description:
      "Zero-knowledge secret sharer, 5-platform CI/CD DAG studio, Dockerfile & K8s linters, Cron debugger, and multi-cloud VPC CIDR planner.",
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#10b981",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
