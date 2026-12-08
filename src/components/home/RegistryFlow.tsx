"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Brackets } from "@/components/Brackets";

/**
 * Hero visual — "the registry as a hub".
 *
 *   Cloud (3 GitHub repos) ══fan-in══▶ ( registry hub ) ══stream══▶ Your machine
 *
 * Desktop: a fixed-aspect stage. An SVG layer draws curved data paths with
 * ambient particles; HTML layers (cloud panel, hub, machine window) sit on top
 * at matching coordinates. Mobile: the same pieces stacked vertically.
 *
 * Each payload (icon / component / skill) runs through five phases; during
 * the two "travel" phases a colour-coded packet with a light trail rides the
 * active path, and the file finally lands in its folder on "your machine".
 */

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

type Phase = "fetch" | "toRegistry" | "transform" | "toMachine" | "write";
const PHASES: Phase[] = ["fetch", "toRegistry", "transform", "toMachine", "write"];
/** Per-character typing speed for the command line (ms). */
const TYPE_MS = 26;
/** Per-character backspace speed (ms). */
const ERASE_MS = 14;
const PHASE_MS: Record<Phase, number> = {
    // long enough to type the command (~30 chars) before the packet leaves
    fetch: 1400,
    toRegistry: 1200,
    transform: 1400,
    toMachine: 1200,
    write: 2000,
};
const TRAVEL_S = 1.15;

type Kind = "icon" | "component" | "skill";

/** Code token tones (VS Code Dark+, matching the playground). */
type Tone = "k" | "f" | "t" | "a" | "s" | "p" | "c";
type Line = [string, Tone][];

type Payload = {
    kind: Kind;
    source: string;
    cmd: string;
    transform: string;
    output: string;
    preview: Line[];
};

/** Batch 1: one payload per repo, in row order (01 → 02 → 03). */
const PAYLOADS: Payload[] = [
    {
        kind: "icon",
        source: "react.svg",
        cmd: "pphat add icon react -f nextjs",
        transform: "svg → tsx",
        output: "src/components/icons/react.tsx",
        preview: [
            [["export function ", "k"], ["ReactIcon", "f"], ["(props) {", "p"]],
            [["  return ", "k"], ["<svg ", "t"], ["viewBox", "a"], ["=", "p"], ['"0 0 24 24"', "s"], [" …/>", "t"]],
            [["}", "p"]],
        ],
    },
    {
        kind: "component",
        source: "button.tsx",
        cmd: "pphat add component button",
        transform: "theme tokens",
        output: "components/ui/button.tsx",
        preview: [
            [["export function ", "k"], ["Button", "f"], ["({ variant }) {", "p"]],
            [["  return ", "k"], ["<button ", "t"], ["className", "a"], ["={", "p"], ["cn", "f"], ["(…)} ", "p"], ["/>", "t"]],
            [["}", "p"]],
        ],
    },
    {
        kind: "skill",
        source: "SKILL.md",
        cmd: "pphat add skill pphatdev/skills",
        transform: "sha-256 → lock",
        output: ".agent/skills/security-audit/SKILL.md",
        preview: [
            [["---", "c"]],
            [["name", "a"], [": ", "p"], ["defensive-security-audit", "s"]],
            [["---", "c"]],
        ],
    },
];

const TONE: Record<Tone, string> = {
    k: "text-[#c586c0]",
    f: "text-[#dcdcaa]",
    t: "text-[#569cd6]",
    a: "text-[#9cdcfe]",
    s: "text-[#ce9178]",
    p: "text-code-foreground",
    c: "text-code-muted",
};

/** Batch 2: new items from the same three rows, fetched after batch 1 scrolls away. */
const PAYLOADS_2: Payload[] = [
    {
        kind: "icon",
        source: "github.svg",
        cmd: "pphat add icon github -f nuxtjs",
        transform: "svg → vue",
        output: "components/icons/github.vue",
        preview: [
            [["<template>", "t"]],
            [["  <svg ", "t"], ["viewBox", "a"], ["=", "p"], ['"0 0 24 24"', "s"], [" …/>", "t"]],
            [["</template>", "t"]],
        ],
    },
    {
        kind: "component",
        source: "card.tsx",
        cmd: "pphat add component card",
        transform: "theme tokens",
        output: "components/ui/card.tsx",
        preview: [
            [["export function ", "k"], ["Card", "f"], ["({ children }) {", "p"]],
            [["  return ", "k"], ["<div ", "t"], ["className", "a"], ["={", "p"], ["cn", "f"], ["(…)}", "p"], [">…</div>", "t"]],
            [["}", "p"]],
        ],
    },
    {
        kind: "skill",
        source: "SKILL.md",
        cmd: "pphat add skill your-org/skills",
        transform: "sha-256 → lock",
        output: ".agent/skills/release-notes/SKILL.md",
        preview: [
            [["---", "c"]],
            [["name", "a"], [": ", "p"], ["release-notes", "s"]],
            [["---", "c"]],
        ],
    },
];

type Repo = {
    kind: Kind;
    name: string;
    meta: string;
    /** Community sources: owners to cycle through while idle (first = the one the demo fetches). */
    owners?: string[];
};

/**
 * The demo runs in batches: three rows (one per repo), each fetched in turn. When the
 * third finishes, the rows slide up and out and the next batch's items slide in.
 * Each row's second line names the item, so a new batch reads as new items.
 */
const BATCHES: { repos: Repo[]; payloads: Payload[] }[] = [
    {
        payloads: PAYLOADS,
        repos: [
            { kind: "icon", name: "pphatdev/icons", meta: "react.svg · svg" },
            { kind: "component", name: "pphatdev/components", meta: "button · tsx · vue" },
            { kind: "skill", name: "skills", meta: "security-audit · SKILL.md", owners: ["pphatdev", "vercel-labs", "your-org"] },
        ],
    },
    {
        payloads: PAYLOADS_2,
        repos: [
            { kind: "icon", name: "pphatdev/icons", meta: "github.svg · svg" },
            { kind: "component", name: "pphatdev/components", meta: "card · tsx · vue" },
            { kind: "skill", name: "skills", meta: "release-notes · SKILL.md", owners: ["your-org", "pphatdev", "vercel-labs"] },
        ],
    },
];
/** Rows are the same three kinds in every batch (used for the fan-in path colours). */
const REPOS = BATCHES[0].repos;
/** Time for the finished rows to slide up and out before the next batch slides in. */
const SHIFT_MS = 650;

/** Cycles through `owners` every ~2s while idle; pinned to the first while active. */
function RepoName({ repo, active }: { repo: Repo; active: boolean }) {
    const owners = repo.owners;
    const [i, setI] = useState(0);

    useEffect(() => {
        if (!owners || active) return;
        const t = setInterval(() => setI((n) => (n + 1) % owners.length), 2200);
        return () => clearInterval(t);
    }, [owners, active]);

    if (!owners) return <>{repo.name}</>;
    const owner = active ? owners[0] : owners[i];
    return (
        <>
            <span key={owner} className="inline-block animate-fade-up motion-reduce:animate-none" style={{ animationDuration: "0.35s" }}>
                {owner}
            </span>
            /{repo.name}
        </>
    );
}

