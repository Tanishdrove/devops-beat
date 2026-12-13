"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Copy,
  Check,
  Trash2,
  Download,
  Upload,
  WrapText,
  Link2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MAX_SHARE_URL_LENGTH, encodeShared } from "@/lib/share";
import {
  detectLanguage,
  highlightLine,
  type CodeLanguage,
} from "@/lib/highlight";

interface CodeEditorProps {
  value: string;
  onChange?: (val: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  label?: string;
  className?: string;
  minHeight?: string;
  downloadFilename?: string;
  /** When set, shows a "Share" button that copies a link containing the content. */
  shareKey?: string;
  /** Scroll to and select a line; pass a new object to re-trigger. */
  focusLine?: { line: number; tick: number } | null;
  language?: CodeLanguage;
}

export function CodeEditor({
  value,
  onChange,
  readOnly = false,
  placeholder,
  label,
  className,
  minHeight = "h-[420px]",
  downloadFilename,
  shareKey,
  focusLine,
  language,
}: CodeEditorProps) {
  const [shared, setShared] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [wrap, setWrap] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const lang = useMemo(
    () => language ?? detectLanguage(downloadFilename || label),
    [language, downloadFilename, label]
  );

  const lines = value.split("\n");
  const lineCount = Math.max(lines.length, 1);

  const highlightedLines = useMemo(
    () => lines.map((l) => highlightLine(l, lang)),
    [lines, lang]
  );

  const handleScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = ta.scrollTop;
    }
    if (highlightRef.current) {
      highlightRef.current.scrollTop = ta.scrollTop;
      highlightRef.current.scrollLeft = ta.scrollLeft;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (readOnly || !onChange) return;
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const nextValue = value.substring(0, start) + "  " + value.substring(end);
      onChange(nextValue);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const handleFile = async (file: File) => {
    if (!onChange || file.size > 512_000) return;
    const text = await file.text();
    onChange(text);
  };

  const handleDrop = async (e: React.DragEvent) => {
    if (readOnly || !onChange) return;
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await handleFile(file);
  };

  useEffect(() => {
    const ta = textareaRef.current;
    if (!focusLine || !ta) return;
    const ls = ta.value.split("\n");
    const idx = Math.min(Math.max(focusLine.line, 1), ls.length) - 1;
    let start = 0;
    for (let i = 0; i < idx; i++) start += ls[i].length + 1;
    ta.focus();
    ta.setSelectionRange(start, start + ls[idx].length);
    ta.scrollTop = Math.max(0, idx * 24 - ta.clientHeight / 2);
    if (lineNumbersRef.current) lineNumbersRef.current.scrollTop = ta.scrollTop;
  }, [focusLine]);

  const handleShare = async () => {
    if (!shareKey) return;
    const url = `${window.location.origin}${window.location.pathname}${encodeShared(
      shareKey,
      value
    )}`;
    if (url.length > MAX_SHARE_URL_LENGTH) {
      window.alert(
        "This content is too large for a share link. Use Save to download it instead."
      );
      return;
    }
    await navigator.clipboard.writeText(url);
    setShared(true);
    setTimeout(() => setShared(false), 1800);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!value) return;
    const blob = new Blob([value], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = downloadFilename || "devops-beat.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      onDragOver={(e) => {
        if (!readOnly && onChange) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "flex flex-col rounded-xl border bg-zinc-900/70 overflow-hidden transition-colors",
        dragging ? "border-emerald-500/70 bg-emerald-500/5" : "border-zinc-800",
        className
      )}
    >
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-zinc-800 bg-zinc-900/90">
        <span className="text-xs font-medium text-zinc-400 font-mono truncate">
          {label || "Editor"}
        </span>
        <div className="flex items-center gap-1.5">
          {!readOnly && onChange && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) await handleFile(file);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-md transition-colors cursor-pointer"
                title="Upload file (or drag & drop)"
              >
                <Upload className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Upload</span>
              </button>
            </>
          )}
          {!readOnly && onChange && value.length > 0 && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-md transition-colors cursor-pointer"
              title="Clear editor"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
          {downloadFilename && (
            <button
              type="button"
              onClick={handleDownload}
              disabled={!value}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-40 rounded-md transition-colors cursor-pointer"
              title={`Download ${downloadFilename}`}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Save</span>
            </button>
          )}
          {shareKey && (
            <button
              type="button"
              onClick={handleShare}
              disabled={!value}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-40 rounded-md transition-colors cursor-pointer"
              title="Copy a link that contains this content (stays in the link, never uploaded)"
            >
              {shared ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Link copied</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Share</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => setWrap((w) => !w)}
            className={cn(
              "inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md transition-colors cursor-pointer",
              wrap
                ? "bg-zinc-800 text-emerald-300"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
            )}
            title="Toggle line wrapping"
          >
            <WrapText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Wrap</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!value}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-40 rounded-md transition-colors cursor-pointer"
            title="Copy to clipboard"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className={cn("relative flex flex-1 overflow-hidden", minHeight)}>
        <div
          ref={lineNumbersRef}
          aria-hidden="true"
          className="select-none py-3 px-2.5 text-right font-mono text-[13px] leading-6 text-zinc-600 bg-zinc-950/40 border-r border-zinc-800/80 overflow-hidden min-w-[2.75rem]"
        >
          {Array.from({ length: lineCount }, (_, i) => (
            <div
              key={i + 1}
              className={cn(
                focusLine?.line === i + 1 &&
                  "text-emerald-400 bg-emerald-500/10 font-semibold"
              )}
            >
              {i + 1}
            </div>
          ))}
        </div>

        <div className="relative flex-1 h-full overflow-hidden">
          <pre
            ref={highlightRef}
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 m-0 py-3 px-3.5 font-mono text-[13px] leading-6 text-zinc-100 overflow-hidden",
              wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre"
            )}
          >
            {highlightedLines.map((spans, idx) => (
              <div key={idx}>
                {spans.map((s, si) =>
                  s.cls ? (
                    <span key={si} className={s.cls}>
                      {s.text}
                    </span>
                  ) : (
                    <React.Fragment key={si}>{s.text}</React.Fragment>
                  )
                )}
              </div>
            ))}
          </pre>

          {!value && !readOnly && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6 text-zinc-500">
              <Upload className="w-5 h-5 mb-1.5 opacity-60" />
              <p className="text-xs font-medium text-zinc-400">
                Paste code, drop a file here, or pick a sample above
              </p>
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            readOnly={readOnly}
            spellCheck={false}
            placeholder={value ? placeholder : ""}
            aria-label={label || "Code editor"}
            className={cn(
              "relative z-10 w-full h-full resize-none bg-transparent py-3 px-3.5 font-mono text-[13px] leading-6 text-transparent caret-zinc-100 selection:bg-emerald-500/30 placeholder:text-zinc-600 focus:outline-none overflow-auto",
              wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre"
            )}
          />
        </div>
      </div>
    </div>
  );
}
