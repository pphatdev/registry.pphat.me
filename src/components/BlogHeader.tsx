import React from "react";
import Link from "next/link";
import { Brackets } from "./Brackets";

type Crumb = { href?: string; label: string };

/** Blog page header: optional breadcrumb, `// label`, title, intro and an optional bracketed readout strip. */
export default function BlogHeader({
    label,
    title,
    intro,
    readouts,
    crumbs,
}: {
    label: string;
    title: string;
    intro: React.ReactNode;
    readouts?: [string, string][];
    crumbs?: Crumb[];
}) {
    return (
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-10">
            <div className="flex flex-col gap-3 max-w-2xl">
                {crumbs && (
                    <nav aria-label="Breadcrumb" className="font-mono text-[11px] text-muted-foreground">
                        <ol className="flex items-center gap-2">
                            {crumbs.map((c, i) => (
                                <React.Fragment key={c.label}>
                                    {i > 0 && <li aria-hidden className="text-muted-foreground/40">/</li>}
                                    <li>{c.href ? <Link href={c.href} className="hover:text-foreground transition-colors">{c.label}</Link> : <span className="text-foreground font-bold">{c.label}</span>}</li>
                                </React.Fragment>
                            ))}
                        </ol>
                    </nav>
                )}
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                    <span className="text-primary">{"//"}</span> {label}
                </span>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.08] text-foreground">{title}</h1>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{intro}</p>
            </div>
            {readouts && (
                <dl className="relative grid grid-cols-2 sm:grid-cols-4 shrink-0 border border-border bg-card/40 font-mono">
                    <Brackets size={8} inset={-1} />
                    {readouts.map(([k, v], i) => (
                        <div key={k} className={`flex flex-col gap-1 px-4 py-3 ${i % 2 ? "border-l border-border" : ""} ${i >= 2 ? "border-t sm:border-t-0 border-border" : ""} ${i === 2 ? "sm:border-l" : ""}`}>
                            <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">{k}</dt>
                            <dd className="text-base font-bold tabular-nums text-foreground whitespace-nowrap">{v}</dd>
                        </div>
                    ))}
                </dl>
            )}
        </header>
    );
}
