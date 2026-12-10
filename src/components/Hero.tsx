"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Brackets } from "./Brackets";
import { SideRulers } from "./home/SideRulers";
import { ChipBackdrop } from "./ChipBackdrop";
import { FloatingGlyphs } from "./home/FloatingGlyphs";
import { sanitizeSvg } from "@/lib/sanitize-svg";
import registryPkg from "@pphatdev/registry/package.json";

type Pkg = "npm" | "pnpm" | "bun";
type IndexIcon = { name: string; target?: string };
type Specimen = { name: string; svg: string };

const ICONS_BASE = "https://raw.githubusercontent.com/pphatdev/icons/main";
const RUNNER: Record<Pkg, string> = { npm: "npx", pnpm: "pnpm dlx", bun: "bunx" };
const SPECIMEN_COUNT = 16;
const FOCUS_MS = 1600;
/** Pinned to the first specimen cell. */
const LEAD_ICON = "kfemeetup";

const addCmd = (pkg: Pkg, name: string) => `${RUNNER[pkg]} pphat add icon ${name}`;

/** Spread picks across the list so the specimen isn't just the A's. */
function pickSpread<T>(list: T[], n: number): T[] {
    if (list.length <= n) return list;
    const step = list.length / n;
    return Array.from({ length: n }, (_, i) => list[Math.floor(i * step)]);
}

async function loadSvg(target: string, signal: AbortSignal): Promise<string> {
    try {
        const res = await fetch(`${ICONS_BASE}/${target}`, { signal, cache: "force-cache" });
        if (!res.ok) return "";
        const data = await res.json();
        return data?.files?.[0]?.content || "";
    } catch {
        return "";
    }
}

const CopyIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
);

/**
 * Icons page hero in the home page's tech style: a spec-sheet column (label, title,
 * live readouts, CLI command with package-manager switch) beside a specimen panel of
 * real registry icons with a cycling inspector focus.
 */
