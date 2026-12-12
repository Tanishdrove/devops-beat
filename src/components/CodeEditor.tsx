"use client";

import React, { useRef, useState } from "react";
import { Copy, Check, Trash2, Download, Upload, WrapText } from "lucide-react";
import { cn } from "@/lib/utils";

interface CodeEditorProps {
  value: string;
  onChange?: (val: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  label?: string;
  className?: string;
  minHeight?: string;
  downloadFilename?: string;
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
}: CodeEditorProps) {
  const [copied, setCopied] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [wrap, setWrap] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const lines = value.split("\n");
  const lineCount = Math.max(lines.length, 1);

  const handleScroll = () => {
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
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
            <div key={i + 1}>{i + 1}</div>
          ))}
        </div>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          readOnly={readOnly}
          spellCheck={false}
          placeholder={placeholder}
          aria-label={label || "Code editor"}
          className={cn(
            "flex-1 w-full h-full resize-none bg-transparent py-3 px-3.5 font-mono text-[13px] leading-6 text-zinc-100 placeholder:text-zinc-600 focus:outline-none overflow-auto",
            wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre"
          )}
        />
      </div>
    </div>
  );
}
