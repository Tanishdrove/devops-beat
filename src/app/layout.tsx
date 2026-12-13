import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "@xyflow/react/dist/style.css";
import { SITE_NAME, SITE_URL } from "@/lib/seo/site";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const DEFAULT_TITLE = "DevOps Beat — Free Online DevOps Tools (Privacy-First)";
const DEFAULT_DESCRIPTION =
  "Free browser-based DevOps tools: secure .env sharing, CI/CD converter, Dockerfile & Kubernetes linters, Terraform plan analyzer, VPC CIDR planner, cron explainer, JWT decoder, SLO calculator and cloud diagram maker. Nothing leaves your browser.";

export const metadata: Metadata = {
  verification: {
    google: "IOe6Lixwu_-YJR2c1anWetzsHjVfA9sf3QPDpKBmkqQ",
  },
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | DevOps Beat",
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "devops tools",
    "online dockerfile linter",
    "kubernetes yaml validator",
    "terraform plan analyzer",
    "ci cd pipeline converter",
    "secure secret sharing",
    "vpc cidr planner",
    "cloud architecture diagram",
  ],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    type: "website",
    siteName: SITE_NAME,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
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
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
