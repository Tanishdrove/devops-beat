import React from "react";

/** Renders backticked `code` spans inside finding messages as styled inline badges. */
export function InlineCodeText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) =>
        part.startsWith("`") && part.endsWith("`") && part.length > 2 ? (
          <code
            key={idx}
            className="px-1 py-0.5 rounded bg-zinc-800/90 text-zinc-100 font-mono text-[11px]"
          >
            {part.slice(1, -1)}
          </code>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}
