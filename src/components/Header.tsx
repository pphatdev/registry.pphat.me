"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";
import { GithubIcon } from "./icons/github";
import { Brackets } from "./Brackets";

const links = [
    { label: "Home", href: "/", exact: true },
    { label: "Icon", href: "/icons" },
    { label: "Doc", href: "/docs" },
    { label: "Blog", href: "/blog" },
];

const GITHUB_URL = "https://github.com/pphatdev/registry";
const index = (i: number) => String(i + 1).padStart(2, "0");
/* Rail ⇄ bar morph runs in two steps: swing (rotate + top) and slide (left + translate). */
const EASE = "cubic-bezier(0.65,0,0.35,1)";
const SWING_MS = 450;
const SLIDE_MS = 500;
const swing = (delay: number) => `top ${SWING_MS}ms ${EASE} ${delay}ms, rotate ${SWING_MS}ms ${EASE} ${delay}ms`;
const slide = (delay: number) => `left ${SLIDE_MS}ms ${EASE} ${delay}ms, translate ${SLIDE_MS}ms ${EASE} ${delay}ms`;

/** True once the home hero's bottom edge has scrolled up past the top of the screen. */
function usePastHero(enabled: boolean) {
    const [past, setPast] = useState(false);
    useEffect(() => {
        if (!enabled) return;
        let frame = 0;
        const update = () => {
            frame = 0;
            const hero = document.getElementById("hero");
            setPast(hero ? hero.getBoundingClientRect().bottom <= 80 : false);
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, [enabled]);
    return enabled && past;
}

/** Layout width of the bar (unaffected by rotation), used to centre the rail vertically. */
function useWidth<T extends HTMLElement>() {
    const ref = useRef<T>(null);
    const [width, setWidth] = useState<number | null>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setWidth(el.offsetWidth));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    return [ref, width] as const;
}

/**
 * Follows `rail`, but flips only after a short fade so the icon group can switch
 * ends of the bar while invisible.
 */
function useRailLayout(rail: boolean) {
    const [layout, setLayout] = useState(rail);
    const [fading, setFading] = useState(false);
    useEffect(() => {
        if (layout === rail) {
            const t = setTimeout(() => setFading(false), 0);
            return () => clearTimeout(t);
        }
        const fadeOut = setTimeout(() => setFading(true), 0);
        const swap = setTimeout(() => {
            setLayout(rail);
            setFading(false);
        }, 160);
        return () => {
            clearTimeout(fadeOut);
            clearTimeout(swap);
        };
    }, [rail, layout]);
    return { rail: layout, fading };
}

/**
 * Navigation: one bar that morphs between two positions.
 *  - Top: horizontal, centred at the top of the screen (every page, every size).
 *  - Rail: on home, on wide, tall screens (`dock` variant: ≥82rem × ≥680px), while
 *    the hero is on screen. The same bar is rotated 90° counter-clockwise about its
 *    top-left corner and parked 24px from the left edge, vertically centred, so text
 *    reads bottom → top: Blog at the top, Home, then theme + GitHub at the bottom.
 *    In rail layout the icon group moves to the bar's start (it fades out while it
 *    switches ends), the indicator moves to the top edge (the rail's left edge),
 *    and the icons counter-rotate to stay upright.
 * Leaving the hero: (1) the rail swings up into a horizontal bar at the top-left,
 * then (2) slides right to the top centre. Returning plays it backwards.
 * Always dark (`dark` class) to match the hero.
 */
export default function Header() {
    const pathname = usePathname();
    const isHome = pathname === "/";
    const pastHero = usePastHero(isHome);
    const rail = isHome && !pastHero;
    const [navRef, navWidth] = useWidth<HTMLElement>();
    const layoutRail = useRailLayout(rail);
    const isActive = (l: (typeof links)[number]) => (l.exact ? pathname === l.href : pathname?.startsWith(l.href));

    /*
     * The pivot is the bar's top-left corner. Rotated -90° the bar stands up from there,
     * so the rail's bottom sits at the box's `top`.
     */
    const place = rail ? "dock:left-6 dock:top-[calc(50vh+var(--nav-w)/2)] dock:-rotate-90 dock:translate-x-0" : "";
    // Going to the rail: slide back to the corner, then swing down. Going to the top: swing up, then slide over.
    const transition = navWidth === null ? "none" : rail ? `${slide(0)}, ${swing(SLIDE_MS - 50)}` : `${swing(0)}, ${slide(SWING_MS - 70)}`;
    const swingDelay = rail ? SLIDE_MS - 50 : 0;
    const upright = rail ? "dock:rotate-90" : "";
    /* Rail layout (dock only): icons first, indicator on the top edge. Parts that move fade while they switch. */
    const swapFade = `transition-opacity duration-150 ${layoutRail.fading ? "dock:opacity-0" : ""}`;
    const groupOrder = layoutRail.rail ? "dock:-order-2" : "";
    const dividerOrder = layoutRail.rail ? "dock:-order-1" : "";
    const edge = layoutRail.rail ? "bottom-0 dock:top-0 dock:bottom-auto" : "bottom-0";
    const uprightStyle = { transition: navWidth === null ? "none" : `rotate ${SWING_MS}ms ${EASE} ${swingDelay}ms` };

    return (
        <header
            className={`fixed z-50 left-1/2 top-3 sm:top-4 -translate-x-1/2 origin-top-left motion-reduce:transition-none! ${place}`}
            style={{ transition, "--nav-w": `${navWidth ?? 420}px` } as React.CSSProperties}
        >
            <nav
                ref={navRef}
                aria-label="Main"
                className="dark relative h-12 flex items-stretch whitespace-nowrap bg-card/85 text-foreground border border-border backdrop-blur-xl shadow-lg shadow-black/30 font-mono"
            >
                <Brackets size={8} inset={-1} />

                {links.map((link, i) => {
                    const active = isActive(link);
                    return (
                        <Link
                            key={link.href}
                            href={link.href}
                            aria-current={active ? "page" : undefined}
                            className={`group relative inline-flex items-center gap-1.5 px-2.5 sm:px-4 text-[11px] font-bold uppercase tracking-widest transition-colors duration-200 ${active ? "text-foreground bg-muted/60" : "text-muted-foreground hover:text-foreground hover:bg-muted/30"}`}
                        >
                            <span className={`hidden sm:inline text-[9px] tabular-nums ${active ? "text-primary" : "text-muted-foreground/50"}`}>{index(i)}</span>
                            {link.label}
                            {/* bottom edge on the bar; top edge (= the rail's left edge) in rail layout */}
                            <span
                                aria-hidden
                                className={`absolute inset-x-2 ${edge} h-0.5 origin-left transition-[scale,opacity] duration-300 ${layoutRail.fading ? "dock:opacity-0" : ""} ${active ? "bg-primary scale-x-100" : "bg-muted-foreground/50 scale-x-0 group-hover:scale-x-100"}`}
                            />
                        </Link>
                    );
                })}

                <span className={`w-px my-3 bg-border ${dividerOrder} ${swapFade}`} aria-hidden />

                <div className={`flex items-center gap-0.5 px-1.5 ${groupOrder} ${swapFade}`}>
                    <span className={`flex motion-reduce:transition-none! ${upright}`} style={uprightStyle}>
                        <ThemeToggle className="w-8 h-8 text-muted-foreground hover:text-foreground hover:bg-muted/50" />
                    </span>
                    <span className={`flex motion-reduce:transition-none! ${upright}`} style={uprightStyle}>
                        <a
                            href={GITHUB_URL}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-center w-8 h-8 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                            title="GitHub"
                            aria-label="GitHub repository"
                        >
                            <GithubIcon width={15} height={15} />
                        </a>
                    </span>
                </div>
            </nav>
        </header>
    );
}
