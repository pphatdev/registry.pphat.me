import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Brackets } from "@/components/Brackets";
import { SideRulers } from "@/components/home/SideRulers";
import { CopyButton, CopyCommand } from "@/components/CopyCommand";
import { highlight } from "@/lib/highlight";
import { ICON_MIN_CONTRAST, SITE_URL, fitInk, getBrandColor, getIcon, getIconIndex, getNeighbours, svgDataUri, toPascalCase } from "@/lib/icons";

export const dynamicParams = false;

export async function generateStaticParams() {
    return (await getIconIndex()).map(i => ({ name: i.name }));
}

type Props = { params: Promise<{ name: string }> };

const kindLabel = (category: string) => (category === "Brands" ? "brand logo" : "icon");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { name } = await params;
    const icon = await getIcon(name);
    if (!icon) return {};
    const title = `${icon.title} icon: SVG, React & Vue`;
    const brand = await getBrandColor(name);
    const description = `Free ${icon.title} ${kindLabel(icon.category)} as SVG${brand ? ` (brand color ${brand})` : ""}. Add it to Next.js as a TSX component, to Nuxt as a Vue component, or as raw SVG with one command: npx pphat add icon ${name}. MIT licensed.`;
    const url = `/icons/${name}`;
    return {
        title,
        description,
        keywords: [`${icon.title} icon`, `${icon.title} svg`, `${icon.title} logo`, `${name} icon react`, `${name} icon vue`, "svg icon", "nextjs icon", "nuxt icon", icon.category.toLowerCase()],
        alternates: { canonical: url },
        openGraph: { type: "website", url, title: `${icon.title} icon | @pphatdev/registry`, description, siteName: "pphatdev registry" },
        twitter: { card: "summary_large_image", title: `${icon.title} icon | @pphatdev/registry`, description, creator: "@pphatdev" },
    };
}

const SIZES = [16, 24, 32, 48, 64];

/** Neutral backgrounds for the surface row; a fourth cell is the brand color itself. */
const SURFACES = [
    { name: "light", hex: "#FAFAFA", solid: false },
    { name: "gray", hex: "#D4D4D8", solid: false },
    { name: "slate", hex: "#3F3F46", solid: false },
];
/** The stage's dark background (zinc-950), used to fit the main preview's ink. */
const STAGE_BG = "#09090B";