/** Per-kind colour classes (written out in full so Tailwind can see them). */
/** One accent for every payload: the active repo, path, packet and file all use sky. */
const ACCENT = {
    text: "text-sky-600 dark:text-sky-400",
    soft: "bg-sky-400/10 border-sky-400/40",
    chip: "bg-sky-400/15",
    badge: "bg-sky-500 text-white dark:bg-sky-400 dark:text-slate-950",
    hex: "#38bdf8",
};
const KIND = {
    icon: ACCENT,
    component: ACCENT,
    skill: ACCENT,
} satisfies Record<Kind, { text: string; soft: string; chip: string; badge: string; hex: string }>;

/** Simulated fetch latency per payload (ms), for the request log. */
const FETCH_MS = [38, 52, 41, 64];
const REPO_DIR: Record<Kind, string> = { icon: "icons", component: "components", skill: "skills" };
const fetchPath = (p: Payload) => `${REPO_DIR[p.kind]}/${p.source}`;

const dirOf = (path: string) => path.slice(0, path.lastIndexOf("/"));
const fileOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/* ------------------------------------------------------------------ */
/* Stage geometry (SVG viewBox units; HTML uses the same as %)         */
/* ------------------------------------------------------------------ */

const W = 1000;
const H = 470;
const HUB = { x: 500, y: 195 };
const CLOUD = { x: 0, y: 28, w: 262, h: 414 };
const MACHINE = { x: 738, y: 28, w: 262, h: 414 };
const ROW_Y = [143, 195, 247];

const inPath = (y: number) =>
    `M ${CLOUD.x + CLOUD.w} ${y} C ${CLOUD.w + 110} ${y}, ${HUB.x - 130} ${HUB.y}, ${HUB.x} ${HUB.y}`;
const OUT_PATH = `M ${HUB.x} ${HUB.y} C ${HUB.x + 90} ${HUB.y}, ${MACHINE.x - 90} ${HUB.y}, ${MACHINE.x} ${HUB.y}`;

const px = (v: number) => `${(v / W) * 100}%`;
const py = (v: number) => `${(v / H) * 100}%`;

/** Staggered entrance for the stage pieces. */
const enter = (delay: number): React.CSSProperties => ({ animationDelay: `${delay}ms`, animationFillMode: "both" });

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

const sv = {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
};

const CloudIcon = () => (
    <svg {...sv} width="18" height="18"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" /></svg>
);
const KindIcon = ({ kind, size = 14 }: { kind: Kind; size?: number }) =>
    kind === "icon" ? (
        <svg {...sv} width={size} height={size}><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3z" /></svg>
    ) : kind === "component" ? (
        <svg {...sv} width={size} height={size}><rect width="7" height="7" x="3" y="3" rx="1.5" /><rect width="7" height="7" x="14" y="3" rx="1.5" /><rect width="7" height="7" x="14" y="14" rx="1.5" /><rect width="7" height="7" x="3" y="14" rx="1.5" /></svg>
    ) : (
        <svg {...sv} width={size} height={size}><path d="M12 8V4H8" /><rect width="16" height="12" x="4" y="8" rx="2" /><path d="M2 14h2" /><path d="M20 14h2" /><path d="M15 13v2" /><path d="M9 13v2" /></svg>
    );
const CheckIcon = () => (
    <svg {...sv} width="10" height="10" strokeWidth={3.5}><path d="M20 6 9 17l-5-5" /></svg>
);

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

/**
 * pending: not reached · running: working now · active / done: finished (both keep the highlight).
 * Steps light up in order 1 → 2 → 3 and stay lit until the next round starts.
 */
type StepState = "pending" | "running" | "active" | "done";

function stepStates(phase: Phase): [StepState, StepState, StepState] {
    switch (phase) {
        case "fetch": return ["running", "pending", "pending"];
        case "toRegistry": return ["active", "pending", "pending"];
        case "transform": return ["done", "running", "pending"];
        case "toMachine": return ["done", "done", "running"];
        case "write": return ["done", "done", "active"];
    }
}

/** Faint blueprint grid behind panel content. */
function TechGrid() {
    return (
        <span
            aria-hidden
            className="absolute inset-0 pointer-events-none opacity-60 bg-[linear-gradient(hsl(var(--border)/0.45)_1px,transparent_1px),linear-gradient(90deg,hsl(var(--border)/0.45)_1px,transparent_1px)] bg-size-[14px_14px] mask-[linear-gradient(to_bottom,black,transparent_85%)]"
        />
    );
}

function SignalBars() {
    return (
        <span aria-hidden className="flex items-end gap-0.5 h-2.5">
            {[4, 6, 8, 10].map((h) => <span key={h} className="w-0.5 bg-muted-foreground/60" style={{ height: h }} />)}
        </span>
    );
}

/**
 * One repo in the cloud card. `active`: being fetched now (brackets + GET/200 badge).
 * `done`: already fetched this round, so it keeps the highlight until the round resets.
 */
function RepoRow({ repo, index, active, done = false, phase }: { repo: Repo; index: number; active: boolean; done?: boolean; phase: Phase }) {
    const k = KIND[repo.kind];
    const lit = active || done;
    return (
        <div
            className={`relative flex items-center gap-2 h-11 pl-2 pr-2.5 border transition-colors duration-300 ${lit ? k.soft : "border-zinc-600/50 bg-zinc-700/40"}`}
        >
            {active && <Brackets color={k.hex} size={7} inset={-3} />}
            {/* scan line while fetching */}
            {active && phase === "fetch" && (
                <span aria-hidden className="absolute inset-0 overflow-hidden">
                    <span className="absolute inset-y-0 -left-1/2 w-1/2 bg-linear-to-r from-transparent via-white/10 to-transparent animate-[shimmer_0.9s_ease-in-out] motion-reduce:hidden" />
                </span>
            )}
            <span className={`w-4 shrink-0 text-[9px] font-mono tabular-nums ${lit ? k.text : "text-muted-foreground/60"}`}>
                {String(index + 1).padStart(2, "0")}
            </span>
            <span
                className={`flex items-center justify-center w-6 h-6 shrink-0 border transition-colors duration-300 ${lit ? `${k.chip} ${k.text} border-current/30` : "bg-muted/60 text-muted-foreground border-border/50"}`}
            >
                <KindIcon kind={repo.kind} size={12} />
            </span>
            <div className="flex flex-col min-w-0 leading-tight">
                <span className={`text-[11px] font-mono font-semibold truncate ${lit ? "text-foreground" : "text-muted-foreground"}`}>
                    <RepoName repo={repo} active={active} />
                </span>
                <span className="text-[9px] font-mono uppercase tracking-wider text-muted-foreground/70 truncate">{repo.meta}</span>
            </div>
            {repo.owners && !lit && (
                <span className="ml-auto shrink-0 text-[9px] font-mono text-muted-foreground/80">[community]</span>
            )}
            {active && (
                <span className={`ml-auto shrink-0 px-1.5 py-px text-[9px] font-mono font-bold tracking-wider ${k.badge}`}>
                    {phase === "fetch" ? "GET" : "200"}
                </span>
            )}
            {done && (
                <span className={`ml-auto shrink-0 px-1.5 py-px text-[9px] font-mono font-bold tracking-wider border border-current/40 ${k.text}`}>200</span>
            )}
        </div>
    );
}

