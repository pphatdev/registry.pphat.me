"use client";

import React, { useEffect, useRef } from "react";

/** Outline glyphs (24×24, stroke) drawn in the backdrop's muted ink. */
const GLYPHS: Record<string, React.ReactNode> = {
    cpu: (
        <>
            <rect x="6" y="6" width="12" height="12" />
            <rect x="9.5" y="9.5" width="5" height="5" />
            <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" />
        </>
    ),
    tty: (
        <>
            <rect x="2.5" y="4" width="19" height="16" />
            <path d="m6.5 9 3 3-3 3M12 15h5" />
        </>
    ),
    git: (
        <>
            <circle cx="6" cy="5" r="2" />
            <circle cx="6" cy="19" r="2" />
            <circle cx="18" cy="8" r="2" />
            <path d="M6 7v10M18 10c0 4-6 3-11 7" />
        </>
    ),
    db: (
        <>
            <ellipse cx="12" cy="5.5" rx="7.5" ry="2.5" />
            <path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5" />
        </>
    ),
    json: <path d="M8 3H7a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1M16 3h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-1" />,
    pkg: (
        <>
            <path d="m12 2.5 8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5z" />
            <path d="m3.5 7.25 8.5 4.75 8.5-4.75M12 12v9.5M7.75 4.9l8.5 4.75" />
        </>
    ),
    srv: (
        <>
            <rect x="3" y="3.5" width="18" height="7" />
            <rect x="3" y="13.5" width="18" height="7" />
            <path d="M7 7h.01M7 17h.01M11 7h6M11 17h6" />
        </>
    ),
    stack: <path d="m12 3 9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5" />,
    net: <path d="M2 20h.01M7 20v-4M12 20v-8M17 20V8M22 4v16" />,
    tsx: <path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16" />,
};

type Float = { g: keyof typeof GLYPHS; x: string; y: string; size: number; dur: number; delay: number; tilt: number };

/* Around the edges only, clear of the diagram in the middle. */
const FLOATS: Float[] = [
    { g: "cpu", x: "6%", y: "14%", size: 30, dur: 11, delay: 0, tilt: 4 },
    { g: "tty", x: "15%", y: "6%", size: 22, dur: 13, delay: -3, tilt: -3 },
    { g: "git", x: "10%", y: "44%", size: 24, dur: 12, delay: -6, tilt: 3 },
    { g: "db", x: "9%", y: "78%", size: 26, dur: 14, delay: -2, tilt: -4 },
    { g: "json", x: "24%", y: "90%", size: 20, dur: 10, delay: -5, tilt: 5 },
    { g: "pkg", x: "84%", y: "8%", size: 26, dur: 12, delay: -1, tilt: -3 },
    { g: "srv", x: "93%", y: "24%", size: 28, dur: 15, delay: -7, tilt: 3 },
    { g: "stack", x: "95%", y: "56%", size: 24, dur: 11, delay: -4, tilt: -5 },
    { g: "net", x: "88%", y: "84%", size: 22, dur: 13, delay: -8, tilt: 4 },
    { g: "tsx", x: "72%", y: "93%", size: 20, dur: 12, delay: -2.5, tilt: -3 },
];

/**
 * Scroll parallax per glyph: bigger glyphs read as nearer, so they rise faster
 * (depth 0.15–0.5 px per scrolled px), drift outward toward their own side,
 * turn a little, and the whole field fades as the hero scrolls away.
 */
const scrollStyle = (f: Float): React.CSSProperties => {
    const depth = 0.15 + ((f.size - 20) / 10) * 0.35;
    const side = parseFloat(f.x) < 50 ? -1 : 1;
    return {
        transform: `translate3d(calc(var(--sy, 0) * ${(side * depth * 0.35).toFixed(3)}px), calc(var(--sy, 0) * ${(-depth).toFixed(3)}px), 0) rotate(calc(var(--sy, 0) * ${(Math.sign(f.tilt) * 0.015).toFixed(3)}deg))`,
        opacity: "max(0, calc(1 - var(--sy, 0) * 0.0009))",
        willChange: "transform, opacity",
    };
};

/**
 * Faint technology icons drifting in the hero backdrop. Each sits in a small
 * bracketed frame with a mono label, bobs and tilts on its own timing, and
 * moves with the scroll (parallax). Still under reduced motion; hidden below `md`.
 * `skip` leaves out glyphs that would collide with a page's own backdrop pieces.
 */
export function FloatingGlyphs({ skip = [] }: { skip?: (keyof typeof GLYPHS)[] }) {
    const ref = useRef<HTMLDivElement>(null);

    // Writes the hero's scroll offset to --sy once per frame (no re-renders); stops past the hero.
    useEffect(() => {
        const el = ref.current;
        if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        let frame = 0;
        const update = () => {
            frame = 0;
            const limit = el.offsetHeight + 200;
            el.style.setProperty("--sy", String(Math.min(window.scrollY, limit)));
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", onScroll);
        };
    }, []);

    return (
        <div ref={ref} aria-hidden className="absolute inset-0 hidden md:block pointer-events-none select-none">
            {FLOATS.filter(f => !skip.includes(f.g)).map(f => (
                <div
                    key={f.g}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    style={{ left: f.x, top: f.y }}
                >
                    <div style={scrollStyle(f)}>
                        <div
                            className="flex flex-col items-center gap-1.5 animate-[glyph-drift_var(--dur)_ease-in-out_var(--delay)_infinite] motion-reduce:animate-none"
                            style={{ "--dur": `${f.dur}s`, "--delay": `${f.delay}s`, "--tilt": `${f.tilt}deg` } as React.CSSProperties}
                        >
                            <span className="relative flex items-center justify-center p-2 text-muted-foreground/30">
                                {/* corner ticks */}
                                <span className="absolute top-0 left-0 w-1.5 h-1.5 border-t border-l border-current" />
                                <span className="absolute top-0 right-0 w-1.5 h-1.5 border-t border-r border-current" />
                                <span className="absolute bottom-0 left-0 w-1.5 h-1.5 border-b border-l border-current" />
                                <span className="absolute bottom-0 right-0 w-1.5 h-1.5 border-b border-r border-current" />
                                <svg
                                    width={f.size}
                                    height={f.size}
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.25"
                                    strokeLinecap="square"
                                    strokeLinejoin="miter"
                                >
                                    {GLYPHS[f.g]}
                                </svg>
                            </span>
                            <span className="font-mono text-[8px] uppercase tracking-[0.2em] text-muted-foreground/25">{f.g}</span>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
