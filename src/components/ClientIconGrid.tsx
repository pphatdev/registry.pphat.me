"use client";

import React, { useState, useEffect, useRef } from "react";
import { startContribution } from "./IconContribute";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import CopyDrawer from "./CopyDrawer";
import { Brackets } from "./Brackets";
import { SideRulers } from "./home/SideRulers";
import { sanitizeSvg } from "@/lib/sanitize-svg";

const IconCard = React.memo(function IconCard({ icon, index, size, strokeWidth, color, onCopy }: { icon: { name: string; svgContent?: string; target?: string; category?: string; [key: string]: unknown }, index: number, size: number, strokeWidth: number, color: string, onCopy: (icon: { name: string; svgContent?: string; target?: string; [key: string]: unknown }) => void }) {
    const [svg, setSvg] = useState<string>("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (icon.svgContent) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setSvg(sanitizeSvg(icon.svgContent));
            setLoading(false);
            return;
        }

        if (icon.target) {
            fetch(`https://raw.githubusercontent.com/pphatdev/icons/main/${icon.target}`)
                .then(res => res.ok ? res.json() : Promise.reject())
                .then(data => {
                    setSvg(sanitizeSvg(data.files?.[0]?.content));
                    setLoading(false);
                })
                .catch(() => {
                    setLoading(false);
                });
        } else {
            setLoading(false);
        }
    }, [icon]);

    // Apply customizations directly to the raw SVG string for rendering
    const getCustomizedSvg = () => {
        if (!svg) return "";
        let customized = svg;
        if (customized.includes('width="')) {
            customized = customized.replace(/width="[^"]+"/, `width="${size}"`);
        } else {
            customized = customized.replace('<svg ', `<svg width="${size}" `);
        }
        if (customized.includes('height="')) {
            customized = customized.replace(/height="[^"]+"/, `height="${size}"`);
        } else {
            customized = customized.replace('<svg ', `<svg height="${size}" `);
        }
        if (customized.includes('stroke-width="')) {
            customized = customized.replace(/stroke-width="[^"]+"/, `stroke-width="${strokeWidth}"`);
        }
        return customized;
    };

    return (
        <button
            type="button"
            onClick={() => onCopy(icon)}
            title={`Get ${icon.name}`}
            className="group relative flex flex-col bg-background hover:bg-muted/40 focus-visible:bg-muted/40 outline-none transition-colors cursor-pointer text-left"
        >
            <span className="hidden group-hover:contents group-focus-visible:contents">
                <Brackets size={7} inset={4} color="hsl(var(--foreground) / 0.55)" />
            </span>
            <span className="flex items-center justify-between px-3 pt-2.5 font-mono text-[9px] tabular-nums text-muted-foreground/60">
                <span>{String(index + 1).padStart(3, "0")}</span>
                <span className="opacity-0 group-hover:opacity-100 transition-opacity">{size}px</span>
            </span>

            <span className="flex-1 min-h-28 flex items-center justify-center p-3" style={{ color }}>
                {loading ? (
                    <span className="w-6 h-6 bg-muted animate-pulse" />
                ) : (
                    <span className="flex items-center justify-center transition-transform duration-300 group-hover:scale-110" dangerouslySetInnerHTML={{ __html: getCustomizedSvg() }} />
                )}
            </span>

            <span className="flex items-center gap-2 px-3 h-8 border-t border-dashed border-border/70 font-mono text-[11px]">
                <span className="flex-1 min-w-0 truncate text-foreground/80 group-hover:text-foreground">{icon.name}</span>
                <span className="shrink-0 text-[9px] uppercase tracking-widest text-muted-foreground opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all">get →</span>
            </span>
        </button>
    );
}, (prevProps, nextProps) => {
    return (
        prevProps.icon.name === nextProps.icon.name &&
        prevProps.index === nextProps.index &&
        prevProps.size === nextProps.size &&
        prevProps.strokeWidth === nextProps.strokeWidth &&
        prevProps.color === nextProps.color
    );
});