/** Title bar: node id, signal and a spec line. */
function CloudBar() {
    return (
        <div className="shrink-0 px-3 pt-2.5 pb-2 border-b border-dashed border-border/70 font-mono">
            <div className="flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 border border-sky-400/40 bg-sky-400/10 text-sky-600 dark:text-sky-300">
                    <CloudIcon />
                </span>
                <span className="text-[11px] font-bold text-foreground tracking-wide">
                    CLOUD<span className="text-muted-foreground">://</span>github
                </span>
                <span className="ml-auto flex items-center gap-1.5">
                    <SignalBars />
                    <span className="text-[9px] font-bold tracking-widest text-muted-foreground">ONLINE</span>
                </span>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-[9px] uppercase tracking-widest text-muted-foreground/70">
                <span>node-01</span><span>·</span><span>3 src</span><span>·</span><span>tls 1.3</span><span className="ml-auto">edge</span>
            </div>
        </div>
    );
}

/** Decorative latency histogram; the newest bar is the current fetch. */
const LATENCY_HISTORY = [44, 31, 58, 40, 36, 62, 47, 33, 51, 39, 45, 57, 35, 49, 42, 60];
function LatencyStrip({ payloads, payloadIndex, phase }: { payloads: Payload[]; payloadIndex: number; phase: Phase }) {
    const kind = payloads[payloadIndex].kind;
    const ms = FETCH_MS[payloadIndex % FETCH_MS.length];
    const shift = payloadIndex * 3;
    const bars = Array.from({ length: 15 }, (_, i) => LATENCY_HISTORY[(i + shift) % LATENCY_HISTORY.length]);
    const pending = phase === "fetch";
    return (
        <div className="px-3 font-mono">
            <div className="flex items-center text-[9px] uppercase tracking-widest text-muted-foreground/70 pb-1">
                <span>latency</span>
                <span className={`ml-auto tabular-nums ${pending ? "animate-pulse" : KIND[kind].text}`}>{pending ? "— ms" : `${ms} ms`}</span>
            </div>
            <div className="flex items-end gap-0.75 h-4">
                {bars.map((v, i) => (
                    <span key={i} className="flex-1 bg-border transition-[height] duration-500" style={{ height: `${(v / 64) * 100}%` }} />
                ))}
                <span
                    className={`flex-1 transition-[height] duration-500 ${pending ? "animate-pulse" : ""}`}
                    style={{ height: pending ? "30%" : `${(ms / 64) * 100}%`, backgroundColor: KIND[kind].hex }}
                />
            </div>
        </div>
    );
}