export default async function IconPage({ params }: Props) {
    const { name } = await params;
    const icon = await getIcon(name);
    if (!icon || !icon.svg) notFound();

    const related = await getNeighbours(name, 12);
    const relatedIcons = await Promise.all(related.map(r => getIcon(r.name)));
    const brand = await getBrandColor(name);
    // Every preview uses the ink that fits its background: the brand color when it clears 3:1, else mono.
    const stageFit = fitInk(STAGE_BG, brand);
    const onStage = svgDataUri(icon.svg, stageFit.ink);
    const surfaces = [
        ...SURFACES,
        brand ? { name: "brand", hex: brand, solid: true } : { name: "registry", hex: "#037D5A", solid: true },
    ].map(sf => {
        const fit = sf.solid ? fitInk(sf.hex, null) : fitInk(sf.hex, brand);
        const labelInk = fitInk(sf.hex, null).ink;
        return { ...sf, ...fit, labelInk };
    });
    const component = `${toPascalCase(name)}Icon`;
    const pageUrl = `${SITE_URL}/icons/${name}`;

    const usage = [
        { file: "page.tsx", tag: "next.js", code: `import { ${component} } from "@/components/icons/${name}";\n\nexport default function Page() {\n    return <${component} width={24} height={24} />;\n}` },
        { file: "App.vue", tag: "nuxt", code: `<script setup>\nimport ${component} from "@/components/icons/${name}.vue";\n</script>\n\n<template>\n    <${component} />\n</template>` },
        { file: "index.html", tag: "html", code: `<img src="/icons/${name}.svg" alt="${icon.title}" width="24" height="24" />` },
    ];

    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BreadcrumbList",
                itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Registry", item: SITE_URL },
                    { "@type": "ListItem", position: 2, name: "Icons", item: `${SITE_URL}/icons` },
                    { "@type": "ListItem", position: 3, name: icon.title, item: pageUrl },
                ],
            },
            {
                "@type": "ImageObject",
                "@id": `${pageUrl}#icon`,
                name: `${icon.title} icon`,
                description: `${icon.title} ${kindLabel(icon.category)} in SVG format from @pphatdev/registry.`,
                encodingFormat: "image/svg+xml",
                url: pageUrl,
                contentUrl: `${SITE_URL}/icons/${name}/opengraph-image`,
                license: "https://opensource.org/licenses/MIT",
                acquireLicensePage: `${SITE_URL}/docs`,
                creditText: "@pphatdev/registry",
                creator: { "@type": "Person", name: "Sophat LEAT (PPhat)", url: "https://pphat.me" },
                copyrightNotice: icon.category === "Brands" ? `${icon.title} is a trademark of its respective owner.` : undefined,
                keywords: [icon.title, name, icon.category, "svg", "icon"].join(", "),
            },
        ],
    };

    return (
        <main className="flex-1 relative flex flex-col">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

            <section className="isolate relative pt-10 sm:pt-14 pb-14 sm:pb-20 border-b border-border/60 overflow-hidden">
                <SideRulers />
                <SideRulers edges="bottom" />
                <div className="container mx-auto max-w-6xl px-4 sm:px-6">
                    {/* breadcrumb */}
                    <nav aria-label="Breadcrumb" className="mb-8 font-mono text-[11px] text-muted-foreground">
                        <ol className="flex flex-wrap items-center gap-2">
                            <li><Link href="/" className="hover:text-foreground transition-colors">registry</Link></li>
                            <li aria-hidden className="text-muted-foreground/40">/</li>
                            <li><Link href="/icons" className="hover:text-foreground transition-colors">icons</Link></li>
                            <li aria-hidden className="text-muted-foreground/40">/</li>
                            <li>
                                <Link href={`/icons?filter=${icon.category}#explore`} className="hover:text-foreground transition-colors">{icon.category.toLowerCase()}</Link>
                            </li>
                            <li aria-hidden className="text-muted-foreground/40">/</li>
                            <li>
                                <Link href={`/icons/${name}`} aria-current="page" className="text-foreground font-bold hover:underline underline-offset-4">{name}</Link>
                            </li>
                        </ol>
                    </nav>

                    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)] gap-10 lg:gap-14 items-start">
                        {/* ---------- stage ---------- */}
                        <figure className="relative border border-border">
                            <Brackets size={12} inset={-1} />
                            <div className="dark bg-background text-foreground">
                                <div className="flex items-center justify-between h-9 px-3 border-b border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                                    <span><span className="text-primary">{"//"}</span> <span className="text-foreground font-bold">stage</span> / {name}.svg</span>
                                    <span className="tabular-nums">viewBox <span className="text-primary">{icon.viewBox}</span></span>
                                </div>
                                <div className="relative aspect-4/3 flex items-center justify-center overflow-hidden bg-[radial-gradient(hsl(var(--border))_1px,transparent_1px)] bg-size-[16px_16px] bg-center">
                                    <span aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-primary/20" />
                                    <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-primary/20" />
                                    <div className="relative p-8 border border-dashed border-primary/50 bg-background/70">
                                        <Brackets size={8} inset={-4} color="hsl(var(--primary))" />
                                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-1.5 bg-background font-mono text-[10px] tabular-nums text-primary whitespace-nowrap">128 × 128</span>
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={onStage} alt={`${icon.title} icon`} width={128} height={128} className="block w-32 h-32" />
                                    </div>
                                </div>
                                {/* real sizes: label pinned to the bottom so every icon sits dead centre */}
                                <div className="grid grid-cols-5 border-t border-border">
                                    {SIZES.map((s, i) => (
                                        <div key={s} className={`relative flex items-center justify-center h-28 ${i ? "border-l border-border" : ""}`}>
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src={onStage} alt="" aria-hidden width={s} height={s} style={{ width: s, height: s }} />
                                            <span className="absolute bottom-2 inset-x-0 text-center font-mono text-[9px] text-muted-foreground tabular-nums">{s}px</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* surfaces: each background as a palette card, ink fitted to ≥ 3:1 */}
                            <div className="dark bg-background text-foreground border-t border-border font-mono">
                                <div className="flex items-center justify-between h-8 px-3 border-b border-border text-[10px] uppercase tracking-widest text-muted-foreground">
                                    <span><span className="text-foreground font-bold">surfaces</span> / fitted ink</span>
                                    <span>min {ICON_MIN_CONTRAST}:1 · wcag</span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4">
                                    {surfaces.map((sf, i) => {
                                        const pass = sf.ratio >= ICON_MIN_CONTRAST;
                                        return (
                                            <div
                                                key={sf.name}
                                                title={`${sf.brand ? "Brand color" : "Mono"} ink on ${sf.hex}: ${sf.ratio.toFixed(1)}:1 contrast`}
                                                className={`flex flex-col ${i % 2 ? "border-l border-border" : ""} ${i === 2 ? "sm:border-l" : ""} ${i >= 2 ? "border-t sm:border-t-0 border-border" : ""}`}
                                            >
                                                <div className="relative flex items-center justify-center h-28" style={{ backgroundColor: sf.hex }}>
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img src={svgDataUri(icon.svg, sf.ink)} alt="" aria-hidden width={44} height={44} className="w-11 h-11" />
                                                    <span className="absolute top-2 left-2.5 text-[9px] uppercase tracking-widest opacity-60" style={{ color: sf.labelInk }}>{sf.name}</span>
                                                </div>
                                                <div className="flex flex-col gap-1.5 px-3 py-2.5 border-t border-border">
                                                    <span className="text-[11px] font-bold tabular-nums text-foreground">{sf.hex}</span>
                                                    <span className="flex items-center gap-2 text-[9px] uppercase tracking-widest text-muted-foreground">
                                                        <span aria-hidden className="w-2.5 h-2.5 shrink-0 border border-border" style={{ backgroundColor: sf.ink }} />
                                                        {sf.brand ? "brand" : "mono"}
                                                        <span className={`ml-auto tabular-nums normal-case tracking-normal ${pass ? "text-primary" : "text-destructive"}`}>
                                                            {sf.ratio.toFixed(1)}:1 {pass ? "✓" : "✕"}
                                                        </span>
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                            <figcaption className="sr-only">{icon.title} icon preview at sizes 16 to 64 pixels, on dark, light, gray, slate and brand-green backgrounds.</figcaption>
                        </figure>

                        {/* ---------- spec sheet ---------- */}
                        <div className="flex flex-col gap-6">
                            <div className="flex flex-col gap-3">
                                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                                    <span className="text-primary">{"//"}</span> {kindLabel(icon.category)}
                                </span>
                                <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.08] text-foreground">{icon.title} icon</h1>
                                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                                    The {icon.title} {kindLabel(icon.category)} as a clean SVG. Pull it into your project with one command as a Next.js TSX component, a Nuxt Vue component or a raw SVG file.
                                    {icon.category === "Brands" && " Brand logos are trademarks of their respective owners."}
                                </p>
                            </div>

                            <dl className="relative grid grid-cols-2 sm:grid-cols-4 border border-border bg-card/40 font-mono">
                                <Brackets size={8} inset={-1} />
                                {[
                                    ["name", name],
                                    ["set", icon.category.toLowerCase()],
                                    ["color", brand ?? "mono"],
                                    ["license", "MIT"],
                                ].map(([k, v], i) => (
                                    <div key={k} className={`flex flex-col gap-1 px-4 py-3 min-w-0 ${i % 2 ? "border-l border-border" : ""} ${i >= 2 ? "border-t sm:border-t-0 border-border" : ""} ${i === 2 ? "sm:border-l" : ""}`}>
                                        <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">{k}</dt>
                                        <dd className="flex items-center gap-1.5 text-sm font-bold text-foreground truncate">
                                            {k === "color" && brand && <span aria-hidden className="w-3 h-3 shrink-0 border border-border" style={{ backgroundColor: brand }} />}
                                            {v}
                                        </dd>
                                    </div>
                                ))}
                            </dl>

                            <div className="flex flex-col gap-2">
                                <h2 className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                                    <span className="text-muted-foreground/50">01</span>
                                    <span className="text-foreground font-bold">install</span>
                                    <span className="flex-1 border-t border-dashed border-border" />
                                </h2>
                                <CopyCommand command={`npx pphat add icon ${name}`} tag="config" />
                                <CopyCommand command={`npx pphat add icon ${name} -f nextjs`} tag="tsx" />
                                <CopyCommand command={`npx pphat add icon ${name} -f nuxtjs`} tag="vue" />
                                <CopyCommand command={`npx pphat add icon ${name} -f svg`} tag="svg" />
                            </div>

                            <div className="flex flex-wrap items-stretch gap-2 font-mono text-[11px] uppercase tracking-widest">
                                <a
                                    href={svgDataUri(icon.svg, "currentColor")}
                                    download={`${name}.svg`}
                                    className="group flex items-center gap-2 h-10 px-4 bg-foreground text-background font-bold hover:bg-foreground/90 transition-colors"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" aria-hidden className="transition-transform group-hover:translate-y-0.5"><path d="M21 15v6H3v-6" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></svg>
                                    download .svg
                                </a>
                                <Link
                                    href={`/icons?q=${encodeURIComponent(name)}#explore`}
                                    className="flex items-center gap-2 h-10 px-4 border border-border text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
                                >
                                    customize in studio →
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ---------- source + usage ---------- */}
            <section className="relative py-16 sm:py-20 border-b border-border/60">
                <SideRulers />
                <div className="container mx-auto max-w-6xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-10">
                    <div className="flex flex-col gap-3 min-w-0">
                        <h2 className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                            <span className="text-muted-foreground/50">02</span>
                            <span className="text-foreground font-bold">source</span>
                            <span className="flex-1 border-t border-dashed border-border" />
                        </h2>
                        <CodeBlock file={`${name}.svg`} tag="svg" code={icon.svg} tall />
                    </div>
                    <div className="flex flex-col gap-3 min-w-0">
                        <h2 className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                            <span className="text-muted-foreground/50">03</span>
                            <span className="text-foreground font-bold">usage</span>
                            <span className="flex-1 border-t border-dashed border-border" />
                        </h2>
                        {usage.map(u => (
                            <CodeBlock key={u.file} file={u.file} tag={u.tag} code={u.code} />
                        ))}
                    </div>
                </div>
            </section>

            {/* ---------- related ---------- */}
            {relatedIcons.some(Boolean) && (
                <section className="relative py-16 sm:py-20">
                    <SideRulers />
                    <div className="container mx-auto max-w-6xl px-4 sm:px-6">
                        <div className="flex items-end justify-between gap-4 mb-6">
                            <h2 className="flex flex-col gap-2">
                                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                                    <span className="text-primary">{"//"}</span> nearby in the library
                                </span>
                                <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">More icons</span>
                            </h2>
                            <Link href="/icons#explore" className="font-mono text-xs text-muted-foreground hover:text-foreground transition-colors">all icons →</Link>
                        </div>
                        <ul className="relative grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-px bg-border border border-border">
                            <Brackets size={10} inset={-1} />
                            {relatedIcons.map(r =>
                                r && r.svg ? (
                                    <li key={r.name}>
                                        <Link href={`/icons/${r.name}`} className="group flex flex-col items-center gap-3 h-full py-6 px-2 bg-background hover:bg-muted/40 transition-colors">
                                            <span className="flex items-center justify-center w-10 h-10 transition-transform group-hover:scale-110">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img src={svgDataUri(r.svg, "#71717a")} alt={`${r.title} icon`} width={32} height={32} loading="lazy" className="w-8 h-8" />
                                            </span>
                                            <span className="font-mono text-[11px] text-muted-foreground group-hover:text-foreground truncate max-w-full">{r.name}</span>
                                        </Link>
                                    </li>
                                ) : null
                            )}
                        </ul>
                    </div>
                </section>
            )}
        </main>
    );
}

function CodeBlock({ file, tag, code, tall = false }: { file: string; tag: string; code: string; tall?: boolean }) {
    return (
        <div className="dark border border-code-border bg-code text-code-foreground font-mono text-[11px]">
            <div className="flex items-stretch h-8 border-b border-code-border bg-code-header text-[10px] text-code-muted">
                <span className="flex items-center px-3 text-code-foreground truncate">{file}</span>
                <span className="flex items-center px-2 uppercase tracking-widest text-[9px]">{tag}</span>
                <CopyButton text={code} label={`Copy ${file}`} className="ml-auto h-full! w-9! border-0! border-l! border-code-border!" />
            </div>
            <pre className={`p-3 overflow-auto leading-relaxed ${tall ? "max-h-112" : "max-h-48"}`}>
                <code>{highlight(code)}</code>
            </pre>
        </div>
    );
}
