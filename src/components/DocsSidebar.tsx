"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import CommandPalette from "./CommandPalette";
import { Brackets } from "./Brackets";
import { DOCS_CONFIG, FLAT_DOCS } from "@/config/docs";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Docs contents in the handbook style: a `$ find` search, then numbered
 * sections (01, 02…) with numbered entries (01.1, 01.2…). The current page gets
 * a green edge bar. Below `md` it folds into a "contents" toggle.
 */
export default function DocsSidebar() {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const current = FLAT_DOCS.find(d => d.href === pathname);

    return (
        <aside className="w-full md:w-60 shrink-0">
            <div className="md:sticky md:top-24 dock:top-8 flex flex-col gap-3 md:max-h-[calc(100svh-7rem)] dock:max-h-[calc(100svh-4rem)]">
                <CommandPalette />

                <div className="relative border border-border bg-card/40 font-mono flex flex-col min-h-0">
                    <Brackets size={8} inset={-1} />
                    <button
                        type="button"
                        onClick={() => setOpen(o => !o)}
                        aria-expanded={open}
                        className="flex items-center justify-between h-9 px-3 border-b border-border text-[10px] uppercase tracking-widest text-muted-foreground md:cursor-default"
                    >
                        <span>
                            <span className="text-foreground font-bold">contents</span>
                            <span className="md:hidden normal-case tracking-normal"> · {current?.title ?? "docs"}</span>
                        </span>
                        <span className="tabular-nums md:hidden">{open ? "−" : "+"}</span>
                        <span className="tabular-nums hidden md:inline">{FLAT_DOCS.length}</span>
                    </button>

                    <nav aria-label="Docs" className={`${open ? "flex" : "hidden"} md:flex flex-col py-2 overflow-y-auto [scrollbar-width:thin]`}>
                        {DOCS_CONFIG.map((group, g) => (
                            <div key={group.title} className="flex flex-col pb-2">
                                <h4 className="flex items-center gap-2 px-3 pt-2 pb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                                    <span className="text-muted-foreground/50 tabular-nums">{pad(g + 1)}</span>
                                    <span className="text-foreground font-bold truncate">{group.title}</span>
                                    <span className="flex-1 border-t border-dashed border-border" />
                                </h4>
                                {group.items.map((link, i) => {
                                    const active = pathname === link.href;
                                    return (
                                        <Link
                                            key={link.href}
                                            href={link.href}
                                            onClick={() => setOpen(false)}
                                            aria-current={active ? "page" : undefined}
                                            className={`relative flex items-center gap-2.5 h-8 px-3 text-xs transition-colors ${active ? "bg-muted/50 text-foreground font-bold" : "text-muted-foreground hover:text-foreground hover:bg-muted/30"}`}
                                        >
                                            {active && <span aria-hidden className="absolute left-0 inset-y-1 w-0.5 bg-primary" />}
                                            <span className={`text-[10px] tabular-nums ${active ? "text-primary" : "text-muted-foreground/50"}`}>
                                                {pad(g + 1)}.{i + 1}
                                            </span>
                                            <span className="truncate">{link.title}</span>
                                        </Link>
                                    );
                                })}
                            </div>
                        ))}
                    </nav>
                </div>
            </div>
        </aside>
    );
}
