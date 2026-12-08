"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Brackets } from "@/components/Brackets";
import { SideRulers } from "./SideRulers";
import registryPkg from "@pphatdev/registry/package.json";

/** Reference block shown under an open entry: shell lines or a key/value spec table. */
type Example =
    | { kind: "cmd"; lines: string[] }
    | { kind: "get"; lines: string[] }
    | { kind: "spec"; head: [string, string, string]; rows: [string, string, string][] };

type Entry = { short: string; tag: string; question: string; answer: string; example: Example };

const ENTRIES: Entry[] = [
    {
        short: "Install",
        tag: "setup",
        question: "How do I install @pphatdev/registry?",
        answer:
            "You don't need to install anything permanently. Run the CLI directly with `npx pphat init` to create a `pphatdev.json` config, then `npx pphat add-icon <name>` to fetch what you need. If you use it often, install it globally.",
        example: { kind: "cmd", lines: ["npx pphat init", "npm install -g @pphatdev/registry"] },
    },
    {
        short: "Frameworks",
        tag: "formats",
        question: "Which frameworks are supported?",
        answer:
            "Three output formats: React / Next.js as `.tsx` files, Vue / Nuxt as `.vue` single-file components, and raw `.svg` for framework-agnostic use.",
        example: {
            kind: "spec",
            head: ["flag", "file", "target"],
            rows: [
                ["-f nextjs", ".tsx", "React · Next.js"],
                ["-f nuxtjs", ".vue", "Vue · Nuxt"],
                ["-f svg", ".svg", "anything"],
            ],
        },
    },
    {
        short: "Add an icon",
        tag: "usage",
        question: "How do I add an icon to my project?",
        answer:
            "Run `npx pphat add-icon <name>` in your project root. Pass several names at once, override the format with `-f nextjs|nuxtjs|svg`, and the destination with `-d <path>`.",
        example: { kind: "cmd", lines: ["npx pphat add-icon react vue github", "npx pphat add-icon react -f nextjs -d src/icons"] },
    },
    {
        short: "Source",
        tag: "source",
        question: "Where do the icons and components come from?",
        answer:
            "They're fetched on demand from the public GitHub repositories `pphatdev/icons` and `pphatdev/components` via `raw.githubusercontent.com`. No proprietary server, no rate-limited API — just a CDN.",
        example: {
            kind: "get",
            lines: ["raw.githubusercontent.com/pphatdev/icons/main/…", "raw.githubusercontent.com/pphatdev/components/main/…"],
        },
    },
    {
        short: "Pricing",
        tag: "license",
        question: "Is @pphatdev/registry free?",
        answer: "Yes. Open source under the MIT license. No account, no API key, no subscription.",
        example: {
            kind: "spec",
            head: ["item", "value", "note"],
            rows: [
                ["license", "MIT", "use it anywhere"],
                ["account", "none", "no sign-up"],
                ["api key", "none", "no limits to manage"],
            ],
        },
    },
];

const num = (i: number) => String(i + 1).padStart(2, "0");

function renderAnswer(text: string) {
    return text.split("`").map((part, i) =>
        i % 2 === 1 ? (
            <code key={i} className="px-1.5 py-0.5 mx-0.5 bg-muted/70 font-mono text-[11.5px] text-foreground border border-border/60 whitespace-nowrap">
                {part}
            </code>
        ) : (
            <React.Fragment key={i}>{part}</React.Fragment>
        )
    );
}

