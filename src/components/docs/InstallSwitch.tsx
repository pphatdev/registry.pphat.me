"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyCommand";

type Pkg = "npm" | "pnpm" | "bun";
const RUNNER: Record<Pkg, string> = { npm: "npx", pnpm: "pnpm dlx", bun: "bunx" };

/** Dark quickstart box: package-manager switch over a copyable `pphat init`. */
export default function InstallSwitch({ args = "pphat init" }: { args?: string }) {
    const [pkg, setPkg] = useState<Pkg>("npm");
    const cmd = `${RUNNER[pkg]} ${args}`;
    return (
        <div className="dark border border-code-border bg-code text-code-foreground font-mono">
            <div className="flex items-stretch h-8 border-b border-code-border text-[10px] uppercase tracking-widest text-code-muted">
                <span className="flex items-center px-3">quickstart</span>
                <div className="ml-auto flex">
                    {(Object.keys(RUNNER) as Pkg[]).map(p => (
                        <button
                            key={p}
                            onClick={() => setPkg(p)}
                            aria-pressed={pkg === p}
                            className={`px-3 border-l border-code-border normal-case tracking-normal text-[11px] cursor-pointer transition-colors ${pkg === p ? "bg-code-foreground text-code font-bold" : "hover:text-code-foreground"}`}
                        >
                            {p}
                        </button>
                    ))}
                </div>
            </div>
            <div className="flex items-center gap-3 h-12 pl-4 pr-1.5 text-xs sm:text-sm">
                <span className="text-code-muted select-none">$</span>
                <code className="flex-1 truncate select-all">{cmd}</code>
                <CopyButton text={cmd} label={`Copy: ${cmd}`} className="w-9! h-9!" />
            </div>
        </div>
    );
}
