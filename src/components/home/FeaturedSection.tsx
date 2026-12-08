"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Brackets } from "@/components/Brackets";
import { renderMiniIcon } from "./VectorIcons";
import { SideRulers } from "./SideRulers";

interface FeaturedSectionProps {
    copyToClipboard: (text: string, id: string) => void;
    copiedCommand: string | null;
}

const ICONS_REGISTRY = "https://raw.githubusercontent.com/pphatdev/icons/main";
const COMPONENTS_REGISTRY = "https://raw.githubusercontent.com/pphatdev/components/main";

type IndexEntry = { target?: string };

async function fetchRegistryTotal(baseUrl: string, signal: AbortSignal): Promise<number> {
    const idxRes = await fetch(`${baseUrl}/index.json`, { signal, cache: "force-cache" });
    if (!idxRes.ok) throw new Error(`index ${idxRes.status}`);
    const index: IndexEntry[] = await idxRes.json();

    const categoryFiles = index.filter((e) => e.target?.endsWith(".json") && !e.target.includes("/"));
    const directItems = index.filter((e) => e.target?.includes("/"));

    const catCounts = await Promise.all(
        categoryFiles.map(async (cat) => {
            const res = await fetch(`${baseUrl}/${cat.target}`, { signal, cache: "force-cache" });
            if (!res.ok) return 0;
            const list: unknown = await res.json();
            return Array.isArray(list) ? list.length : 0;
        })
    );

    return catCounts.reduce((a, b) => a + b, 0) + directItems.length;
}

/* ------------------------------------------------------------------ */
/* Module micro-visuals                                                */
/* ------------------------------------------------------------------ */

const GLYPHS = ["sparkles", "code", "command", "zap", "shield", "globe", "search", "arrow-right"];

/** Icon matrix: one cell lights up at a time, like a registry lookup. */
function IconMatrix({ color }: { color: string }) {
    const [lit, setLit] = useState(5);
    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const t = setInterval(() => setLit((n) => (n * 7 + 3) % 16), 1100);
        return () => clearInterval(t);
    }, []);
    return (
        <div className="grid grid-cols-8 gap-px bg-border border border-border">
            {Array.from({ length: 16 }, (_, i) => {
                const on = i === lit;
                return (
                    <span
                        key={i}
                        className={`aspect-square flex items-center justify-center bg-background transition-colors duration-300 ${on ? "" : "text-muted-foreground/60"}`}
                        style={on ? { color, backgroundColor: `color-mix(in srgb, ${color} 12%, hsl(var(--background)))` } : undefined}
                    >
                        {renderMiniIcon(GLYPHS[i % GLYPHS.length])}
                    </span>
                );
            })}
        </div>
    );
}

function BuildingVisual({ color }: { color: string }) {
    return (
        <div className="flex flex-col gap-2 font-mono text-[10px]">
            {["button", "card", "dialog", "input"].map((name, i) => (
                <div key={name} className="flex items-center gap-2">
                    <span className="w-12 text-muted-foreground">{name}</span>
                    <span className="flex-1 h-1.5 bg-border overflow-hidden">
                        <span className="block h-full" style={{ width: `${[72, 55, 34, 18][i]}%`, backgroundColor: color, opacity: 0.7 }} />
                    </span>
                </div>
            ))}
            <span className="pt-1 text-[9px] uppercase tracking-widest text-muted-foreground/80">status · in progress</span>
        </div>
    );
}

function SpeedVisual({ color }: { color: string }) {
    return (
        <div className="border border-border bg-code px-3 py-2.5 font-mono text-[10px] leading-relaxed text-code-foreground">
            <div className="truncate"><span className="text-code-muted">$</span> pphat add icon react</div>
            <div className="truncate"><span style={{ color }}>✓</span> react.tsx written</div>
            <div className="mt-1.5 flex items-center gap-2">
                <span className="flex-1 h-1 bg-code-border"><span className="block h-full w-full" style={{ backgroundColor: color, opacity: 0.8 }} /></span>
                <span className="text-code-muted">&lt;1s</span>
            </div>
        </div>
    );
}

function FormatsVisual({ color }: { color: string }) {
    return (
        <div className="flex flex-col gap-1.5 font-mono text-[10px]">
            {[["svg", "react.svg"], ["nextjs", "react.tsx"], ["nuxtjs", "react.vue"]].map(([flag, file]) => (
                <div key={flag} className="flex items-center gap-2 border border-border px-2 h-7">
                    <span className="text-muted-foreground">-f</span>
                    <span className="w-12 text-foreground">{flag}</span>
                    <span className="text-muted-foreground/60">→</span>
                    <span className="ml-auto" style={{ color }}>{file}</span>
                </div>
            ))}
        </div>
    );
}