const DEFAULT_COLOR = "#037d5a";
const COLOR_PRESETS = ["#037d5a", "#38bdf8", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#ffffff", "#000000"];

/** Hairline segmented preset buttons. */
function Segments({ values, active, onPick }: { values: number[]; active: number; onPick: (v: number) => void }) {
    return (
        <div className="flex border border-border">
            {values.map((v) => (
                <button
                    key={v}
                    onClick={() => onPick(v)}
                    aria-pressed={active === v}
                    className={`flex-1 h-7 border-l first:border-l-0 border-border text-[10px] tabular-nums transition-colors cursor-pointer ${
                        active === v ? "bg-foreground text-background font-bold" : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                    }`}
                >
                    {v}
                </button>
            ))}
        </div>
    );
}

export default function ClientIconGrid({
    icons,
    downloadCounts = {},
}: {
    icons: { name: string; svgContent?: string; target?: string; category?: string; [key: string]: unknown }[];
    downloadCounts?: Record<string, number>;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const initialSearch = searchParams.get("q") || "";
    const initialFilter = searchParams.get("filter") || "All";
    const [searchQuery, setSearchQuery] = useState(initialSearch);
    const [filter, setFilter] = useState(initialFilter);
    const [visibleCount, setVisibleCount] = useState(24);
    const loadMoreRef = useRef<HTMLDivElement>(null);

    // Global Customization States
    const initialSize = searchParams.get("size") ? parseInt(searchParams.get("size") as string) : 48;
    const initialStroke = searchParams.get("stroke") ? parseFloat(searchParams.get("stroke") as string) : 2;
    const initialColor = searchParams.get("color") || DEFAULT_COLOR;
    
    const [globalSize, setGlobalSize] = useState(initialSize);
    const [globalStrokeWidth, setGlobalStrokeWidth] = useState(initialStroke);
    const [globalColor, setGlobalColor] = useState(initialColor);

    // Hash sync observer
    const sectionRef = useRef<HTMLElement>(null);
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (typeof window === "undefined") return;
                const currentUrl = new URL(window.location.href);
                if (entries[0].isIntersecting) {
                    if (currentUrl.hash !== "#explore") {
                        currentUrl.hash = "explore";
                        window.history.replaceState(null, "", currentUrl.toString());
                    }
                } else {
                    if (currentUrl.hash === "#explore") {
                        currentUrl.hash = "";
                        window.history.replaceState(null, "", currentUrl.toString());
                    }
                }
            },
            { threshold: 0.1, rootMargin: "-100px 0px -100px 0px" }
        );

        const currentRef = sectionRef.current;
        if (currentRef) {
            observer.observe(currentRef);
        }

        return () => {
            if (currentRef) observer.unobserve(currentRef);
        };
    }, []);

    // Sync state changes to URL with debounce to prevent excessive rendering
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            const params = new URLSearchParams(searchParams.toString());
            
            if (globalSize !== 48) params.set("size", globalSize.toString());
            else params.delete("size");

            if (globalStrokeWidth !== 2) params.set("stroke", globalStrokeWidth.toString());
            else params.delete("stroke");

            if (globalColor !== DEFAULT_COLOR) params.set("color", globalColor);
            else params.delete("color");

            if (searchQuery) params.set("q", searchQuery);
            else params.delete("q");

            if (filter !== "All") params.set("filter", filter);
            else params.delete("filter");

            const hash = typeof window !== "undefined" ? window.location.hash : "";
            router.replace(`${pathname}?${params.toString()}${hash}`, { scroll: false });
        }, 400); // 400ms debounce
        
        return () => clearTimeout(timeoutId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [globalSize, globalStrokeWidth, globalColor, searchQuery, filter]);

    // Drawer State
    const [selectedIconForCopy, setSelectedIconForCopy] = useState<{ name: string; svgContent?: string; target?: string; [key: string]: unknown } | null>(null);

    const filteredIcons = icons.filter((icon) => {
        const name = typeof icon.name === "string" ? icon.name : "";
        const matchesSearch = name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesFilter = filter === "All" || icon.category === filter;
        return matchesSearch && matchesFilter;
    });

    const displayedIcons = filteredIcons.slice(0, visibleCount);

    // Reset visible count when search or filter changes
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setVisibleCount(24);
    }, [searchQuery, filter]);

    // Infinite scroll observer
    useEffect(() => {
        if (visibleCount >= filteredIcons.length) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    setVisibleCount((prev) => Math.min(prev + 24, filteredIcons.length));
                }
            },
            { rootMargin: "400px" }
        );

        const currentRef = loadMoreRef.current;
        if (currentRef) {
            observer.observe(currentRef);
        }

        return () => {
            if (currentRef) {
                observer.unobserve(currentRef);
            }
        };
    }, [visibleCount, filteredIcons.length]);

    const categories = [
        { id: "All", label: "All", count: icons.length },
        { id: "Brands", label: "Brands", count: icons.filter(i => i.category === "Brands").length },
        { id: "Regular", label: "Regular", count: icons.filter(i => i.category === "Regular").length },
    ];

    const resetAll = () => {
        setGlobalSize(48);
        setGlobalStrokeWidth(2);
        setGlobalColor(DEFAULT_COLOR);
    };

    const handleIconClick = (icon: { name: string; svgContent?: string; target?: string; [key: string]: unknown }) => {
        setSelectedIconForCopy(icon);
    };

    return (
        <>
            <CopyDrawer
                isOpen={!!selectedIconForCopy}
                onClose={() => setSelectedIconForCopy(null)}
                icon={selectedIconForCopy}
                size={globalSize}
                strokeWidth={globalStrokeWidth}
                color={globalColor}
                downloadCount={selectedIconForCopy ? downloadCounts[selectedIconForCopy.name as string] : undefined}
            />


            <section id="explore" className="relative py-20 sm:py-24 border-b border-border/60" ref={sectionRef}>
                <SideRulers />
                <SideRulers edges="top" />
                <div className="container mx-auto max-w-6xl px-4 sm:px-6">
                    {/* Header */}
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-10">
                        <div className="flex flex-col gap-3 max-w-xl">
                            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                                <span className="text-primary">{"//"}</span> library
                            </span>
                            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1] text-foreground">Browse the library</h2>
                            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                                Tune size, stroke and color once and every icon follows. Pick one to get its code.
                            </p>
                        </div>
                        <dl className="relative grid grid-cols-3 border border-border bg-card/40 font-mono shrink-0">
                            <Brackets size={8} inset={-1} />
                            {categories.map((c, i) => (
                                <div key={c.id} className={`flex flex-col gap-1 px-5 py-3 ${i ? "border-l border-border" : ""}`}>
                                    <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">{c.id === "All" ? "total" : c.label}</dt>
                                    <dd className="text-lg font-bold tabular-nums text-foreground">{c.count}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>

                </div>

                {/* Workbench: full width, like the home playground */}
                <div className="px-4 sm:px-6 dock:px-24">
                    <div className="relative border border-border bg-card/40">
                        <Brackets size={12} inset={-1} />

                        {/* Toolbar: find + category */}
                        <div className="sticky top-20 dock:top-0 z-20 flex flex-col sm:flex-row sm:items-stretch border-b border-border bg-background/90 backdrop-blur-xl font-mono">
                            <label className="flex flex-1 items-center gap-3 h-12 px-4 text-sm">
                                <span className="text-muted-foreground select-none">$ find</span>
                                <input
                                    type="text"
                                    placeholder="icon name…"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    aria-label="Search icons by name"
                                    className="flex-1 min-w-0 bg-transparent outline-none text-foreground placeholder:text-muted-foreground/50"
                                />
                                {searchQuery && (
                                    <button onClick={() => setSearchQuery("")} className="text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground cursor-pointer">
                                        clear
                                    </button>
                                )}
                                <span className="text-[10px] uppercase tracking-widest text-muted-foreground tabular-nums whitespace-nowrap">
                                    {filteredIcons.length} match{filteredIcons.length === 1 ? "" : "es"}
                                </span>
                            </label>
                            <div className="flex border-t sm:border-t-0 border-border">
                                {categories.map((c) => (
                                    <button
                                        key={c.id}
                                        onClick={() => setFilter(c.id)}
                                        aria-pressed={filter === c.id}
                                        className={`flex-1 sm:flex-none flex items-center justify-center gap-2 h-12 px-4 border-l first:border-l-0 sm:first:border-l border-border text-[11px] uppercase tracking-widest transition-colors cursor-pointer ${
                                            filter === c.id ? "bg-foreground text-background font-bold" : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                                        }`}
                                    >
                                        {c.label}
                                        <span className={`tabular-nums text-[10px] ${filter === c.id ? "opacity-70" : "opacity-60"}`}>{c.count}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-[16rem_minmax(0,1fr)]">
                            {/* Controls */}
                            <aside className="border-b lg:border-b-0 lg:border-r border-border font-mono">
                                <div className="lg:sticky lg:top-32 dock:top-12 flex flex-col">
                                    <div className="flex items-center justify-between h-10 px-4 border-b border-dashed border-border text-[10px] uppercase tracking-widest text-muted-foreground">
                                        <span className="text-foreground font-bold">controls</span>
                                        <button onClick={resetAll} className="hover:text-foreground transition-colors cursor-pointer">reset</button>
                                    </div>

                                    {/* size */}
                                    <div className="flex flex-col gap-2.5 p-4 border-b border-border">
                                        <div className="flex items-center justify-between text-[10px] uppercase tracking-widest">
                                            <label htmlFor="global-size" className="text-muted-foreground">size</label>
                                            <span className="text-foreground font-bold tabular-nums">{globalSize}px</span>
                                        </div>
                                        <input id="global-size" type="range" min="16" max="96" step="4" value={globalSize} onChange={(e) => setGlobalSize(Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                                        <Segments values={[24, 32, 48, 64]} active={globalSize} onPick={setGlobalSize} />
                                    </div>

                                    {/* stroke (regular icons only) */}
                                    {filter !== "Brands" && (
                                        <div className="flex flex-col gap-2.5 p-4 border-b border-border">
                                            <div className="flex items-center justify-between text-[10px] uppercase tracking-widest">
                                                <label htmlFor="global-stroke" className="text-muted-foreground">stroke</label>
                                                <span className="text-foreground font-bold tabular-nums">{globalStrokeWidth}px</span>
                                            </div>
                                            <input id="global-stroke" type="range" min="0.5" max="3" step="0.25" value={globalStrokeWidth} onChange={(e) => setGlobalStrokeWidth(Number(e.target.value))} className="w-full accent-primary cursor-pointer" />
                                            <Segments values={[1, 1.5, 2, 2.5, 3]} active={globalStrokeWidth} onPick={setGlobalStrokeWidth} />
                                        </div>
                                    )}

                                    {/* color */}
                                    <div className="flex flex-col gap-2.5 p-4">
                                        <div className="flex items-center justify-between text-[10px] uppercase tracking-widest">
                                            <label htmlFor="global-color-hex" className="text-muted-foreground">color</label>
                                            <span className="text-foreground font-bold">{globalColor.toUpperCase()}</span>
                                        </div>
                                        <div className="flex items-stretch h-8 border border-border">
                                            <span className="relative w-8 shrink-0 overflow-hidden border-r border-border" style={{ backgroundColor: globalColor }}>
                                                <input type="color" aria-label="Pick color" value={globalColor} onChange={(e) => setGlobalColor(e.target.value)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                                            </span>
                                            <input
                                                id="global-color-hex"
                                                type="text"
                                                value={globalColor}
                                                onChange={(e) => setGlobalColor(e.target.value)}
                                                className="flex-1 min-w-0 px-2.5 bg-transparent outline-none text-xs uppercase text-foreground"
                                            />
                                        </div>
                                        <div className="grid grid-cols-8 gap-px bg-border border border-border">
                                            {COLOR_PRESETS.map((preset) => {
                                                const on = globalColor.toLowerCase() === preset;
                                                return (
                                                    <button
                                                        key={preset}
                                                        onClick={() => setGlobalColor(preset)}
                                                        title={preset}
                                                        aria-label={`Color ${preset}`}
                                                        aria-pressed={on}
                                                        className="relative aspect-square cursor-pointer"
                                                        style={{ backgroundColor: preset }}
                                                    >
                                                        {on && <span className="absolute inset-1 border border-background mix-blend-difference" />}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </aside>

                            {/* Grid */}
                            <div className="min-w-0 flex flex-col">
                                {filteredIcons.length > 0 ? (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 min-[112rem]:grid-cols-8 gap-px bg-border border-b border-border">
                                        {displayedIcons.map((icon, index) => (
                                            <IconCard
                                                key={`${icon.name}-${index}`}
                                                icon={icon}
                                                index={index}
                                                size={globalSize}
                                                strokeWidth={globalStrokeWidth}
                                                color={globalColor}
                                                onCopy={handleIconClick}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex-1 flex flex-col items-center justify-center gap-3 py-20 px-4 text-center font-mono border-b border-border">
                                        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">0 matches</span>
                                        <p className="text-sm text-foreground">
                                            {searchQuery ? <>Nothing named &ldquo;{searchQuery}&rdquo;.</> : "Loading the library…"}
                                        </p>
                                        {searchQuery && (
                                            <div className="flex flex-wrap justify-center gap-2">
                                                <button onClick={() => setSearchQuery("")} className="h-8 px-4 border border-border text-[11px] uppercase tracking-widest text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer">
                                                    clear search
                                                </button>
                                                <button onClick={() => startContribution(searchQuery)} className="h-8 px-4 bg-foreground text-background text-[11px] uppercase tracking-widest font-bold hover:opacity-90 transition-opacity cursor-pointer">
                                                    not here? add it +
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Status strip + infinite-scroll trigger */}
                                <div ref={loadMoreRef} className="mt-auto flex items-center gap-3 h-10 px-4 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                                    <span className="tabular-nums">
                                        showing {displayedIcons.length} / {filteredIcons.length}
                                    </span>
                                    <span className="flex-1 h-px bg-border relative overflow-hidden">
                                        <span className="absolute inset-y-0 left-0 bg-foreground/50 transition-[width] duration-500" style={{ width: `${filteredIcons.length ? (displayedIcons.length / filteredIcons.length) * 100 : 0}%` }} />
                                    </span>
                                    {filteredIcons.length > visibleCount ? (
                                        <button onClick={() => setVisibleCount((prev) => Math.min(prev + 24, filteredIcons.length))} className="hover:text-foreground transition-colors cursor-pointer">
                                            load more ↓
                                        </button>
                                    ) : (
                                        <span>end</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
