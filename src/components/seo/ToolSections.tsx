import Link from "next/link";
import { TOOL_SEO, type ToolSeo } from "@/lib/seo/tools";

export function ToolDirectory() {
  return (
    <section
      aria-labelledby="all-tools"
      className="mt-10 border-t border-zinc-800 pt-6"
    >
      <h2 id="all-tools" className="text-sm font-bold text-zinc-200">
        Direct tool pages
      </h2>
      <p className="mt-1 text-xs text-zinc-400 max-w-3xl">
        Bookmark or share direct links to any browser-only tool:
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {TOOL_SEO.map((t) => (
          <li key={t.id}>
            <Link
              href={`/tools/${t.slug}`}
              title={t.description}
              className="inline-block rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800"
            >
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ToolArticle({ tool }: { tool: ToolSeo }) {
  const others = TOOL_SEO.filter((t) => t.id !== tool.id).slice(0, 6);
  return (
    <article className="mt-10 border-t border-zinc-800 pt-8 max-w-3xl">
      <h2 className="text-lg font-bold text-zinc-100">About this tool</h2>
      <p className="mt-2 text-sm leading-relaxed text-zinc-300">{tool.intro}</p>

      <h2 className="mt-6 text-lg font-bold text-zinc-100">Features</h2>
      <ul className="mt-2 list-disc pl-5 space-y-1 text-sm text-zinc-300">
        {tool.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>

      <h2 className="mt-6 text-lg font-bold text-zinc-100">
        Frequently asked questions
      </h2>
      <dl className="mt-2 space-y-4">
        {tool.faqs.map((f) => (
          <div key={f.q}>
            <dt className="text-sm font-semibold text-zinc-100">{f.q}</dt>
            <dd className="mt-1 text-sm text-zinc-300 leading-relaxed">
              {f.a}
            </dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-6 text-lg font-bold text-zinc-100">More DevOps tools</h2>
      <ul className="mt-2 flex flex-wrap gap-2">
        <li>
          <Link
            href="/"
            className="inline-block rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 hover:bg-zinc-800"
          >
            All tools
          </Link>
        </li>
        {others.map((t) => (
          <li key={t.id}>
            <Link
              href={`/tools/${t.slug}`}
              className="inline-block rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-200 hover:bg-zinc-800"
            >
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
}
