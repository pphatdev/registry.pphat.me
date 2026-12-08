"use client";

import React, { useState } from "react";
import Link from "next/link";
import { TerminalShowcase } from "@/components/TerminalShowcase";
import { Brackets } from "@/components/Brackets";

type Pkg = "npm" | "pnpm" | "bun";

const INSTALL: Record<Pkg, string> = {
    npm: "npm install -g @pphatdev/registry",
    pnpm: "pnpm add -g @pphatdev/registry",
    bun: "bun add -g @pphatdev/registry",
};

/** Mirrors the terminal's command sequence, one entry per command. */
const STEPS = (pkg: Pkg) => [
    { title: "Install the CLI", note: "once, globally", cmd: INSTALL[pkg] },
    { title: "Explore commands", note: "help & usage", cmd: "pphat" },
    { title: "Initialize", note: "writes pphatdev.json", cmd: "pphat init" },
    { title: "Browse the registry", note: "icons · components · skills", cmd: "pphat list icons" },
    { title: "Add what you need", note: "framework-ready file", cmd: "pphat add icon react -f nextjs" },
];

const CopyIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
);
const CheckIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 6 9 17l-5-5" />
    </svg>
);

export function QuickstartSection({
    copyToClipboard,
    copiedCommand,
}: {
    copyToClipboard: (text: string, id: string) => void;
    copiedCommand: string | null;
}) {
    const [pkg, setPkg] = useState<Pkg>("npm");
    const [current, setCurrent] = useState(0);
    const [completed, setCompleted] = useState(0);
    const steps = STEPS(pkg);

    return (
        <section className="relative py-16 md:py-24 border-b border-border/60">
            <div className="container mx-auto max-w-6xl px-4 sm:px-6">
                {/* Section header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                    <div className="flex flex-col gap-3 max-w-xl">
                        <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                            <span className="text-primary">{"//"}</span> quickstart
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1] text-foreground">
                            From install to your first icon in five commands
                        </h2>
                        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                            Install once, then pull only what you need. The session on the right is running these exact commands live.
                        </p>
                    </div>

                    {/* Package manager switcher */}
                    <div className="flex flex-col gap-2 md:items-end">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">package manager</span>
                        <div className="flex border border-border bg-muted/40 p-0.5 font-mono text-xs">
                            {(Object.keys(INSTALL) as Pkg[]).map((p) => (
                                <button
                                    key={p}
                                    onClick={() => setPkg(p)}
                                    className={`px-3.5 py-1.5 font-bold transition-colors cursor-pointer ${pkg === p ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
                                    aria-pressed={pkg === p}
                                >
                                    {p}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6 lg:gap-8 items-stretch">
                    {/* Steps */}
                    <ol className="relative flex flex-col border border-border bg-card/40">
                        <Brackets size={12} inset={-1} />
                        <li className="flex items-center gap-2 px-4 h-10 border-b border-dashed border-border text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                            <span>steps</span>
                            <span className="ml-auto tabular-nums">{String(Math.min(completed, steps.length)).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}</span>
                        </li>
                        {steps.map((step, i) => {
                            const done = i < completed;
                            const active = i === current && !done;
                            const id = `quickstart-${i}`;
                            return (
                                <li
                                    key={step.title}
                                    className={`group relative flex gap-3 px-4 py-3 border-b border-border/60 last:border-b-0 transition-colors duration-300 ${active ? "bg-muted/50" : ""}`}
                                >
                                    {/* progress rail */}
                                    <span aria-hidden className={`absolute left-0 inset-y-0 w-0.5 transition-colors duration-300 ${active ? "bg-foreground/70" : done ? "bg-foreground/20" : "bg-transparent"}`} />

                                    <span
                                        className={`mt-0.5 flex items-center justify-center w-6 h-6 shrink-0 border text-[10px] font-mono font-bold tabular-nums transition-colors duration-300 ${done
                                            ? "bg-foreground text-background border-foreground"
                                            : active
                                                ? "border-foreground/60 text-foreground"
                                                : "border-border text-muted-foreground"
                                            }`}
                                    >
                                        {done ? <CheckIcon /> : String(i + 1).padStart(2, "0")}
                                    </span>

                                    <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                                        <div className="flex items-baseline gap-2">
                                            <span className={`text-sm font-bold ${done || active ? "text-foreground" : "text-muted-foreground"}`}>{step.title}</span>
                                            <span className="text-[10px] font-mono text-muted-foreground/80 truncate">{step.note}</span>
                                            {active && (
                                                <span className="ml-auto flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-widest text-muted-foreground shrink-0">
                                                    <span className="w-1.5 h-1.5 bg-primary animate-pulse motion-reduce:animate-none" />
                                                    running
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 border border-border/70 bg-code px-2.5 h-8 font-mono text-[11px] text-code-foreground">
                                            <span className="text-code-muted select-none">$</span>
                                            <code className="flex-1 truncate">{step.cmd}</code>
                                            <button
                                                onClick={() => copyToClipboard(step.cmd, id)}
                                                className="shrink-0 flex items-center justify-center w-6 h-6 text-code-muted hover:text-code-foreground transition-colors cursor-pointer"
                                                title="Copy command"
                                                aria-label={`Copy: ${step.cmd}`}
                                            >
                                                {copiedCommand === id ? <span className="text-[9px] font-bold text-code-foreground">OK</span> : <CopyIcon />}
                                            </button>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                        <li className="flex items-center justify-between gap-2 px-4 h-11 border-t border-dashed border-border text-xs">
                            <span className="text-muted-foreground font-mono text-[10px] uppercase tracking-widest">next</span>
                            <Link href="/docs" className="font-semibold text-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5">
                                Read the docs
                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
                            </Link>
                        </li>
                    </ol>

                    {/* Live terminal (stretches to the steps column's height) */}
                    <div className="relative flex flex-col [&>div]:flex-1 [&>div]:max-w-none">
                        <Brackets size={12} inset={-1} />
                        <TerminalShowcase
                            heroPkgManager={pkg}
                            copyToClipboard={copyToClipboard}
                            copiedCommand={copiedCommand}
                            onStepChange={(idx, done) => {
                                setCurrent(idx);
                                setCompleted(done);
                            }}
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}
