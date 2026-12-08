import React from "react";

const SKY = "#38bdf8";
const PIN_SPOTS = ["22%", "40%", "60%", "78%"];
const SIDES = ["left", "right", "top", "bottom"] as const;
const BOX = 300;
const C = BOX / 2;

const logoMask: React.CSSProperties = {
    WebkitMaskImage: "url(/logo-dark.png)",
    maskImage: "url(/logo-dark.png)",
    WebkitMaskSize: "contain",
    maskSize: "contain",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
    maskPosition: "center",
};

/**
 * The home hero's registry chip as a quiet backdrop: the same chip (pins, die grid,
 * logo, scan line) inside its dashed orbit rings with three sky satellites. Purely
 * decorative; on load it slides in from the right, growing from 40% to full size, and stays still under reduced motion.
 */
export function ChipBackdrop({ className = "" }: { className?: string }) {
    return (
        <div
            aria-hidden
            className={`pointer-events-none select-none animate-[chip-enter_1.4s_cubic-bezier(0.22,1,0.36,1)_0.3s_both] motion-reduce:animate-none ${className}`}
            style={{ width: BOX, height: BOX }}
        >
            <svg viewBox={`0 0 ${BOX} ${BOX}`} className="absolute inset-0 w-full h-full overflow-visible">
                <circle cx={C} cy={C} r="98" fill="none" className="stroke-border" strokeWidth="1" strokeDasharray="2 7" />
                <g className="origin-center [transform-box:fill-box] animate-[spin_40s_linear_infinite] motion-reduce:animate-none">
                    <circle cx={C} cy={C} r="126" fill="none" className="stroke-border" strokeWidth="1" strokeDasharray="60 18 4 18" />
                </g>
                <g className="origin-center [transform-box:fill-box] animate-[spin_24s_linear_infinite] motion-reduce:animate-none">
                    <circle cx={C} cy={C} r="98" fill="none" stroke="none" />
                    {[0, 1, 2].map(i => {
                        const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
                        return <circle key={i} cx={C + 98 * Math.cos(a)} cy={C + 98 * Math.sin(a)} r={i ? 2.75 : 4} fill={SKY} opacity={i ? 0.45 : 0.95} />;
                    })}
                </g>
                {/* short leads off the chip, like the home flow's in/out paths */}
                <path d={`M ${C - 98} ${C} H ${C - 70} M ${C + 70} ${C} H ${C + 98}`} className="stroke-border" strokeWidth="1.5" />
            </svg>

            {/* chip */}
            <div className="absolute left-1/2 top-1/2 w-28 h-28 -translate-x-1/2 -translate-y-1/2">
                <div className="absolute -inset-4 bg-foreground/5 blur-2xl" />
                {SIDES.map(side =>
                    PIN_SPOTS.map((at, i) => {
                        const vertical = side === "left" || side === "right";
                        return (
                            <span
                                key={`${side}-${i}`}
                                className="absolute bg-border"
                                style={
                                    vertical
                                        ? { top: at, width: 7, height: 2, marginTop: -1, [side]: -8 }
                                        : { left: at, width: 2, height: 7, marginLeft: -1, [side]: -8 }
                                }
                            />
                        );
                    })
                )}
                <div className="relative w-full h-full border border-border bg-card shadow-lg shadow-black/20 p-2.5">
                    <span className="absolute top-1.5 left-1.5 w-1 h-1 rounded-full bg-muted-foreground/50" />
                    <span className="absolute bottom-1 right-2 text-[7px] font-mono tracking-widest text-muted-foreground/50">R-01</span>
                    <div className="relative w-full h-full border border-border overflow-hidden flex flex-col items-center justify-center gap-1">
                        <span className="absolute inset-0 opacity-70 bg-[linear-gradient(hsl(var(--border)/0.5)_1px,transparent_1px),linear-gradient(90deg,hsl(var(--border)/0.5)_1px,transparent_1px)] bg-size-[8px_8px]" />
                        <span
                            className="absolute inset-x-0 top-0 h-1/3 animate-[scan-y_3.2s_linear_infinite] motion-reduce:hidden"
                            style={{ background: `linear-gradient(to bottom, transparent, color-mix(in srgb, ${SKY} 22%, transparent), transparent)` }}
                        />
                        <span className="relative block w-9 h-9 bg-linear-to-br from-primary via-primary to-sky-400" style={logoMask} />
                        <span className="relative text-[7px] font-mono font-bold tracking-[0.3em] text-muted-foreground">REGISTRY</span>
                    </div>
                </div>
                <div className="absolute left-1/2 -bottom-4 -translate-x-1/2 translate-y-full">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap border border-border bg-background/95 dark:bg-card px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-widest text-foreground">
                        <span className="w-1.5 h-1.5 animate-pulse motion-reduce:animate-none" style={{ backgroundColor: SKY }} />
                        SVG → TSX
                    </span>
                </div>
            </div>
        </div>
    );
}
