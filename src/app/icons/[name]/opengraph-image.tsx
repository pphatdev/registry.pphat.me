import { ImageResponse } from "next/og";
import { fitInk, getBrandColor, getIcon, getIconIndex, svgDataUri } from "@/lib/icons";

export const alt = "Icon preview from @pphatdev/registry";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamicParams = false;

export async function generateStaticParams() {
    return (await getIconIndex()).map(i => ({ name: i.name }));
}

const INK = "#e4e4e7";
const MUTED = "#71717a";
const LINE = "#27272a";

/** Dark spec card: the icon on a bracketed artboard beside its name and add command. */
export default async function Image({ params }: { params: Promise<{ name: string }> }) {
    const { name } = await params;
    const icon = await getIcon(name);
    const title = icon?.title ?? name;
    const ink = fitInk("#09090B", await getBrandColor(name)).ink;
    const bracket = (pos: Record<string, number>, sides: Record<string, string>) => (
        <div style={{ position: "absolute", width: 22, height: 22, ...pos, ...sides }} />
    );
    const b = `2px solid ${INK}`;

    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    background: "#09090b",
                    backgroundImage: `radial-gradient(${LINE} 1.5px, transparent 1.5px)`,
                    backgroundSize: "24px 24px",
                    color: INK,
                    fontFamily: "monospace",
                    padding: 64,
                }}
            >
                {/* artboard */}
                <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", width: 440, height: 502, border: `1px dashed ${MUTED}`, background: "#09090b" }}>
                    {bracket({ top: -8, left: -8 }, { borderTop: b, borderLeft: b })}
                    {bracket({ top: -8, right: -8 }, { borderTop: b, borderRight: b })}
                    {bracket({ bottom: -8, left: -8 }, { borderBottom: b, borderLeft: b })}
                    {bracket({ bottom: -8, right: -8 }, { borderBottom: b, borderRight: b })}
                    {icon?.svg ? (
                        <img src={svgDataUri(icon.svg, ink)} width={240} height={240} alt="" />
                    ) : null}
                </div>

                {/* spec */}
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, paddingLeft: 64 }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                        <div style={{ display: "flex", fontSize: 22, letterSpacing: 6, color: MUTED, textTransform: "uppercase" }}>
                            <span style={{ color: "#10b981", marginRight: 14 }}>{"//"}</span>
                            {icon?.category === "Brands" ? "brand icon" : "icon"}
                        </div>
                        <div style={{ display: "flex", fontSize: title.length > 16 ? 64 : 84, fontWeight: 800, lineHeight: 1.05, fontFamily: "sans-serif" }}>{title}</div>
                        <div style={{ display: "flex", fontSize: 26, color: MUTED }}>SVG · Next.js TSX · Nuxt Vue</div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                        <div style={{ display: "flex", alignItems: "center", height: 72, padding: "0 24px", border: `1px solid ${LINE}`, background: "#111113", fontSize: 28 }}>
                            <span style={{ color: MUTED, marginRight: 16 }}>$</span>
                            npx pphat add icon {name}
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, color: MUTED, letterSpacing: 3, textTransform: "uppercase" }}>
                            <span>registry.pphat.me/icons</span>
                            <span>MIT</span>
                        </div>
                    </div>
                </div>
            </div>
        ),
        size
    );
}
