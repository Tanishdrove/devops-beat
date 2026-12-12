import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "@xyflow/react/dist/style.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DevOps Beat — Privacy-First DevOps Workbench",
  description:
    "Zero-knowledge .env & secret sharer, 5-platform CI/CD converter & DAG visualizer, Dockerfile analyzer, K8s/Helm linter, Cron debugger, and multi-cloud VPC CIDR planner.",
  openGraph: {
    title: "DevOps Beat — Privacy-First DevOps Workbench",
    description:
      "6-in-1 client-side DevOps toolkit: Zero-knowledge secret sharing, CI/CD DAG studio, Dockerfile & K8s linters, Cron debugger, and VPC CIDR topology planner.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "DevOps Beat — Privacy-First DevOps Workbench",
    description:
      "6-in-1 client-side DevOps toolkit: Zero-knowledge secret sharing, CI/CD DAG studio, Dockerfile & K8s linters, Cron debugger, and VPC CIDR topology planner.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
