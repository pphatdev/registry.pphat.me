import Link from "next/link";
import { SideRulers } from "./home/SideRulers";
import type { IconEntry } from "@/lib/icons";

/**
 * Server-rendered A–Z index of every icon, each linking to its own page. Gives
 * people a quick jump list and gives crawlers plain links to every icon page
 * (the interactive grid above renders on the client).
 */
export default function IconIndex({ icons }: { icons: IconEntry[] }) {
    if (!icons.length) return null;
    const groups = new Map<string, IconEntry[]>();
    for (const icon of icons) {
        const key = /[a-z]/.test(icon.name[0]) ? icon.name[0] : "#";
        groups.set(key, [...(groups.get(key) ?? []), icon]);
    }

    return (
        <section id="index" aria-labelledby="icon-index-title" className="relative py-16 sm:py-20 border-t border-border/60">
            <SideRulers />
            <div className="container mx-auto max-w-6xl px-4 sm:px-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                    <div className="flex flex-col gap-2">
                        <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                            <span className="text-primary">{"//"}</span> index
                        </span>
                        <h2 id="icon-index-title" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                            All {icons.length} icons, A–Z
                        </h2>
                    </div>
                    <nav aria-label="Jump to letter" className="flex flex-wrap gap-px bg-border border border-border font-mono text-[10px] uppercase">
                        {[...groups.keys()].map(k => (
                            <a key={k} href={`#index-${k}`} className="flex items-center justify-center w-7 h-7 bg-background text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors">
                                {k}
                            </a>
                        ))}
                    </nav>
                </div>

                <div className="columns-2 sm:columns-3 lg:columns-5 gap-8 font-mono text-xs">
                    {[...groups.entries()].map(([k, list]) => (
                        <div key={k} id={`index-${k}`} className="break-inside-avoid mb-6 scroll-mt-24">
                            <h3 className="flex items-center gap-2 mb-2 text-[10px] uppercase tracking-widest text-foreground font-bold">
                                {k}
                                <span className="flex-1 border-t border-dashed border-border" />
                                <span className="text-muted-foreground/60 font-normal tabular-nums">{list.length}</span>
                            </h3>
                            <ul className="flex flex-col">
                                {list.map(icon => (
                                    <li key={icon.name}>
                                        <Link href={`/icons/${icon.name}`} className="block py-0.5 truncate text-muted-foreground hover:text-foreground transition-colors">
                                            {icon.name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
