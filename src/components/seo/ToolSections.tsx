import Link from "next/link";
import { TOOL_SEO, type ToolSeo } from "@/lib/seo/tools";

export function ToolDirectory() {
  return (
    <section
      aria-labelledby="all-tools"
      className="mt-12 border-t border-zinc-800 pt-8"
    >
      <h2 id="all-tools" className="text-lg font-bold text-zinc-100">
        Free online DevOps tools
      </h2>
      <p className="mt-1 text-sm text-zinc-400 max-w-3xl">
        DevOps Beat is a privacy-first workbench for DevOps, SRE and platform
        engineers. Every tool runs in your browser, so your secrets, configs
        and logs never leave your machine.
      </p>
      <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {TOOL_SEO.map((t) => (
          <li key={t.id}>
            <Link
              href={`/tools/${t.slug}`}
              className="block rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 hover:bg-zinc-800/80"
            >
              <span className="block text-sm font-semibold text-zinc-100">
                {t.name}
              </span>
              <span className="block mt-1 text-xs text-zinc-400 line-clamp-2">
                {t.description}
              </span>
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
