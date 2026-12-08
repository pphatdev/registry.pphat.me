"use client";

import React, { useEffect, useState } from "react";

type Heading = { id: string; text: string; level: 2 | 3 };

/**
 * "On this page": reads the article's h2/h3 (they carry ids), highlights the one
 * being read, and shows how far through the page you are.
 */
export default function DocsToc({ articleId }: { articleId: string }) {
    const [headings, setHeadings] = useState<Heading[]>([]);
    const [active, setActive] = useState<string | null>(null);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const article = document.getElementById(articleId);
        if (!article) return;
        const els = [...article.querySelectorAll<HTMLElement>("h2[id], h3[id]")];
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setHeadings(els.map(el => ({ id: el.id, text: el.textContent?.replace(/^#\s*/, "").trim() ?? "", level: el.tagName === "H2" ? 2 : 3 })));

        let frame = 0;
        const update = () => {
            frame = 0;
            const line = 120;
            let current: string | null = els[0]?.id ?? null;
            for (const el of els) if (el.getBoundingClientRect().top <= line) current = el.id;
            setActive(current);
            const rect = article.getBoundingClientRect();
            const span = rect.height - window.innerHeight;
            setProgress(span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 1);
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, [articleId]);

    if (!headings.length) return null;

    return (
        <nav aria-label="On this page" className="font-mono">
            <div className="flex items-center justify-between h-9 px-3 border-b border-border text-[10px] uppercase tracking-widest text-muted-foreground">
                <span className="text-foreground font-bold">on this page</span>
                <span className="tabular-nums">{Math.round(progress * 100)}%</span>
            </div>
            <span aria-hidden className="block h-px bg-border">
                <span className="block h-px bg-foreground/60 transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
            </span>
            <ol className="flex flex-col py-2">
                {headings.map((h, i) => {
                    const on = h.id === active;
                    return (
                        <li key={`${i}-${h.id}`}>
                            <a
                                href={`#${h.id}`}
                                aria-current={on ? "location" : undefined}
                                className={`relative block py-1 pr-3 text-[11px] leading-snug transition-colors ${h.level === 3 ? "pl-6" : "pl-3"} ${on ? "text-foreground font-bold" : "text-muted-foreground hover:text-foreground"}`}
                            >
                                {on && <span aria-hidden className="absolute left-0 inset-y-1 w-0.5 bg-primary" />}
                                {h.text}
                            </a>
                        </li>
                    );
                })}
            </ol>
            <a href="#top" className="flex items-center gap-2 h-9 px-3 border-t border-border text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors">
                back to top ↑
            </a>
        </nav>
    );
}
