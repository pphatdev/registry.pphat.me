"use client";

import React, { useState } from "react";

export default function CopyCode({ code }: { code: string }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error("Failed to copy", err);
        }
    };

    return (
        <div className="dark group flex items-center gap-3 w-full my-3 h-11 pl-4 pr-1.5 border border-code-border bg-code text-code-foreground font-mono hover:border-code-muted/50 transition-colors">
            <span className="text-code-muted select-none">$</span>
            <code className="flex-1 min-w-0 text-[13px] text-left overflow-x-auto whitespace-nowrap select-all [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {code}
            </code>
            <button
                type="button"
                onClick={handleCopy}
                title="Copy to clipboard"
                aria-label={copied ? "Copied" : `Copy: ${code}`}
                className="flex items-center justify-center w-8 h-8 shrink-0 border border-code-border text-code-muted hover:text-code-foreground hover:bg-code-header transition-colors cursor-pointer"
            >
                {copied ? (
                    <span className="text-[9px] font-bold">OK</span>
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden>
                        <rect width="13" height="13" x="9" y="9" />
                        <path d="M5 15H3V3h12v2" />
                    </svg>
                )}
            </button>
        </div>
    );
}
