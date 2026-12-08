"use client";

import React, { useEffect, useRef, useState } from "react";

const GAP = 24; // minor tick every 24px (same grid as the hero's TechField)
const MAJOR = GAP * 4; // major tick + label every 96px

const tick = (len: number, period: number) =>
    ({
        width: len,
        backgroundImage: `repeating-linear-gradient(to bottom, hsl(var(--muted-foreground) / 0.3) 0 1px, transparent 1px ${period}px)`,
    }) as React.CSSProperties;

/**
 * Numbered rulers down both side edges of a `relative` section, matching the
 * rulers drawn on the hero backdrop: a tick every 24px, a longer tick with a
 * 4-digit pixel label every 96px. Labels hide below `md` to keep clear of content.
 */
export function SideRulers() {
    const ref = useRef<HTMLDivElement>(null);
    const [height, setHeight] = useState(0);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const labels: number[] = [];
    for (let y = MAJOR; y < height - 20; y += MAJOR) labels.push(y);

    return (
        <div ref={ref} aria-hidden className="absolute inset-0 pointer-events-none select-none">
            <span className="absolute left-0 inset-y-0" style={tick(5, GAP)} />
            <span className="absolute left-0 inset-y-0" style={tick(10, MAJOR)} />
            <span className="absolute right-0 inset-y-0" style={tick(5, GAP)} />
            <span className="absolute right-0 inset-y-0" style={tick(10, MAJOR)} />
            {labels.map(y => {
                const label = String(y).padStart(4, "0");
                return (
                    <React.Fragment key={y}>
                        <span className="hidden md:block absolute left-3.5 -translate-y-1/2 font-mono text-[9px] leading-none text-muted-foreground/30 tabular-nums" style={{ top: y }}>
                            {label}
                        </span>
                        <span className="hidden md:block absolute right-3.5 -translate-y-1/2 font-mono text-[9px] leading-none text-muted-foreground/30 tabular-nums" style={{ top: y }}>
                            {label}
                        </span>
                    </React.Fragment>
                );
            })}
        </div>
    );
}