export default function Hero() {
    const [pkg, setPkg] = useState<Pkg>("npm");
    const [copied, setCopied] = useState<string | null>(null);
    const [total, setTotal] = useState<number | null>(null);
    const [specimens, setSpecimens] = useState<Specimen[]>([]);
    const [focus, setFocus] = useState(0);
    const [paused, setPaused] = useState(false);

    // Registry index → total count, then a spread-out sample of real SVGs for the specimen.
    useEffect(() => {
        const ctrl = new AbortController();
        (async () => {
            try {
                const res = await fetch(`${ICONS_BASE}/brands.json`, { signal: ctrl.signal, cache: "force-cache" });
                if (!res.ok) return;
                const list: IndexIcon[] = await res.json();
                if (ctrl.signal.aborted || !Array.isArray(list)) return;
                setTotal(list.length);
                const usable = list.filter(i => i.target);
                const lead = usable.find(i => i.name === LEAD_ICON);
                const rest = usable.filter(i => i !== lead);
                const picks = lead ? [lead, ...pickSpread(rest, SPECIMEN_COUNT - 1)] : pickSpread(rest, SPECIMEN_COUNT);
                const loaded = await Promise.all(picks.map(async i => ({ name: i.name, svg: await loadSvg(i.target!, ctrl.signal) })));
                if (!ctrl.signal.aborted) setSpecimens(loaded.filter(s => s.svg));
            } catch {
                /* offline: keep placeholders */
            }
        })();
        return () => ctrl.abort();
    }, []);

    // Inspector focus walks the specimen grid (paused on hover).
    useEffect(() => {
        if (paused || specimens.length === 0) return;
        const t = setInterval(() => setFocus(f => (f + 1) % specimens.length), FOCUS_MS);
        return () => clearInterval(t);
    }, [paused, specimens.length]);

    const copy = async (text: string, id: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(id);
            setTimeout(() => setCopied(null), 2000);
        } catch {
            /* clipboard unavailable */
        }
    };

    const installCmd = addCmd(pkg, "<name>");
    const focused = specimens[focus];
    const focusedCmd = focused ? addCmd(pkg, focused.name) : "";

    return (
        <section id="hero" className="isolate relative pt-12 sm:pt-16 pb-14 sm:pb-20 md:min-h-[calc(100svh-6rem)] md:flex md:flex-col md:justify-center dock:-mt-24 dock:min-h-svh dock:pt-20 dock:pb-16 border-b border-border/60 overflow-hidden">
            <SideRulers />
            <SideRulers edges="bottom" />
            {/* same floating tech glyphs as the home hero; the two on the right-middle would sit on the chip */}
            <div aria-hidden className="absolute inset-0 -z-10 pointer-events-none">
                <FloatingGlyphs skip={["srv", "stack"]} />
            </div>
            {/* registry chip from the home hero, parked in the right gutter on very wide screens */}
            <div aria-hidden className="absolute top-1/2 right-[calc((100%-72rem)/4)] translate-x-1/2 -translate-y-1/2 hidden min-[100rem]:block -z-10">
                <ChipBackdrop className="relative" />
            </div>

            <div className="container mx-auto max-w-6xl px-4 sm:px-6">
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] gap-10 lg:gap-14 items-center">
                    {/* ---------- spec sheet ---------- */}
                    <div className="flex flex-col gap-6">
                        <div className="flex flex-col gap-3">
                            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                                <span className="text-primary">{"//"}</span> icon studio <span className="text-muted-foreground/50">· v{registryPkg.version}</span>
                            </span>
                            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.08] text-foreground">
                                Customizable icons library
                            </h1>
                            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl">
                                Search, tune and pull icons straight into your codebase with one command, as Next.js TSX, Nuxt Vue or raw SVG.
                            </p>
                        </div>

                        <dl className="relative grid grid-cols-2 sm:grid-cols-4 border border-border bg-card/40 font-mono">
                            <Brackets size={8} inset={-1} />
                            {[
                                ["icons", total === null ? null : String(total)],
                                ["formats", "3"],
                                ["sizes", "any"],
                                ["license", "MIT"],
                            ].map(([k, v], i) => (
                                <div key={k} className={`flex flex-col gap-1 px-4 py-3 ${i % 2 ? "border-l border-border" : ""} ${i >= 2 ? "border-t sm:border-t-0 border-border" : ""} ${i === 2 ? "sm:border-l" : ""}`}>
                                    <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">{k}</dt>
                                    <dd className="text-lg font-bold tabular-nums text-foreground">
                                        {v ?? <span className="inline-block w-8 h-4 bg-muted animate-pulse align-middle" aria-label="loading" />}
                                    </dd>
                                </div>
                            ))}
                        </dl>

                        {/* command */}
                        <div className="dark border border-code-border bg-code text-code-foreground font-mono">
                            <div className="flex items-stretch h-8 border-b border-code-border text-[10px] uppercase tracking-widest text-code-muted">
                                <span className="flex items-center px-3">install</span>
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
                                <code className="flex-1 truncate select-all">{installCmd}</code>
                                <button
                                    onClick={() => copy(installCmd, "hero-cli")}
                                    title="Copy command"
                                    aria-label={`Copy: ${installCmd}`}
                                    className="flex items-center justify-center w-9 h-9 border border-code-border text-code-muted hover:text-code-foreground hover:bg-code-header transition-colors cursor-pointer"
                                >
                                    {copied === "hero-cli" ? <span className="text-[9px] font-bold">OK</span> : <CopyIcon />}
                                </button>
                            </div>
                        </div>

                        <Link href="#explore" className="group inline-flex items-center gap-2 w-fit font-mono text-xs text-muted-foreground hover:text-foreground transition-colors">
                            <span className="w-6 h-px bg-current" />
                            browse the library
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-y-0.5">
                                <path d="M12 5v14" />
                                <path d="m19 12-7 7-7-7" />
                            </svg>
                        </Link>
                        <Link href="#contribute" className="inline-flex items-center gap-2 w-fit font-mono text-xs text-muted-foreground hover:text-foreground transition-colors">
                            <span className="w-6 h-px bg-current" />
                            missing one? add an icon +
                        </Link>
                    </div>

                    {/* ---------- specimen ---------- */}
                    <div className="relative border border-border bg-card/40" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
                        <Brackets size={12} inset={-1} />
                        <div className="flex items-center gap-2 px-4 h-10 border-b border-dashed border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                            <span className="text-foreground font-bold">specimen</span>
                            <span className="text-muted-foreground/50">/</span>
                            <span>brands</span>
                            <span className="ml-auto tabular-nums">
                                {specimens.length ? `${String(focus + 1).padStart(2, "0")} / ${String(specimens.length).padStart(2, "0")}` : "-- / --"}
                            </span>
                        </div>

                        <div className="grid grid-cols-4 gap-px bg-border">
                            {Array.from({ length: SPECIMEN_COUNT }, (_, i) => {
                                const s = specimens[i];
                                const on = !!s && i === focus;
                                return (
                                    <button
                                        key={i}
                                        disabled={!s}
                                        onClick={() => s && setFocus(i)}
                                        title={s?.name}
                                        aria-label={s ? `Inspect ${s.name}` : "Loading icon"}
                                        className={`relative aspect-square flex items-center justify-center bg-background transition-colors duration-300 ${s ? "cursor-pointer hover:bg-muted/50" : ""} ${on ? "bg-muted/60 text-foreground" : "text-muted-foreground/70"}`}
                                    >
                                        {on && <Brackets size={7} inset={4} color="hsl(var(--foreground) / 0.6)" />}
                                        {s ? (
                                            <span
                                                aria-hidden
                                                className={`block w-7 h-7 sm:w-8 sm:h-8 [&_svg]:w-full [&_svg]:h-full transition-transform duration-300 ${on ? "scale-110" : ""}`}
                                                dangerouslySetInnerHTML={{ __html: sanitizeSvg(s.svg) }}
                                            />
                                        ) : (
                                            <span aria-hidden className="w-7 h-7 bg-muted animate-pulse" />
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {/* inspector */}
                        <div className="dark flex items-center gap-3 px-4 h-12 border-t border-border bg-code text-code-foreground font-mono text-xs">
                            <span className="text-[9px] uppercase tracking-widest text-code-muted">inspect</span>
                            <span className="font-bold truncate">{focused?.name ?? "…"}</span>
                            <code className="hidden sm:block flex-1 min-w-0 truncate text-code-muted text-[11px]">{focusedCmd}</code>
                            <button
                                onClick={() => focusedCmd && copy(focusedCmd, "hero-specimen")}
                                disabled={!focused}
                                title="Copy add command"
                                aria-label={focused ? `Copy: ${focusedCmd}` : "Copy add command"}
                                className="ml-auto flex items-center justify-center w-8 h-8 border border-code-border text-code-muted hover:text-code-foreground hover:bg-code-header transition-colors cursor-pointer disabled:opacity-40"
                            >
                                {copied === "hero-specimen" ? <span className="text-[9px] font-bold">OK</span> : <CopyIcon />}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