function ExampleBlock({ example }: { example: Example }) {
    if (example.kind === "spec") {
        return (
            <table className="w-full font-mono text-[11px]">
                <thead>
                    <tr className="text-[9px] uppercase tracking-widest text-code-muted">
                        {example.head.map(h => (
                            <th key={h} className="text-left font-normal px-3 py-2 border-b border-code-border">{h}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {example.rows.map(r => (
                        <tr key={r[0]} className="border-b border-code-border/60 last:border-b-0">
                            <td className="px-3 py-1.5 text-code-foreground whitespace-nowrap">{r[0]}</td>
                            <td className="px-3 py-1.5 text-code-foreground whitespace-nowrap">{r[1]}</td>
                            <td className="px-3 py-1.5 text-code-muted">{r[2]}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        );
    }
    return (
        <div className="flex flex-col gap-1 px-3 py-2.5 font-mono text-[11px] overflow-x-auto scrollbar-none">
            {example.lines.map(l => (
                <div key={l} className="flex gap-2.5 whitespace-nowrap">
                    <span className="text-code-muted select-none">{example.kind === "cmd" ? "$" : "GET"}</span>
                    <span className="text-code-foreground select-all">{l}</span>
                </div>
            ))}
        </div>
    );
}

/**
 * Home FAQ as a technical handbook: a sticky table of contents on the left and
 * numbered entries (01…) on the right, each with a reference block when open.
 */
export function FaqSection() {
    const [open, setOpen] = useState<Set<number>>(() => new Set(ENTRIES.map((_, i) => i)));

    const toggle = (i: number) =>
        setOpen(prev => {
            const next = new Set(prev);
            if (next.has(i)) next.delete(i);
            else next.add(i);
            return next;
        });

    const jump = (i: number) => {
        setOpen(prev => new Set(prev).add(i));
        document.getElementById(`faq-entry-${i}`)?.scrollIntoView({ block: "start" });
    };

    return (
        <section id="faq" className="relative py-16 md:py-24 border-b border-border/60">
            <SideRulers />
            <div className="container mx-auto max-w-6xl px-4 sm:px-6">
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] gap-8 lg:gap-10 items-start">
                    {/* ---------- Index ---------- */}
                    <aside className="flex flex-col gap-6 lg:sticky lg:top-24">
                        <div className="flex flex-col gap-3">
                            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                                <span className="text-primary">{"//"}</span> handbook
                            </span>
                            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1] text-foreground">
                                The registry handbook
                            </h2>
                            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                                Short answers to the questions we hear most, with the exact commands to run.
                            </p>
                        </div>

                        <nav aria-label="Handbook contents" className="relative border border-border bg-card/40">
                            <Brackets size={10} inset={-1} />
                            <div className="flex items-center justify-between px-4 h-9 border-b border-dashed border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                                <span>contents</span>
                                <span className="tabular-nums">
                                    {String(open.size).padStart(2, "0")} / {String(ENTRIES.length).padStart(2, "0")} open
                                </span>
                            </div>
                            <ol className="py-1.5">
                                {ENTRIES.map((e, i) => {
                                    const isOpen = open.has(i);
                                    return (
                                        <li key={e.short}>
                                            <button
                                                onClick={() => jump(i)}
                                                className={`group w-full flex items-baseline gap-2.5 px-4 py-1.5 font-mono text-xs text-left cursor-pointer transition-colors ${isOpen ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                                            >
                                                <span className={`tabular-nums text-[10px] ${isOpen ? "text-primary" : "text-muted-foreground/50"}`}>{num(i)}</span>
                                                <span className="shrink-0">{e.short}</span>
                                                <span aria-hidden className="flex-1 border-b border-dotted border-border translate-y-[-3px] group-hover:border-muted-foreground/50 transition-colors" />
                                                <span className="text-[9px] uppercase tracking-widest text-muted-foreground/60">{e.tag}</span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ol>
                            <dl className="grid grid-cols-3 border-t border-border font-mono">
                                {[
                                    ["rev", `v${registryPkg.version}`],
                                    ["license", "MIT"],
                                    ["entries", String(ENTRIES.length).padStart(2, "0")],
                                ].map(([k, v], i) => (
                                    <div key={k} className={`flex flex-col gap-0.5 px-4 py-2.5 ${i > 0 ? "border-l border-border" : ""}`}>
                                        <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">{k}</dt>
                                        <dd className="text-xs font-bold text-foreground tabular-nums">{v}</dd>
                                    </div>
                                ))}
                            </dl>
                        </nav>

                        <Link
                            href="/faq"
                            className="group inline-flex items-center justify-between gap-3 h-11 px-4 border border-border bg-card/40 font-mono text-xs text-foreground hover:bg-muted/50 transition-colors"
                        >
                            <span>
                                <span className="text-muted-foreground">appendix ·</span> full FAQ
                            </span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5">
                                <path d="M5 12h14" />
                                <path d="m12 5 7 7-7 7" />
                            </svg>
                        </Link>
                    </aside>

                    {/* ---------- Entries ---------- */}
                    <ol className="relative border border-border bg-card/40">
                        <Brackets size={12} inset={-1} />
                        {ENTRIES.map((e, i) => {
                            const isOpen = open.has(i);
                            const panelId = `faq-panel-${i}`;
                            const btnId = `faq-btn-${i}`;
                            return (
                                <li key={e.short} id={`faq-entry-${i}`} className={`relative border-b border-border last:border-b-0 transition-colors ${isOpen ? "bg-muted/30" : ""}`}>
                                    <span aria-hidden className={`absolute left-0 inset-y-0 w-0.5 transition-colors ${isOpen ? "bg-foreground/70" : "bg-transparent"}`} />
                                    <button
                                        id={btnId}
                                        onClick={() => toggle(i)}
                                        aria-expanded={isOpen}
                                        aria-controls={panelId}
                                        className="group w-full flex items-start gap-4 px-5 py-4 text-left cursor-pointer"
                                    >
                                        <span className={`mt-0.5 font-mono text-xs tabular-nums ${isOpen ? "text-foreground" : "text-muted-foreground/60"}`}>{num(i)}</span>
                                        <span className="flex-1 flex flex-col gap-1 min-w-0">
                                            <span className={`text-sm sm:text-base font-bold leading-snug transition-colors ${isOpen ? "text-foreground" : "text-foreground/85 group-hover:text-foreground"}`}>
                                                {e.question}
                                            </span>
                                            <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">{e.tag}</span>
                                        </span>
                                        <span
                                            aria-hidden
                                            className={`shrink-0 flex items-center justify-center w-7 h-7 border font-mono text-sm leading-none transition-colors ${isOpen ? "border-foreground/50 text-foreground" : "border-border text-muted-foreground group-hover:text-foreground group-hover:border-muted-foreground/60"}`}
                                        >
                                            {isOpen ? "−" : "+"}
                                        </span>
                                    </button>

                                    <div
                                        id={panelId}
                                        role="region"
                                        aria-labelledby={btnId}
                                        aria-hidden={!isOpen}
                                        className="grid transition-[grid-template-rows] duration-300 ease-out"
                                        style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                                    >
                                        <div className="overflow-hidden">
                                            <div className={`flex flex-col gap-4 pl-14 pr-5 pb-5 transition-opacity duration-300 ${isOpen ? "opacity-100 delay-100" : "opacity-0"}`}>
                                                <p className="text-sm text-muted-foreground leading-relaxed">{renderAnswer(e.answer)}</p>
                                                <div className="dark border border-code-border bg-code text-code-foreground">
                                                    <div className="flex items-center justify-between px-3 h-7 border-b border-code-border bg-code-header font-mono text-[9px] uppercase tracking-widest text-code-muted">
                                                        <span>ref {num(i)}</span>
                                                        <span>{e.example.kind === "spec" ? "table" : e.example.kind === "get" ? "http" : "shell"}</span>
                                                    </div>
                                                    <ExampleBlock example={e.example} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                </div>
            </div>
        </section>
    );
}
