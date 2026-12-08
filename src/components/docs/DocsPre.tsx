"use client";

import React, { useRef, useState } from "react";

const LANG_LABEL: Record<string, string> = { bash: "shell", sh: "shell", shell: "shell", zsh: "shell", ts: "ts", tsx: "tsx", js: "js", jsx: "jsx", json: "json", vue: "vue", html: "html", css: "css", yaml: "yaml", yml: "yaml", md: "md", mdx: "mdx", diff: "diff" };

/** Docs code block: hairline header with the language and a copy button, dark body. */
export default function DocsPre(props: React.HTMLAttributes<HTMLPreElement>) {
    const ref = useRef<HTMLPreElement>(null);
    const [copied, setCopied] = useState(false);
    const child = React.Children.only(props.children) as React.ReactElement<{ className?: string }> | undefined;
    const lang = child?.props?.className?.match(/language-([\w-]+)/)?.[1] ?? "";
    const label = LANG_LABEL[lang] ?? (lang || "text");

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(ref.current?.innerText.trimEnd() ?? "");
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            /* clipboard unavailable */
        }
    };

    return (
        <div className="dark relative my-6 border border-code-border bg-code text-code-foreground font-mono">
            <div className="flex items-stretch h-8 border-b border-code-border bg-code-header text-[10px] uppercase tracking-widest text-code-muted">
                <span className="flex items-center px-3">{label}</span>
                <button
                    type="button"
                    onClick={copy}
                    aria-label={copied ? "Copied" : "Copy code"}
                    className="ml-auto flex items-center gap-1.5 px-3 border-l border-code-border hover:text-code-foreground transition-colors cursor-pointer"
                >
                    {copied ? "copied" : "copy"}
                </button>
            </div>
            <pre ref={ref} {...props} className="p-4 overflow-x-auto text-[13px] leading-relaxed select-text" />
        </div>
    );
}