function BundleVisual({ color }: { color: string }) {
    return (
        <div className="flex flex-col gap-2 font-mono text-[10px]">
            <div className="flex items-center justify-between text-muted-foreground uppercase tracking-widest text-[9px]">
                <span>runtime cost</span>
                <span className="text-foreground">0 kb</span>
            </div>
            <span className="h-1.5 border border-border bg-[repeating-linear-gradient(90deg,hsl(var(--border))_0_2px,transparent_2px_6px)]" />
            <div className="flex flex-wrap gap-1 pt-1">
                {["react.tsx", "github.tsx", "nuxt.vue"].map((f) => (
                    <span key={f} className="border border-border px-1.5 py-0.5 text-muted-foreground">
                        <span style={{ color }}>●</span> {f}
                    </span>
                ))}
            </div>
            <span className="text-[9px] uppercase tracking-widest text-muted-foreground/80">plain files · only imports ship</span>
        </div>
    );
}

function ConfigVisual() {
    const k = "text-[#9cdcfe]";
    const v = "text-[#ce9178]";
    const p = "text-code-muted";
    return (
        <div className="border border-border bg-code px-3 py-2.5 font-mono text-[10px] leading-relaxed text-code-foreground overflow-hidden">
            <div className="text-code-muted pb-1">pphatdev.json</div>
            <div><span className={p}>{"{"}</span></div>
            <div className="pl-3"><span className={k}>&quot;icons&quot;</span><span className={p}>: {"{"}</span></div>
            <div className="pl-6"><span className={k}>&quot;nextjs&quot;</span><span className={p}>: {"{ "}</span><span className={k}>&quot;dir&quot;</span><span className={p}>: </span><span className={v}>&quot;src/components/icons&quot;</span><span className={p}>{" }"}</span></div>
            <div className="pl-3"><span className={p}>{"}"}</span></div>
            <div><span className={p}>{"}"}</span></div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* Modules                                                             */
/* ------------------------------------------------------------------ */

type Module = {
    id: string;
    label: string;
    status: string;
    title: string;
    description: React.ReactNode;
    color: string;
    span?: string;
    href?: string;
    linkLabel?: string;
    visual: React.ReactNode;
};

const Code = ({ children }: { children: React.ReactNode }) => (
    <code className="font-mono text-[0.85em] text-foreground border border-border bg-muted/50 px-1">{children}</code>
);

const MODULES: Module[] = [
    {
        id: "icons",
        label: "icons",
        status: "live",
        title: "Brand & tech icons, ready to ship",
        description: <>A growing registry of brand and technology SVG icons — React, Vue, GitHub, Ansible and more — fetched on demand. No icon font, no sprite, no bloat.</>,
        color: "#a78bfa",
        span: "lg:col-span-2",
        href: "/icons",
        linkLabel: "Browse icons",
        visual: null, // filled in render (needs color)
    },
    {
        id: "components",
        label: "components",
        status: "soon",
        title: "Drop-in components",
        description: <>Buttons, cards, dialogs and inputs — copy-paste TSX primitives that inherit your theme tokens. Being crafted with care.</>,
        color: "#38bdf8",
        visual: null,
    },
    {
        id: "speed",
        label: "speed",
        status: "<1s",
        title: "One command, instant asset",
        description: <>Run <Code>pphat add icon &lt;name&gt;</Code> and the file lands in your project. No download page, no copy-paste.</>,
        color: "#fbbf24",
        visual: null,
    },
    {
        id: "formats",
        label: "formats",
        status: "3×",
        title: "Three output formats",
        description: <>Pass <Code>-f svg</Code>, <Code>-f nextjs</Code> or <Code>-f nuxtjs</Code> to get exactly what your stack needs.</>,
        color: "#2dd4bf",
        visual: null,
    },
    {
        id: "bundle",
        label: "bundle",
        status: "0 kb",
        title: "Zero runtime overhead",
        description: <>Assets are plain files in your repo. Only what you import reaches your bundle — no registry loaded at runtime.</>,
        color: "#94a3b8",
        visual: null,
    },
    {
        id: "config",
        label: "config",
        status: "once",
        title: "Configure once, reuse everywhere",
        description: <>Run <Code>pphat init</Code> once to create <Code>pphatdev.json</Code>. Format and output paths are saved — no flags on later runs.</>,
        color: "#f472b6",
        span: "lg:col-span-2",
        visual: null,
    },
];

function visualFor(m: Module) {
    switch (m.id) {
        case "icons": return <IconMatrix color={m.color} />;
        case "components": return <BuildingVisual color={m.color} />;
        case "speed": return <SpeedVisual color={m.color} />;
        case "formats": return <FormatsVisual color={m.color} />;
        case "bundle": return <BundleVisual color={m.color} />;
        case "config": return <ConfigVisual />;
        default: return null;
    }
}

function ModuleCell({ m, n }: { m: Module; n: number }) {
    const wide = m.span === "lg:col-span-2";
    const body = (
        <>
            {/* accent line on hover */}
            <span aria-hidden className="absolute top-0 inset-x-0 h-px origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500" style={{ backgroundColor: m.color }} />

            {/* header */}
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest">
                <span className="tabular-nums" style={{ color: m.color }}>[{String(n).padStart(2, "0")}]</span>
                <span className="text-muted-foreground">{m.label}</span>
                <span className="ml-auto border border-border px-1.5 py-px text-[9px] text-foreground">{m.status}</span>
            </div>

            <div className={`mt-5 flex-1 grid gap-6 ${wide ? "sm:grid-cols-2 sm:items-end" : ""}`}>
                <div className="flex flex-col gap-2">
                    <h3 className="text-lg font-bold text-foreground leading-snug">{m.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{m.description}</p>
                    {m.href && (
                        <span className="mt-2 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-foreground group-hover:gap-2.5 transition-all">
                            {m.linkLabel}
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
                        </span>
                    )}
                </div>
                <div className={wide ? "" : "mt-auto"}>{visualFor(m)}</div>
            </div>
        </>
    );

    const cls = `group relative flex flex-col p-6 bg-background hover:bg-muted/30 transition-colors duration-300 ${m.span ?? ""}`;
    return m.href ? <Link href={m.href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

export function FeaturedSection({ copyToClipboard, copiedCommand }: FeaturedSectionProps) {
    const cliCmd = "pphat add icon <name>";
    const [counts, setCounts] = useState<{ icons?: number; components?: number; done: boolean }>({ done: false });

    useEffect(() => {
        const ctrl = new AbortController();
        Promise.allSettled([
            fetchRegistryTotal(ICONS_REGISTRY, ctrl.signal),
            fetchRegistryTotal(COMPONENTS_REGISTRY, ctrl.signal),
        ]).then(([iconsRes, componentsRes]) => {
            if (ctrl.signal.aborted) return;
            setCounts({
                icons: iconsRes.status === "fulfilled" ? iconsRes.value : undefined,
                components: componentsRes.status === "fulfilled" ? componentsRes.value : undefined,
                done: true,
            });
        });
        return () => ctrl.abort();
    }, []);

    const readouts: { label: string; value: React.ReactNode }[] = [
        { label: "icons", value: counts.done ? (counts.icons ?? "—") : null },
        { label: "components", value: counts.done ? (counts.components ? counts.components : "soon") : null },
        { label: "formats", value: "3" },
        { label: "runtime", value: <>0<span className="ml-1 text-[11px] font-medium text-muted-foreground">kb</span></> },
    ];

    return (
        <section id="capabilities" className="relative py-16 md:py-24 border-b border-border/60">
            <SideRulers edges="ends" />
            <div className="container mx-auto max-w-6xl px-4 sm:px-6">
                {/* Header */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-10">
                    <div className="flex flex-col gap-3 max-w-xl">
                        <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                            <span className="text-primary">{"//"}</span> capabilities
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1] text-foreground">
                            Everything you need to ship faster
                        </h2>
                        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                            A focused toolkit for teams who want a design system without the overhead — icons, components, and a CLI that gets out of your way.
                        </p>
                    </div>

                    {/* Live registry readouts */}
                    <dl className="relative grid grid-cols-4 border border-border bg-card/40 font-mono shrink-0">
                        <Brackets size={8} inset={-1} />
                        {readouts.map((r, i) => (
                            <div key={r.label} className={`flex flex-col gap-1 px-4 py-3 ${i > 0 ? "border-l border-border" : ""}`}>
                                <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">{r.label}</dt>
                                <dd className="text-lg font-bold tabular-nums text-foreground min-w-10">
                                    {r.value ?? <span className="inline-block w-8 h-4 bg-muted animate-pulse align-middle" aria-label="loading" />}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>

                {/* Module grid: cells share hairline borders */}
                <div className="relative">
                    <Brackets size={12} inset={-1} />
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-border border border-border">
                        {MODULES.map((m, i) => (
                            <ModuleCell key={m.id} m={m} n={i + 1} />
                        ))}

                        {/* Try-it cell completes the last row */}
                        <div className="relative flex flex-col justify-between gap-5 p-6 bg-code text-code-foreground">
                            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest">
                                <span className="text-code-muted">[{String(MODULES.length + 1).padStart(2, "0")}]</span>
                                <span className="text-code-muted">try it</span>
                                <span className="ml-auto w-1.5 h-1.5 bg-primary animate-pulse motion-reduce:animate-none" />
                            </div>
                            <div className="flex flex-col gap-3">
                                <p className="text-lg font-bold leading-snug">Add your first icon in one command.</p>
                                <div className="flex items-center gap-2 border border-code-border bg-code-header pl-3 pr-1 h-10 font-mono text-xs">
                                    <span className="text-code-muted select-none">$</span>
                                    <code className="flex-1 truncate select-all">{cliCmd}</code>
                                    <button
                                        onClick={() => copyToClipboard(cliCmd, "featured-cta")}
                                        title="Copy command"
                                        aria-label="Copy command"
                                        className="flex items-center justify-center w-8 h-8 text-code-muted hover:text-code-foreground transition-colors cursor-pointer"
                                    >
                                        {copiedCommand === "featured-cta" ? (
                                            <span className="text-[9px] font-bold">OK</span>
                                        ) : (
                                            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></svg>
                                        )}
                                    </button>
                                </div>
                                <Link
                                    href="/docs"
                                    className="inline-flex items-center justify-center gap-2 h-10 bg-code-foreground text-code font-mono text-[11px] font-bold uppercase tracking-widest hover:opacity-90 transition-opacity"
                                >
                                    Read the docs
                                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
