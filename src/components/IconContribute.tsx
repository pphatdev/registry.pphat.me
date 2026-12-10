"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Brackets } from "./Brackets";
import { CopyButton } from "./CopyCommand";
import { SideRulers } from "./home/SideRulers";
import { sanitizeSvg } from "@/lib/sanitize-svg";
import { ICONS_REPO, analyze, buildIconJson, newFileUrl, requestIssueUrl, slugify, type CheckLevel, type SubmitCategory } from "@/lib/icon-submit";

/** Fired by other parts of the page (e.g. an empty search) to start a contribution with a name. */
export const CONTRIBUTE_EVENT = "icons:contribute";
export function startContribution(name: string) {
    window.dispatchEvent(new CustomEvent(CONTRIBUTE_EVENT, { detail: name }));
    document.getElementById("contribute")?.scrollIntoView({ behavior: "smooth" });
}

const noopSubscribe = () => () => {};

/** A plain 24-unit glyph to try the flow with (not a real brand). */
const SAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><title>Sample Cube</title><path fill="#0f172a" d="M12 1.5 21.5 7v10L12 22.5 2.5 17V7L12 1.5Zm0 2.31L5.1 7.8 12 11.8l6.9-4L12 3.81ZM4.5 9.53v6.3l6.5 3.76v-6.3L4.5 9.53Zm15 0L13 13.29v6.3l6.5-3.76v-6.3Z"/></svg>`;

const MARK: Record<CheckLevel, { glyph: string; cls: string }> = {
    pass: { glyph: "✓", cls: "text-success" },
    warn: { glyph: "!", cls: "text-warning" },
    fail: { glyph: "×", cls: "text-destructive" },
};

const STEPS = [
    ["drop", "Drop, pick or paste an SVG."],
    ["check", "It is sanitized, checked and fitted to the 48 × 48 frame."],
    ["propose", "GitHub opens the file prefilled. Commit it to a new branch and start a pull request; without write access, GitHub forks the repo for you first."],
    ["ship", "Once merged, anyone can run pphat add icon <name>."],
] as const;

const Label = ({ n, children }: { n: string; children: React.ReactNode }) => (
    <div className="flex items-center gap-2 px-4 h-9 border-b border-dashed border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        <span className="tabular-nums text-muted-foreground/60">[{n}]</span>
        {children}
    </div>
);

/**
 * "Add an icon" workbench for /icons: take an SVG, sanitize and check it against the
 * pphatdev/icons style rules, fit it to the registry frame, preview it, and open GitHub's
 * new-file editor in pphatdev/icons with `brands|regular/<name>.json` prefilled, from which
 * the contributor forks and opens a pull request. No backend: the site is a static export.
 */
export default function IconContribute({ existing }: { existing: string[] }) {
    const taken = useMemo(() => new Set(existing), [existing]);
    const [source, setSource] = useState("");
    const [name, setName] = useState("");
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState<SubmitCategory>("brands");
    const [fitFrame, setFitFrame] = useState(true);
    const [dragging, setDragging] = useState(false);
    const [stage, setStage] = useState<"dark" | "light">("dark");
    const [notice, setNotice] = useState<string | null>(null);
    const nameTouched = useRef(false);
    const fileRef = useRef<HTMLInputElement>(null);

    // Checks need a DOM (DOMParser, DOMPurify): false on the server and during hydration, true after.
    const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

    // Started from elsewhere on the page (empty search → "add it").
    useEffect(() => {
        const onStart = (e: Event) => {
            const n = slugify(String((e as CustomEvent).detail ?? ""));
            if (n) {
                setName(n);
                nameTouched.current = true;
            }
        };
        window.addEventListener(CONTRIBUTE_EVENT, onStart);
        return () => window.removeEventListener(CONTRIBUTE_EVENT, onStart);
    }, []);

    const result = useMemo(() => (mounted ? analyze(source, { name, title, fit: fitFrame, taken }) : null), [mounted, source, name, title, fitFrame, taken]);

    const load = (text: string, fileName?: string) => {
        setSource(text);
        setNotice(null);
        if (!nameTouched.current) {
            const found = text.match(/<title>([^<]{1,80})<\/title>/i)?.[1]?.trim();
            const guess = slugify(fileName ?? found ?? "");
            if (guess) setName(guess);
            if (found && !title) setTitle(found);
        }
    };

    const readFile = async (file?: File | null) => {
        if (!file) return;
        if (!/svg/i.test(file.type) && !file.name.toLowerCase().endsWith(".svg")) return setNotice("That isn't an .svg file.");
        if (file.size > 200_000) return setNotice("That SVG is over 200 KB; simplify it first.");
        load(await file.text(), file.name);
    };

    const json = result?.ok ? buildIconJson(name, result.output) : "";
    const target = `${category}/${name || "<name>"}.json`;

    const propose = async () => {
        if (!result?.ok) return;
        const { url, prefilled } = newFileUrl(category, name, json);
        if (!prefilled) {
            try {
                await navigator.clipboard.writeText(json);
                setNotice("The file is too large to prefill: its JSON is on your clipboard. Paste it into the GitHub editor.");
            } catch {
                setNotice("The file is too large to prefill: copy the JSON below and paste it into the GitHub editor.");
            }
        }
        window.open(url, "_blank", "noopener,noreferrer");
    };

    const download = () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
        a.download = `${name}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };

    const reset = () => {
        setSource("");
        setName("");
        setTitle("");
        setNotice(null);
        nameTouched.current = false;
    };

    const preview = result?.output ? sanitizeSvg(result.output) : "";
    const fails = result?.checks.filter(c => c.level === "fail").length ?? 0;
    const warns = result?.checks.filter(c => c.level === "warn").length ?? 0;

    return (
        <section id="contribute" className="relative scroll-mt-20 py-16 sm:py-20 border-t border-border/60">
            <SideRulers edges="top" />
            <div className="container mx-auto max-w-6xl px-4 sm:px-6">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-10">
                    <div className="flex flex-col gap-3 max-w-xl">
                        <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                            <span className="text-primary">{"//"}</span> contribute
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1] text-foreground">Add an icon to the registry</h2>
                        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                            Drop an SVG. It&apos;s fitted to the registry style, checked, and opened as a pull request on <span className="font-mono text-foreground">{ICONS_REPO}</span>. Once it&apos;s merged, everyone can install it.
                        </p>
                    </div>
                    <dl className="relative grid grid-cols-3 border border-border bg-card/40 font-mono shrink-0">
                        <Brackets size={8} inset={-1} />
                        {[
                            ["repo", ICONS_REPO],
                            ["file", `${category}/`],
                            ["review", "pull request"],
                        ].map(([k, v], i) => (
                            <div key={k} className={`flex flex-col gap-1 px-5 py-3 ${i ? "border-l border-border" : ""}`}>
                                <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">{k}</dt>
                                <dd className="text-sm font-bold text-foreground whitespace-nowrap">{v}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </div>

            <div className="px-4 sm:px-6 dock:px-24">
                <div className="relative border border-border bg-card/40">
                    <Brackets size={12} inset={-1} />

                    {/* title strip */}
                    <div className="flex items-center gap-3 px-4 h-10 border-b border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                        <span className="text-foreground font-bold">submit</span>
                        <span className="text-muted-foreground/50">/</span>
                        <span className="normal-case tracking-normal truncate">
                            {ICONS_REPO}/{target}
                        </span>
                        <span className="ml-auto flex items-center gap-2 shrink-0">
                            <span className={`w-1.5 h-1.5 ${!source ? "bg-muted-foreground/40" : fails ? "bg-destructive" : warns ? "bg-warning" : "bg-primary"}`} />
                            {!source ? "waiting" : fails ? `${fails} to fix` : warns ? `${warns} warning${warns > 1 ? "s" : ""}` : "ready"}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,1fr)]">
                        {/* ---------- [01] source ---------- */}
                        <div className="flex flex-col border-b lg:border-r border-border">
                            <Label n="01">
                                source
                                <span className="ml-auto flex gap-3 normal-case tracking-normal">
                                    <button onClick={() => fileRef.current?.click()} className="hover:text-foreground cursor-pointer">
                                        pick file
                                    </button>
                                    <button onClick={() => load(SAMPLE, "sample-cube.svg")} className="hover:text-foreground cursor-pointer">
                                        try sample
                                    </button>
                                    {source && (
                                        <button onClick={reset} className="hover:text-foreground cursor-pointer">
                                            reset
                                        </button>
                                    )}
                                </span>
                            </Label>
                            <input ref={fileRef} type="file" accept=".svg,image/svg+xml" className="hidden" onChange={e => readFile(e.target.files?.[0]).finally(() => (e.target.value = ""))} />
                            <div
                                onDragOver={e => {
                                    e.preventDefault();
                                    setDragging(true);
                                }}
                                onDragLeave={() => setDragging(false)}
                                onDrop={e => {
                                    e.preventDefault();
                                    setDragging(false);
                                    readFile(e.dataTransfer.files?.[0]);
                                }}
                                className={`relative m-4 border border-dashed transition-colors ${dragging ? "border-foreground bg-muted/50" : "border-border"}`}
                            >
                                {dragging && <Brackets size={8} inset={-1} color="hsl(var(--foreground))" />}
                                <textarea
                                    value={source}
                                    onChange={e => load(e.target.value)}
                                    spellCheck={false}
                                    aria-label="SVG source"
                                    placeholder={'drop an .svg here, or paste <svg …>…</svg>'}
                                    className="block w-full h-40 p-3 bg-transparent font-mono text-[11px] leading-relaxed text-foreground placeholder:text-muted-foreground/50 outline-none resize-y"
                                />
                            </div>

                            <div className="flex flex-col gap-px bg-border border-t border-border font-mono text-xs">
                                <label className="flex items-center gap-3 px-4 h-11 bg-background">
                                    <span className="w-14 text-[10px] uppercase tracking-widest text-muted-foreground">name</span>
                                    <input
                                        value={name}
                                        onChange={e => {
                                            nameTouched.current = true;
                                            setName(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                                        }}
                                        placeholder="my-brand"
                                        className="flex-1 min-w-0 bg-transparent outline-none text-foreground placeholder:text-muted-foreground/50"
                                    />
                                    <span className="text-muted-foreground/60">.json</span>
                                </label>
                                <label className="flex items-center gap-3 px-4 h-11 bg-background">
                                    <span className="w-14 text-[10px] uppercase tracking-widest text-muted-foreground">title</span>
                                    <input
                                        value={title}
                                        onChange={e => setTitle(e.target.value)}
                                        placeholder={result?.foundTitle ?? "My Brand"}
                                        className="flex-1 min-w-0 bg-transparent outline-none text-foreground placeholder:text-muted-foreground/50"
                                    />
                                </label>
                                <div className="flex items-stretch h-11 bg-background">
                                    <span className="flex items-center w-[calc(3.5rem+2rem)] pl-4 text-[10px] uppercase tracking-widest text-muted-foreground">set</span>
                                    {(["brands", "regular"] as SubmitCategory[]).map(c => (
                                        <button
                                            key={c}
                                            onClick={() => setCategory(c)}
                                            aria-pressed={category === c}
                                            className={`px-4 border-l border-border text-[11px] uppercase tracking-widest cursor-pointer transition-colors ${category === c ? "bg-foreground text-background font-bold" : "text-muted-foreground hover:text-foreground hover:bg-muted/40"}`}
                                        >
                                            {c}
                                        </button>
                                    ))}
                                </div>
                                <label className="flex items-center gap-3 px-4 h-11 bg-background cursor-pointer">
                                    <input type="checkbox" checked={fitFrame} onChange={e => setFitFrame(e.target.checked)} className="peer sr-only" />
                                    <span aria-hidden className={`flex items-center justify-center w-4 h-4 border text-[10px] peer-focus-visible:ring-2 peer-focus-visible:ring-ring ${fitFrame ? "bg-foreground border-foreground text-background" : "border-muted-foreground/50"}`}>
                                        {fitFrame ? "✓" : ""}
                                    </span>
                                    <span className="text-foreground">fit to registry style</span>
                                    <span className="ml-auto text-[10px] text-muted-foreground">48 · frame · currentColor</span>
                                </label>
                            </div>
                        </div>

                        {/* ---------- [02] preview ---------- */}
                        <div className="flex flex-col border-b xl:border-r border-border">
                            <Label n="02">
                                preview
                                <span className="ml-auto flex normal-case tracking-normal">
                                    {(["dark", "light"] as const).map(s => (
                                        <button key={s} onClick={() => setStage(s)} aria-pressed={stage === s} className={`px-2 cursor-pointer ${stage === s ? "text-foreground font-bold" : "hover:text-foreground"}`}>
                                            {s}
                                        </button>
                                    ))}
                                </span>
                            </Label>
                            <div className={`relative flex-1 min-h-64 flex items-center justify-center overflow-hidden ${stage === "dark" ? "dark bg-code text-code-foreground" : "bg-[#f4f6f8] text-[#0f172a]"}`}>
                                {/* keylines */}
                                <div aria-hidden className="absolute inset-0 bg-[linear-gradient(currentColor_1px,transparent_1px),linear-gradient(90deg,currentColor_1px,transparent_1px)] bg-size-[16px_16px] opacity-[0.06]" />
                                <div aria-hidden className="absolute inset-x-0 top-1/2 border-t border-dashed border-current opacity-20" />
                                <div aria-hidden className="absolute inset-y-0 left-1/2 border-l border-dashed border-current opacity-20" />
                                <div className="relative w-36 h-36">
                                    <Brackets size={10} inset={-8} color="currentColor" />
                                    {preview ? (
                                        <span aria-label={`${title || name} preview`} role="img" className="block w-full h-full [&_svg]:w-full [&_svg]:h-full" dangerouslySetInnerHTML={{ __html: preview }} />
                                    ) : (
                                        <span className="flex w-full h-full items-center justify-center border border-dashed border-current/30 font-mono text-[10px] uppercase tracking-widest opacity-60">no svg</span>
                                    )}
                                    <span className="absolute -bottom-7 inset-x-0 text-center font-mono text-[9px] uppercase tracking-widest opacity-60">48 × 48</span>
                                </div>
                            </div>
                            <div className="grid grid-cols-5 gap-px bg-border border-t border-border font-mono">
                                {[16, 24, 32, 48].map(px => (
                                    <div key={px} className="flex flex-col items-center justify-center gap-1 h-20 bg-background text-foreground">
                                        <span className="block [&_svg]:w-full [&_svg]:h-full" style={{ width: px, height: px }} dangerouslySetInnerHTML={{ __html: preview }} />
                                        <span className="text-[9px] text-muted-foreground">{px}</span>
                                    </div>
                                ))}
                                <div className="flex flex-col items-center justify-center gap-1 h-20" style={{ background: "#037D5A", color: "#fff" }}>
                                    <span className="block w-6 h-6 [&_svg]:w-full [&_svg]:h-full" dangerouslySetInnerHTML={{ __html: preview }} />
                                    <span className="text-[9px] opacity-80">tint</span>
                                </div>
                            </div>
                        </div>

                        {/* ---------- [03] checks + output ---------- */}
                        <div className="flex flex-col lg:col-span-2 xl:col-span-1 border-b border-border">
                            <Label n="03">
                                checks
                                <span className="ml-auto normal-case tracking-normal">registry rules</span>
                            </Label>
                            <ul className="font-mono text-[11px] divide-y divide-border border-b border-border">
                                {(result?.checks ?? []).map(c => (
                                    <li key={c.id} className="flex items-center gap-3 px-4 h-9">
                                        <span className={`w-3 text-center font-bold ${MARK[c.level].cls}`}>{MARK[c.level].glyph}</span>
                                        <span className="w-20 shrink-0 text-foreground">{c.label}</span>
                                        <span className="truncate text-muted-foreground" title={c.note}>
                                            {c.note}
                                        </span>
                                    </li>
                                ))}
                            </ul>

                            {/* output file */}
                            <div className="dark flex-1 flex flex-col m-4 border border-code-border bg-code text-code-foreground font-mono min-h-0">
                                <div className="flex items-center gap-2 pl-3 pr-1 h-9 border-b border-code-border text-[10px] uppercase tracking-widest text-code-muted">
                                    <span className="normal-case tracking-normal text-code-foreground truncate">{target}</span>
                                    <span className="ml-auto">json</span>
                                    {json && <CopyButton text={json} label="Copy JSON" />}
                                </div>
                                <pre className="flex-1 p-3 max-h-48 overflow-auto text-[10.5px] leading-relaxed text-code-muted whitespace-pre-wrap break-all">{json || "// fix the checks above to build the file"}</pre>
                            </div>

                            <div className="flex flex-col gap-2 px-4 pb-4">
                                <button
                                    onClick={propose}
                                    disabled={!result?.ok}
                                    className="flex items-center justify-center gap-2 h-11 bg-foreground text-background font-mono text-xs uppercase tracking-widest font-bold cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                    open pull request ↗
                                </button>
                                <div className="grid grid-cols-2 gap-2 font-mono text-[11px] uppercase tracking-widest">
                                    <button onClick={download} disabled={!json} className="h-9 border border-border text-muted-foreground hover:text-foreground hover:bg-muted/40 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                                        download .json
                                    </button>
                                    <a
                                        href={requestIssueUrl(category, name, title)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center justify-center h-9 border border-border text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
                                    >
                                        request instead ↗
                                    </a>
                                </div>
                                <p className="font-mono text-[10px] leading-relaxed text-muted-foreground/70">
                                    On GitHub choose <span className="text-foreground">commit changes → create a new branch and start a pull request</span>. Maintainers commit straight to a branch; GitHub can&apos;t fork your own repo.
                                </p>
                                {notice && (
                                    <p role="status" className="font-mono text-[11px] text-warning leading-relaxed">
                                        {notice}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* how it ships */}
                    <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-border">
                        {STEPS.map(([t, text], i) => (
                            <li key={t} className="flex flex-col gap-1.5 px-4 py-4 bg-background">
                                <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                                    <span className="tabular-nums text-muted-foreground/60">{String(i + 1).padStart(2, "0")}</span> {t}
                                </span>
                                <span className="text-[12px] leading-relaxed text-muted-foreground">
                                    {i === 3 ? (
                                        <>
                                            Once merged, anyone can run <code className="font-mono text-foreground">pphat add icon {name || "<name>"}</code>.
                                        </>
                                    ) : (
                                        text
                                    )}
                                </span>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </section>
    );
}
