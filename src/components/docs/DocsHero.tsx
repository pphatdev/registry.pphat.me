import fs from "fs";
import path from "path";
import Link from "next/link";
import { Brackets } from "@/components/Brackets";
import { DOCS_CONFIG, FLAT_DOCS } from "@/config/docs";
import registryPkg from "@pphatdev/registry/package.json";
import InstallSwitch from "./InstallSwitch";

/** Total reading time of every docs page (≈200 words a minute). */
function totalMinutes(): number {
    let words = 0;
    for (const doc of FLAT_DOCS) {
        const file = path.join(process.cwd(), "content", "docs", `${doc.slug}.mdx`);
        if (!fs.existsSync(file)) continue;
        words += fs.readFileSync(file, "utf8").replace(/<[^>]+>|```[\s\S]*?```/g, " ").split(/\s+/).filter(Boolean).length;
    }
    return Math.max(1, Math.round(words / 200));
}

/**
 * Docs landing hero (only on /docs): a spec sheet with the label, title,
 * readouts, quickstart command and entry links.
 */
export default function DocsHero() {
    const readouts: [string, string][] = [
        ["sections", String(DOCS_CONFIG.length)],
        ["pages", String(FLAT_DOCS.length)],
        ["read", `${totalMinutes()} min`],
        ["version", `v${registryPkg.version}`],
    ];

    return (
        <section className="relative mb-14 pb-12 border-b border-dashed border-border">
            <div className="max-w-7xl">
                {/* ---------- spec sheet ---------- */}
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-3">
                        <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                            <span className="text-primary">{"//"}</span> manual <span className="text-muted-foreground/50">· v{registryPkg.version}</span>
                        </span>
                        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.08] text-foreground">
                            Documentation
                        </h1>
                        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl">
                            Everything the <code className="px-1.5 py-0.5 border border-border bg-muted/50 font-mono text-[0.85em] text-foreground">pphat</code> CLI does: set it up once, then pull icons, components and AI agent skills into any Next.js or Nuxt project.
                        </p>
                    </div>

                    <dl className="relative grid grid-cols-2 sm:grid-cols-4 border border-border bg-card/40 font-mono">
                        <Brackets size={8} inset={-1} />
                        {readouts.map(([k, v], i) => (
                            <div key={k} className={`flex flex-col gap-1 px-4 py-3 ${i % 2 ? "border-l border-border" : ""} ${i >= 2 ? "border-t sm:border-t-0 border-border" : ""} ${i === 2 ? "sm:border-l" : ""}`}>
                                <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">{k}</dt>
                                <dd className="text-lg font-bold tabular-nums text-foreground">{v}</dd>
                            </div>
                        ))}
                    </dl>

                    <InstallSwitch />

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs">
                        <Link href="/docs/installation" className="group inline-flex items-center gap-2 text-foreground font-bold">
                            <span className="w-6 h-px bg-primary" />
                            start with installation
                            <span className="transition-transform group-hover:translate-x-0.5">→</span>
                        </Link>
                        <Link href="/docs/commands" className="text-muted-foreground hover:text-foreground transition-colors">
                            cli reference →
                        </Link>
                    </div>
                </div>

            </div>
        </section>
    );
}
