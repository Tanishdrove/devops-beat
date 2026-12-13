import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WorkbenchApp } from "@/components/WorkbenchApp";
import { ToolArticle } from "@/components/seo/ToolSections";
import { TOOL_SEO, TOOL_SEO_BY_SLUG } from "@/lib/seo/tools";
import { SITE_NAME, SITE_URL } from "@/lib/seo/site";

export function generateStaticParams() {
  return TOOL_SEO.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tool = TOOL_SEO_BY_SLUG[slug];
  if (!tool) return {};
  const url = `/tools/${tool.slug}`;
  return {
    title: tool.metaTitle,
    description: tool.description,
    keywords: tool.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: tool.metaTitle,
      description: tool.description,
      url,
      type: "website",
      siteName: SITE_NAME,
    },
    twitter: {
      card: "summary_large_image",
      title: tool.metaTitle,
      description: tool.description,
    },
  };
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = TOOL_SEO_BY_SLUG[slug];
  if (!tool) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: `${tool.name} — ${SITE_NAME}`,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Any (web browser)",
        url: `${SITE_URL}/tools/${tool.slug}`,
        description: tool.description,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      {
        "@type": "FAQPage",
        mainEntity: tool.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: tool.name,
            item: `${SITE_URL}/tools/${tool.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <WorkbenchApp initialTool={tool.id}>
        <ToolArticle tool={tool} />
      </WorkbenchApp>
    </>
  );
}