/** Live request log: one line per fetch this loop, newest last. */
function RequestLog({ payloads, payloadIndex, phase }: { payloads: Payload[]; payloadIndex: number; phase: Phase }) {
    const lines = payloads.slice(0, payloadIndex + 1).map((p, i) => ({
        p,
        ms: FETCH_MS[i % FETCH_MS.length],
        pending: i === payloadIndex && phase === "fetch",
    })).slice(-3);

    return (
        <div className="relative bg-code border border-code-border px-3 py-2.5 font-mono text-[10px] leading-relaxed">
            <div className="flex items-center gap-1.5 pb-1 text-code-muted">
                <span className="text-code-muted">$</span>
                <span className="truncate">tail -f access.log</span>
                <span className="ml-auto shrink-0 w-1.5 h-1.5 rounded-full bg-[#28c840]" />
            </div>
            <div className="flex flex-col min-h-12.5">
                {lines.map(({ p, ms, pending }) => (
                    <div
                        key={p.output}
                        className="flex items-center gap-1.5 animate-fade-up motion-reduce:animate-none"
                        style={{ animationDuration: "0.35s" }}
                    >
                        <span className={`w-6 shrink-0 font-bold ${pending ? "text-code-muted animate-pulse" : "text-code-foreground"}`}>
                            {pending ? "···" : "200"}
                        </span>
                        <span className="text-[#569cd6] shrink-0">GET</span>
                        <span className={`truncate ${KIND[p.kind].text}`}>/{fetchPath(p)}</span>
                        <span className="ml-auto shrink-0 text-code-muted tabular-nums">{pending ? "" : `${ms}ms`}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

const HUB_STATUS: Record<Phase, (p: Payload) => string> = {
    fetch: () => "resolving",
    toRegistry: () => "receiving",
    transform: (p) => p.transform,
    toMachine: () => "sending",
    write: () => "done",
};

/** The registry mark: the logo's shape filled with the brand gradient. */
function LogoMark({ className = "" }: { className?: string }) {
    const mask: React.CSSProperties = {
        WebkitMaskImage: "url(/logo-dark.png)",
        maskImage: "url(/logo-dark.png)",
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
    };
    return <span aria-hidden className={`block bg-linear-to-br from-primary via-primary to-sky-400 ${className}`} style={mask} />;
}

/** Pin rows along one side of the chip. */
const PIN_SPOTS = ["22%", "40%", "60%", "78%"];

function ChipPins({ side, color, lit }: { side: "top" | "right" | "bottom" | "left"; color: string; lit: boolean }) {
    const vertical = side === "left" || side === "right";
    return (
        <>
            {PIN_SPOTS.map((at, i) => (
                <span
                    key={i}
                    aria-hidden
                    className="absolute transition-colors duration-300"
                    style={{
                        ...(vertical
                            ? { top: at, width: 7, height: 2, marginTop: -1, [side]: -8 }
                            : { left: at, width: 2, height: 7, marginLeft: -1, [side]: -8 }),
                        backgroundColor: lit ? color : "hsl(var(--border))",
                        transitionDelay: lit ? `${i * 60}ms` : "0ms",
                    }}
                />
            ))}
        </>
    );
}

function Hub({ phase, size, payload }: { phase: Phase; size: "lg" | "sm"; payload: Payload }) {
    const busy = phase === "transform";
    const lg = size === "lg";
    const kind = KIND[payload.kind];
    const inLit = phase === "toRegistry";
    const outLit = phase === "toMachine" || phase === "transform";

    return (
        <div className={`relative ${lg ? "w-28 h-28" : "w-24 h-24"} shrink-0`}>
            {/* soft halo */}
            <div aria-hidden className={`absolute -inset-4 bg-foreground/5 blur-2xl transition-opacity duration-1000 ${busy ? "opacity-100" : "opacity-40"}`} />

            {/* lock-on brackets while transforming */}
            <span className={`transition-opacity duration-300 ${busy ? "opacity-100" : "opacity-0"}`}>
                <Brackets color={kind.hex} size={12} inset={-14} />
            </span>

            {/* pins */}
            <ChipPins side="left" color={kind.hex} lit={inLit} />
            <ChipPins side="right" color={kind.hex} lit={outLit} />
            <ChipPins side="top" color={kind.hex} lit={false} />
            <ChipPins side="bottom" color={kind.hex} lit={false} />

            {/* chip body */}
            <div className="relative w-full h-full border border-border bg-card shadow-lg shadow-black/20 p-2.5">
                {/* pin-1 marker */}
                <span aria-hidden className="absolute top-1.5 left-1.5 w-1 h-1 rounded-full bg-muted-foreground/50" />
                {/* serial engraving */}
                <span aria-hidden className="absolute bottom-1 right-2 text-[7px] font-mono tracking-widest text-muted-foreground/50">R-01</span>

                {/* die */}
                <div className="relative w-full h-full border border-border overflow-hidden bg-[radial-gradient(circle_at_50%_40%,hsl(var(--foreground)/0.04),transparent_70%)] flex flex-col items-center justify-center gap-1">
                    <span aria-hidden className="absolute inset-0 opacity-70 bg-[linear-gradient(hsl(var(--border)/0.5)_1px,transparent_1px),linear-gradient(90deg,hsl(var(--border)/0.5)_1px,transparent_1px)] bg-size-[8px_8px]" />
                    {/* scan line while transforming */}
                    {busy && (
                        <span
                            aria-hidden
                            className="absolute inset-x-0 top-0 h-1/3 animate-[scan-y_1.1s_linear_infinite] motion-reduce:hidden"
                            style={{ background: `linear-gradient(to bottom, transparent, color-mix(in srgb, ${kind.hex} 28%, transparent), transparent)` }}
                        />
                    )}
                    <LogoMark className={`relative transition-transform duration-500 ${busy ? "scale-105" : "scale-100"} ${lg ? "w-9 h-9" : "w-7 h-7"}`} />
                    <span className="relative text-[7px] font-mono font-bold tracking-[0.3em] text-muted-foreground">REGISTRY</span>
                </div>
            </div>

            {/* status tag */}
            <div className="absolute left-1/2 -bottom-4 -translate-x-1/2 translate-y-full z-10">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap border border-border bg-background/95 dark:bg-card px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-widest text-foreground">
                    <span className={`w-1.5 h-1.5 ${phase === "write" ? "" : "animate-pulse motion-reduce:animate-none"}`} style={{ backgroundColor: kind.hex }} />
                    <span key={phase} className="animate-fade-up motion-reduce:animate-none" style={{ animationDuration: "0.3s" }}>
                        {HUB_STATUS[phase](payload)}
                    </span>
                </span>
            </div>
        </div>
    );
}

/**
 * Animated command line. When `text` changes it backspaces the old command
 * down to the prefix both share (e.g. "pphat add "), then types the rest.
 */
function TypedCommand({ text }: { text: string }) {
    const [shown, setShown] = useState("");
    const done = shown === text;
    const erasing = !text.startsWith(shown);

    useEffect(() => {
        if (done) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            const t = setTimeout(() => setShown(text), 0);
            return () => clearTimeout(t);
        }
        const delay = erasing
            ? ERASE_MS
            : shown.length === 0
                ? 120 // first key waits a beat
                : TYPE_MS + Math.random() * 18; // jitter so it feels hand-typed
        const t = setTimeout(() => {
            setShown((cur) => (text.startsWith(cur) ? text.slice(0, cur.length + 1) : cur.slice(0, -1)));
        }, delay);
        return () => clearTimeout(t);
    }, [shown, text, done, erasing]);

    return (
        <span className="flex items-center min-w-0">
            <span className="truncate whitespace-pre">{shown}</span>
            <span aria-hidden className={`ml-px w-1.5 h-3.5 shrink-0 bg-code-foreground/70 ${done ? "animate-blink" : ""}`} />
        </span>
    );
}

/** Overall pipeline progress per phase (0..1), for the segmented meter. */
const PROGRESS: Record<Phase, number> = { fetch: 0.15, toRegistry: 0.35, transform: 0.6, toMachine: 0.82, write: 1 };
const SEGMENTS = 24;

function CommandCard({ payload, phase }: { payload: Payload; phase: Phase }) {
    const [s1, s2, s3] = stepStates(phase);
    const kind = KIND[payload.kind];
    const done = phase === "write";
    const filled = Math.round(PROGRESS[phase] * SEGMENTS);

    return (
        <div className="relative w-full border border-code-border bg-code/95 text-code-foreground font-mono shadow-lg shadow-black/10">
            <Brackets size={10} inset={-1} />

            {/* session strip */}
            <div className="flex items-center gap-2 h-6 px-3 border-b border-dashed border-code-border text-[9px] uppercase tracking-widest text-code-muted">
                <span>tty/01</span>
                <span className="text-code-border">|</span>
                <span className="normal-case tracking-normal">pphat@registry</span>
                <span className="ml-auto flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 ${done ? "bg-code-foreground" : "animate-pulse motion-reduce:animate-none"}`} style={done ? undefined : { backgroundColor: kind.hex }} />
                    <span className={done ? "text-code-foreground font-bold" : "text-code-foreground"}>{done ? "exit 0" : "running"}</span>
                </span>
            </div>

            {/* command line */}
            <div className="flex items-center gap-2 px-3 h-8 text-[11px]">
                <span className="text-code-muted font-bold select-none">❯</span>
                <TypedCommand text={payload.cmd} />
            </div>

            {/* pipeline */}
            <div className="flex items-stretch gap-0 px-3">
                <Stage index={1} state={s1} color={kind.hex}>fetch</Stage>
                <StageLink lit={s1 === "done" || s1 === "active"} color={kind.hex} />
                <Stage index={2} state={s2} color={kind.hex} wide>{payload.transform}</Stage>
                <StageLink lit={s2 === "done" || s2 === "active"} color={kind.hex} />
                <Stage index={3} state={s3} color={kind.hex}>write</Stage>
            </div>

            {/* segmented progress meter */}
            <div className="flex items-center gap-2 px-3 pt-2.5 pb-2.5">
                <div className="flex-1 flex gap-0.5 h-1.5">
                    {Array.from({ length: SEGMENTS }, (_, i) => (
                        <span
                            key={i}
                            className="flex-1 transition-colors duration-300"
                            style={{ backgroundColor: i < filled ? kind.hex : "hsl(var(--code-border))", transitionDelay: `${(i % 6) * 25}ms` }}
                        />
                    ))}
                </div>
                <span className="w-8 text-right text-[9px] tabular-nums text-code-muted">{Math.round(PROGRESS[phase] * 100)}%</span>
            </div>
        </div>
    );
}

function Stage({ index, state, color, wide = false, children }: { index: number; state: StepState; color: string; wide?: boolean; children: React.ReactNode }) {
    const running = state === "running";
    // Finished steps keep the highlight, so the pipeline fills up 1 → 1+2 → 1+2+3, then resets next round.
    const done = state === "done" || state === "active";
    return (
        <div
            className={`relative ${wide ? "flex-[1.6]" : "flex-1"} min-w-0 flex items-center gap-1.5 h-7 px-2 border text-[10px] overflow-hidden transition-colors duration-300 ${done || running ? "text-code-foreground" : "border-dashed border-code-border text-code-muted"}`}
            style={done ? { borderColor: color, backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)` } : running ? { borderColor: color } : undefined}
        >
            {running && (
                <span aria-hidden className="absolute inset-y-0 -left-1/2 w-1/2 bg-linear-to-r from-transparent via-white/10 to-transparent animate-[shimmer_1.1s_linear_infinite] motion-reduce:hidden" />
            )}
            <span className="text-[8px] tabular-nums opacity-70">{String(index).padStart(2, "0")}</span>
            <span className="flex items-center justify-center w-3 h-3 shrink-0" style={done ? { backgroundColor: color } : undefined}>
                {done ? (
                    <span className="text-code"><CheckIcon /></span>
                ) : running ? (
                    <span className="w-1.5 h-1.5 animate-pulse motion-reduce:animate-none" style={{ backgroundColor: color }} />
                ) : (
                    <span className="w-1.5 h-1.5 border border-code-border" />
                )}
            </span>
            <span className="truncate uppercase tracking-wider">{children}</span>
        </div>
    );
}

function StageLink({ lit, color }: { lit: boolean; color: string }) {
    return (
        <span aria-hidden className="relative w-3 shrink-0 self-center h-px transition-colors duration-300" style={{ backgroundColor: lit ? color : "hsl(var(--code-border))" }}>
            <span
                className="absolute -right-px top-1/2 -translate-y-1/2 w-0 h-0 border-y-[3px] border-y-transparent border-l-4 transition-colors duration-300"
                style={{ borderLeftColor: lit ? color : "hsl(var(--code-border))" }}
            />
        </span>
    );
}

/* ---------- VS Code-style editor for "your machine" ---------- */

/** File-type icon colours (Seti-like). */
const FILE_ICON: Record<string, { color: string; label: string; lang: string }> = {
    tsx: { color: "#519aba", label: "⚛", lang: "TypeScript JSX" },
    vue: { color: "#41b883", label: "V", lang: "Vue" },
    md: { color: "#519aba", label: "M↓", lang: "Markdown" },
    json: { color: "#cbcb41", label: "{}", lang: "JSON" },
};
const extOf = (name: string) => name.slice(name.lastIndexOf(".") + 1);

function FileGlyph({ name }: { name: string }) {
    const f = FILE_ICON[extOf(name)] ?? FILE_ICON.json;
    return (
        <span className="w-3.5 shrink-0 text-center text-[9px] font-bold leading-none" style={{ color: f.color }}>
            {f.label}
        </span>
    );
}

/** Folder icon in the explorer's folder colour; open when expanded. */
const FolderGlyph = ({ open }: { open: boolean }) => (
    <svg {...sv} width="13" height="13" strokeWidth={1.75} className="shrink-0" style={{ color: "#dcb67a" }}>
        {open ? (
            <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />
        ) : (
            <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" fill="currentColor" fillOpacity={0.18} />
        )}
    </svg>
);

const Chevron = ({ open }: { open: boolean }) => (
    <svg {...sv} width="10" height="10" strokeWidth={2.5} className={`shrink-0 text-code-muted transition-transform duration-200 ${open ? "rotate-90" : ""}`}>
        <path d="m9 18 6-6-6-6" />
    </svg>
);

function ActivityBar({ changes }: { changes: number }) {
    const icon = "w-7 h-7 flex items-center justify-center text-code-muted";
    return (
        <div className="w-8 shrink-0 flex flex-col items-center gap-0.5 py-1 border-r border-code-border bg-code-header">
            {/* explorer (active) */}
            <span className={`${icon} relative text-code-foreground`}>
                <span className="absolute left-0 inset-y-1 w-0.5 bg-code-foreground" />
                <svg {...sv} width="15" height="15" strokeWidth={1.6}><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /></svg>
            </span>
            {/* search */}
            <span className={icon}><svg {...sv} width="15" height="15" strokeWidth={1.6}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg></span>
            {/* source control + badge */}
            <span className={`${icon} relative`}>
                <svg {...sv} width="15" height="15" strokeWidth={1.6}><circle cx="6" cy="6" r="2.5" /><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="8" r="2.5" /><path d="M6 8.5v7" /><path d="M18 10.5c0 4-6 3-11 5.5" /></svg>
                {changes > 0 && (
                    <span key={changes} className="absolute bottom-0.5 right-0.5 min-w-3 h-3 px-0.5 rounded-full bg-code-foreground text-code text-[8px] font-bold leading-3 text-center animate-fade-up motion-reduce:animate-none" style={{ animationDuration: "0.3s" }}>
                        {changes}
                    </span>
                )}
            </span>
            {/* extensions */}
            <span className={icon}><svg {...sv} width="15" height="15" strokeWidth={1.6}><rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><path d="M14 6.5h7M17.5 3v7" /></svg></span>
        </div>
    );
}

function MachineWindow({ payloads, payloadIndex, phase }: { payloads: Payload[]; payloadIndex: number; phase: Phase }) {
    const landedCount = payloadIndex + (phase === "write" ? 1 : 0);
    const latest = landedCount > 0 ? payloads[landedCount - 1] : null;
    const writing = phase === "write";
    const incoming = phase === "toMachine" || phase === "write" ? payloads[payloadIndex] : null;
    const latestName = latest ? fileOf(latest.output) : "";
    const lang = latest ? (FILE_ICON[extOf(latestName)]?.lang ?? "Plain Text") : "Plain Text";

    return (
        <div className="relative h-full">
        {/* HUD corner brackets, matching the cloud card; tinted by payload while writing */}
        <Brackets color={writing && incoming ? KIND[incoming.kind].hex : undefined} size={12} inset={-1} />
        <div
            className={`h-full flex flex-col border bg-code text-code-foreground overflow-hidden shadow-xl shadow-black/10 transition-colors duration-500 border-code-border`}
        >
            {/* title bar with command-center search */}
            <div className="relative flex items-center h-8 px-3 shrink-0 border-b border-code-border bg-code-header">
                <span className="flex gap-1.5" aria-hidden>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
                </span>
                <span className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center gap-1.5 w-[46%] h-5 border border-code-border bg-code text-[10px] font-mono text-code-muted">
                    <svg {...sv} width="9" height="9" strokeWidth={2.5}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
                    my-app
                </span>
            </div>

            <div className="flex-1 flex min-h-0">
                <ActivityBar changes={landedCount} />

                <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                    {/* EXPLORER */}
                    <div className="flex-1 min-h-0 overflow-hidden bg-code-header/60 font-mono text-[11px]">
                        <div className="px-3 h-6 flex items-center text-[9px] uppercase tracking-widest text-code-muted">Explorer</div>
                        <div className="flex items-center gap-1 px-1.5 h-5 text-[10px] font-bold uppercase tracking-wide text-code-foreground">
                            <Chevron open /> my-app
                        </div>
                        <div className="flex flex-col">
                            {payloads.map((p, i) => {
                                const landed = i < landedCount;
                                const isNew = writing && i === landedCount - 1;
                                const isTarget = incoming === p;
                                const open = landed || isTarget;
                                return (
                                    <div key={p.output}>
                                        {/* compact folder row, VS Code style */}
                                        <div className={`flex items-center gap-1 pl-3 pr-2 h-5 transition-colors ${isTarget && !landed ? "bg-white/5 text-code-foreground" : "text-code-foreground/80"}`}>
                                            <Chevron open={open} />
                                            <FolderGlyph open={open} />
                                            <span className="truncate">{dirOf(p.output)}</span>
                                            {landed && <span className="ml-auto shrink-0 w-1.5 h-1.5 rounded-full bg-[#73c991]" />}
                                        </div>
                                        {landed && (
                                            <div
                                                title={p.output}
                                                className={`relative flex items-center gap-1.5 pl-9 pr-2 h-5 animate-fade-up motion-reduce:animate-none ${isNew ? "bg-[#04395e] outline outline-[#007fd4] -outline-offset-1" : ""}`}
                                                style={{ animationDuration: "0.4s" }}
                                            >
                                                {/* indent guide */}
                                                <span aria-hidden className="absolute left-6.5 inset-y-0 w-px bg-code-border" />
                                                <FileGlyph name={fileOf(p.output)} />
                                                <span className="truncate text-[#73c991]">{fileOf(p.output)}</span>
                                                <span className="ml-auto shrink-0 text-[10px] font-bold text-[#73c991]">U</span>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                            <div className="flex items-center gap-1.5 pl-5 pr-2 h-5 text-code-foreground/80">
                                <FileGlyph name="pphatdev.json" />
                                <span className="truncate">pphatdev.json</span>
                            </div>
                        </div>
                    </div>

                    {/* EDITOR: hidden until the first file lands, then slides up */}
                    {latest && (
                        <div className="shrink-0 border-t border-code-border font-mono animate-[panel-up_0.55s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none">
                            <div className="flex h-6.5 bg-code-header">
                                <span key={latest.output} className="relative flex items-center gap-1.5 px-2.5 text-[10px] bg-code text-code-foreground border-r border-code-border animate-fade-up motion-reduce:animate-none" style={{ animationDuration: "0.3s" }}>
                                    <span className="absolute top-0 inset-x-0 h-px bg-code-foreground/50" />
                                    <FileGlyph name={latestName} />
                                    {latestName}
                                    <span className="ml-1 text-code-muted">×</span>
                                </span>
                            </div>
                            <div className="bg-code px-2.5 pt-1 pb-2 text-[10px] leading-relaxed">
                                <div key={latest.output} className="animate-fade-up motion-reduce:animate-none" style={{ animationDuration: "0.45s" }}>
                                    <div className="truncate text-[9px] text-code-muted pb-0.5">{latest.output.split("/").join(" › ")}</div>
                                    {latest.preview.map((line, i) => (
                                        <div key={i} className="flex">
                                            <span className="w-4 shrink-0 pr-2 text-right text-[#858585] select-none tabular-nums">{i + 1}</span>
                                            <span className="truncate whitespace-pre">
                                                {line.map(([text, tone], j) => <span key={j} className={TONE[tone]}>{text}</span>)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* status bar */}
            <div className="flex items-center gap-2.5 h-5 px-2 shrink-0 border-t border-code-border bg-code-header text-code-muted font-mono text-[9px] font-semibold">
                <span className="flex items-center gap-1">
                    <svg {...sv} width="9" height="9" strokeWidth={2.5}><circle cx="6" cy="6" r="2.5" /><circle cx="6" cy="18" r="2.5" /><path d="M6 8.5v7" /><circle cx="18" cy="8" r="2.5" /><path d="M18 10.5c0 4-6 3-11 5.5" /></svg>
                    main{landedCount > 0 ? "*" : ""}
                </span>
                <span>⊗ 0 ⚠ 0</span>
                {landedCount > 0 && <span key={landedCount} className="animate-fade-up motion-reduce:animate-none" style={{ animationDuration: "0.3s" }}>+{landedCount}</span>}
                <span className="ml-auto">{lang}</span>
            </div>
        </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* SVG layer (desktop)                                                 */
/* ------------------------------------------------------------------ */

const SPLINE = { calcMode: "spline", keyTimes: "0;1", keySplines: "0.65 0 0.35 1" } as const;

/** A colour-coded packet with a light trail that rides `path` once. */
function Packet({ path, label, kind }: { path: string; label: string; kind: Kind }) {
    const trailRef = useRef<SVGAnimateElement>(null);
    const trailFadeRef = useRef<SVGAnimateElement>(null);
    const moveRef = useRef<SVGAnimateMotionElement>(null);
    const fadeRef = useRef<SVGAnimateElement>(null);

    useLayoutEffect(() => {
        [trailRef, trailFadeRef, moveRef, fadeRef].forEach((r) => r.current?.beginElement());
    }, []);

    const color = KIND[kind].hex;
    const w = label.length * 6.4 + 30;
    const dur = `${TRAVEL_S}s`;
    return (
        <g>
            {/* trail: a short dash that sweeps along the path just behind the packet */}
            <path d={path} pathLength={1} fill="none" style={{ stroke: color }} strokeWidth="3" strokeLinecap="round" strokeDasharray="0.22 2" strokeDashoffset="0.22" opacity="0">
                <animate ref={trailRef} attributeName="stroke-dashoffset" from="0.22" to="-0.78" dur={dur} begin="indefinite" fill="freeze" {...SPLINE} />
                <animate ref={trailFadeRef} attributeName="opacity" values="0;0.5;0.5;0" keyTimes="0;0.12;0.85;1" dur={dur} begin="indefinite" fill="freeze" />
            </path>
            <g opacity="0">
                <animateMotion ref={moveRef} path={path} dur={dur} begin="indefinite" fill="freeze" keyPoints="0;1" {...SPLINE} />
                <animate ref={fadeRef} attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.85;1" dur={dur} begin="indefinite" fill="freeze" />
                <circle r="9" style={{ fill: color }} opacity="0.18" />
                <circle r="4.5" style={{ fill: color }} />
                <g transform="translate(0,-26)">
                    <rect x={-w / 2} y="-10.5" width={w} height="21" className="fill-background" style={{ stroke: color }} strokeOpacity="0.55" strokeWidth="1" />
                    <circle cx={-w / 2 + 11} cy="0" r="3" style={{ fill: color }} />
                    <text x="6" textAnchor="middle" dy="3.5" style={{ fill: color }} className="font-mono font-bold" fontSize="10.5">
                        {label}
                    </text>
                </g>
            </g>
        </g>
    );
}

/** Small dots streaming along a path; rendered only while that path is active. */
function Ambient({ path, delay, dur = 2.8, color }: { path: string; delay: number; dur?: number; color: string }) {
    return (
        <circle r="2.5" className="motion-reduce:hidden" style={{ fill: color }}>
            <animateMotion path={path} dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.85;1" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
        </circle>
    );
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

export function RegistryFlow() {
    const rootRef = useRef<HTMLDivElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const [batch, setBatch] = useState(0);
    const [payloadIndex, setPayloadIndex] = useState(0);
    const [shifting, setShifting] = useState(false);
    const [phaseIndex, setPhaseIndex] = useState(0);
    const [visible, setVisible] = useState(true);

    // Pause everything while offscreen.
    useEffect(() => {
        const el = rootRef.current;
        if (!el || typeof IntersectionObserver === "undefined") return;
        const io = new IntersectionObserver(([entry]) => {
            setVisible(entry.isIntersecting);
            if (entry.isIntersecting) svgRef.current?.unpauseAnimations();
            else svgRef.current?.pauseAnimations();
        }, { threshold: 0.1 });
        io.observe(el);
        return () => io.disconnect();
    }, []);

    // Phase state machine: phases → next row → (after row 3) shift to the next batch.
    useEffect(() => {
        if (!visible) return;
        if (shifting) {
            const t = setTimeout(() => {
                setShifting(false);
                setPhaseIndex(0);
                setPayloadIndex(0);
                setBatch((batch + 1) % BATCHES.length);
            }, SHIFT_MS);
            return () => clearTimeout(t);
        }
        const t = setTimeout(() => {
            if (phaseIndex < PHASES.length - 1) {
                setPhaseIndex(phaseIndex + 1);
            } else if (payloadIndex < BATCHES[batch].payloads.length - 1) {
                setPhaseIndex(0);
                setPayloadIndex(payloadIndex + 1);
            } else {
                setShifting(true);
            }
        }, PHASE_MS[PHASES[phaseIndex]]);
        return () => clearTimeout(t);
    }, [phaseIndex, payloadIndex, batch, shifting, visible]);

    const phase = PHASES[phaseIndex];
    const { payloads, repos } = BATCHES[batch];
    const payload = payloads[payloadIndex];
    const activeRow = repos.findIndex((r) => r.kind === payload.kind);
    const outputName = fileOf(payload.output);
    const cycleKey = `${batch}-${payloadIndex}-${phase}`;
    const color = KIND[payload.kind].hex;

    const inActive = phase === "fetch" || phase === "toRegistry";
    const outActive = phase === "transform" || phase === "toMachine" || phase === "write";

    return (
        <figure ref={rootRef} className="relative w-full">
            <figcaption className="sr-only">
                Diagram: @pphatdev/registry fetches icons, components and agent skills from GitHub, transforms them for your framework, and writes them into your project.
            </figcaption>

            {/* ============ DESKTOP STAGE ============ */}
            <div aria-hidden className="relative hidden lg:block w-full" style={{ aspectRatio: `${W} / ${H}` }}>
                {/* Cloud panel */}
                <div
                    className="absolute flex flex-col border border-zinc-600/60 bg-zinc-800/85 backdrop-blur-xl shadow-xl shadow-black/20 animate-fade-up motion-reduce:animate-none"
                    style={{ left: px(CLOUD.x), top: py(CLOUD.y), width: px(CLOUD.w), height: py(CLOUD.h), ...enter(0) }}
                >
                    <TechGrid />
                    <Brackets size={12} inset={-1} />
                    <CloudBar />
                    {/* repo rows are positioned on the stage (to line up with the paths) */}
                    <div className="relative mt-auto flex flex-col gap-2.5 pb-2.5">
                        <LatencyStrip payloads={payloads} payloadIndex={payloadIndex} phase={phase} />
                        <div className="px-2.5"><RequestLog payloads={payloads} payloadIndex={payloadIndex} phase={phase} /></div>
                    </div>
                </div>
                {repos.map((repo, i) => (
                    <div
                        key={i}
                        className="absolute -translate-y-1/2 z-10"
                        style={{ left: px(CLOUD.x + 10), width: px(CLOUD.w - 20), top: py(ROW_Y[i]) }}
                    >
                        {/* shift: finished rows slide up and fade, one after another (snaps back without a transition) */}
                        <div
                            className={shifting ? "transition-[translate,opacity] duration-500 ease-in motion-reduce:transition-none -translate-y-6 opacity-0" : ""}
                            style={{ transitionDelay: shifting ? `${i * 70}ms` : "0ms" }}
                        >
                            {/* new batch: rows rise in from below (re-mounted per batch) */}
                            <div key={batch} className={`${batch === 0 ? "animate-fade-up" : "animate-[row-rise_0.55s_cubic-bezier(0.16,1,0.3,1)]"} motion-reduce:animate-none`} style={enter((batch === 0 ? 120 : 0) + i * 80)}>
                                <RepoRow repo={repo} index={i} active={!shifting && i === activeRow} done={shifting || i < activeRow} phase={phase} />
                            </div>
                        </div>
                    </div>
                ))}

                {/* Machine window */}
                <div
                    className="absolute animate-fade-up motion-reduce:animate-none"
                    style={{ left: px(MACHINE.x), top: py(MACHINE.y), width: px(MACHINE.w), height: py(MACHINE.h), ...enter(300) }}
                >
                    <MachineWindow payloads={payloads} payloadIndex={payloadIndex} phase={phase} />
                </div>

                {/* Paths + particles */}
                <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full overflow-visible z-10 pointer-events-none">

                    {/* orbit rings around the hub */}
                    <circle cx={HUB.x} cy={HUB.y} r="98" fill="none" className="stroke-border" strokeWidth="1" strokeDasharray="2 7" />
                    <g className="origin-center [transform-box:fill-box] animate-[spin_40s_linear_infinite] motion-reduce:animate-none">
                        <circle cx={HUB.x} cy={HUB.y} r="126" fill="none" className="stroke-border" strokeWidth="1" strokeDasharray="60 18 4 18" />
                    </g>
                    {/* satellites: one per registry kind */}
                    <g className="origin-center [transform-box:fill-box] animate-[spin_24s_linear_infinite] motion-reduce:animate-none">
                        <circle cx={HUB.x} cy={HUB.y} r="98" fill="none" stroke="none" />
                        {(["icon", "component", "skill"] as Kind[]).map((k, i) => {
                            const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
                            const on = k === payload.kind;
                            return (
                                <circle
                                    key={k}
                                    cx={HUB.x + 98 * Math.cos(a)}
                                    cy={HUB.y + 98 * Math.sin(a)}
                                    r={on ? 4 : 2.75}
                                    opacity={on ? 0.95 : 0.45}
                                    style={{ fill: KIND[k].hex, transition: "r 0.5s, opacity 0.5s" }}
                                />
                            );
                        })}
                    </g>

                    {/* fan-in paths */}
                    {ROW_Y.map((y, i) => {
                        const d = inPath(y);
                        const hot = i === activeRow && inActive;
                        return (
                            <g key={y}>
                                <path d={d} pathLength={1} fill="none" className="stroke-border flow-draw" strokeWidth="1.5" style={{ animationDelay: `${250 + i * 120}ms` }} />
                                {hot && (
                                    <>
                                        <Ambient path={d} delay={0} dur={1.5} color={KIND[REPOS[i].kind].hex} />
                                        <Ambient path={d} delay={0.5} dur={1.5} color={KIND[REPOS[i].kind].hex} />
                                        <Ambient path={d} delay={1} dur={1.5} color={KIND[REPOS[i].kind].hex} />
                                    </>
                                )}
                                <circle cx={CLOUD.x + CLOUD.w} cy={y} r="4" style={{ fill: i <= activeRow ? KIND[REPOS[i].kind].hex : "hsl(var(--border))", transition: "fill 0.5s" }} />
                            </g>
                        );
                    })}

                    {/* hub → machine stream */}
                    <path d={OUT_PATH} pathLength={1} fill="none" className="stroke-border flow-draw" strokeWidth="1.5" style={{ animationDelay: "650ms" }} />
                    {outActive && (
                        <>
                            <Ambient path={OUT_PATH} delay={0} dur={1.5} color={color} />
                            <Ambient path={OUT_PATH} delay={0.5} dur={1.5} color={color} />
                            <Ambient path={OUT_PATH} delay={1} dur={1.5} color={color} />
                        </>
                    )}
                    <circle cx={MACHINE.x} cy={HUB.y} r="4" style={{ fill: phase === "write" ? color : "hsl(var(--border))", transition: "fill 0.5s" }} />

                    {/* travelling packets */}
                    {phase === "toRegistry" && <Packet key={cycleKey} path={inPath(ROW_Y[activeRow])} label={payload.source} kind={payload.kind} />}
                    {phase === "toMachine" && <Packet key={cycleKey} path={OUT_PATH} label={outputName} kind={payload.kind} />}
                </svg>

                {/* Hub */}
                <div className="absolute z-20 -translate-x-1/2 -translate-y-1/2" style={{ left: px(HUB.x), top: py(HUB.y) }}>
                    <div className="animate-fade-up motion-reduce:animate-none" style={enter(150)}>
                        <Hub phase={phase} size="lg" payload={payload} />
                    </div>
                </div>

                {/* Command card under the hub */}
                <div className="absolute z-20 -translate-x-1/2" style={{ left: px(HUB.x), top: py(318), width: px(370) }}>
                    <div className="animate-fade-up motion-reduce:animate-none" style={enter(450)}>
                        <CommandCard payload={payload} phase={phase} />
                    </div>
                </div>
            </div>

            {/* ============ MOBILE STACK ============ */}
            <div aria-hidden className="lg:hidden flex flex-col items-center">
                <div className="relative w-full max-w-sm border border-border/70 bg-background/85 dark:bg-card/85 backdrop-blur-xl flex flex-col">
                    <TechGrid />
                    <Brackets size={12} inset={-1} />
                    <CloudBar />
                    <div className="relative flex flex-col gap-2.5 p-2.5">
                        {repos.map((repo, i) => (
                            <div
                                key={i}
                                className={shifting ? "transition-[translate,opacity] duration-500 ease-in motion-reduce:transition-none -translate-y-6 opacity-0" : ""}
                                style={{ transitionDelay: shifting ? `${i * 70}ms` : "0ms" }}
                            >
                                <div key={batch} className={`${batch === 0 ? "animate-fade-up" : "animate-[row-rise_0.55s_cubic-bezier(0.16,1,0.3,1)]"} motion-reduce:animate-none`} style={enter(i * 80)}>
                                    <RepoRow repo={repo} index={i} active={!shifting && i === activeRow} done={shifting || i < activeRow} phase={phase} />
                                </div>
                            </div>
                        ))}
                        <div className="-mx-2.5"><LatencyStrip payloads={payloads} payloadIndex={payloadIndex} phase={phase} /></div>
                        <RequestLog payloads={payloads} payloadIndex={payloadIndex} phase={phase} />
                    </div>
                </div>
                <VBeam active={phase === "toRegistry"} label={payload.source} cycleKey={cycleKey} color={color} />
                <Hub phase={phase} size="sm" payload={payload} />
                <div className="w-full max-w-sm mt-12">
                    <CommandCard payload={payload} phase={phase} />
                </div>
                <VBeam active={phase === "toMachine"} label={outputName} cycleKey={cycleKey} color={color} />
                <div className="w-full max-w-sm h-115">
                    <MachineWindow payloads={payloads} payloadIndex={payloadIndex} phase={phase} />
                </div>
            </div>
        </figure>
    );
}

function VBeam({ active, label, cycleKey, color }: { active: boolean; label: string; cycleKey: string; color: string }) {
    return (
        <div className="relative h-16 w-full">
            <div className="absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 bg-border">
            </div>
            {active && (
                <span key={cycleKey} className="absolute z-20 left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 animate-flow-y motion-reduce:animate-none motion-reduce:top-1/2">
                    <span className="relative flex items-center justify-center">
                        <span className="relative w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 0 4px color-mix(in srgb, ${color} 18%, transparent)` }} />
                        <span
                            className="absolute left-5 whitespace-nowrap px-2 py-0.5 text-[10px] font-mono font-bold bg-background/90 border"
                            style={{ color, borderColor: `color-mix(in srgb, ${color} 50%, transparent)` }}
                        >
                            {label}
                        </span>
                    </span>
                </span>
            )}
        </div>
    );
}
