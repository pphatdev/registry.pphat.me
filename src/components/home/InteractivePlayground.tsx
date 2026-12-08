"use client";

import React, { useEffect, useMemo, useState } from "react";
import { sanitizeSvg } from "@/lib/sanitize-svg";
import { Brackets } from "@/components/Brackets";

interface InteractivePlaygroundProps {
    copyToClipboard: (text: string, id: string) => void;
    copiedCommand: string | null;
}

type RegistryIcon = {
    name: string;
    svgContent?: string;
    target?: string;
    category?: 'Brands' | 'Regular' | string;
};

const ICONS_BASE = "https://raw.githubusercontent.com/pphatdev/icons/main";

async function loadIconSvg(icon: RegistryIcon, signal: AbortSignal): Promise<string> {
    if (icon.svgContent) return icon.svgContent;
    if (!icon.target) return '';
    try {
        const res = await fetch(`${ICONS_BASE}/${icon.target}`, { signal, cache: 'force-cache' });
        if (!res.ok) return '';
        const data = await res.json();
        return data?.files?.[0]?.content || '';
    } catch {
        return '';
    }
}

function customizeSvg(raw: string, size: number, color: string): string {
    if (!raw) return '';
    let out = raw;
    out = /width="[^"]*"/.test(out)
        ? out.replace(/width="[^"]*"/, `width="${size}"`)
        : out.replace(/<svg\b/, `<svg width="${size}"`);
    out = /height="[^"]*"/.test(out)
        ? out.replace(/height="[^"]*"/, `height="${size}"`)
        : out.replace(/<svg\b/, `<svg height="${size}"`);
    if (color && color !== 'currentColor') {
        out = out.replace(/currentColor/g, color);
    }
    return out;
}

function extractInner(raw: string): string {
    const m = raw.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
    return m ? m[1].trim() : '';
}

function extractViewBox(raw: string): string {
    const m = raw.match(/viewBox="([^"]+)"/);
    return m ? m[1] : '0 0 24 24';
}

function extractSvgAttr(raw: string, attr: string): string | null {
    const re = new RegExp(`\\b${attr}="([^"]+)"`);
    const m = raw.match(re);
    return m ? m[1] : null;
}

function toReactAttrs(inner: string): string {
    return inner
        .replace(/stroke-width=/g, 'strokeWidth=')
        .replace(/stroke-linecap=/g, 'strokeLinecap=')
        .replace(/stroke-linejoin=/g, 'strokeLinejoin=')
        .replace(/stroke-dasharray=/g, 'strokeDasharray=')
        .replace(/stroke-dashoffset=/g, 'strokeDashoffset=')
        .replace(/fill-rule=/g, 'fillRule=')
        .replace(/clip-rule=/g, 'clipRule=')
        .replace(/clip-path=/g, 'clipPath=');
}

function toPascalCase(str: string): string {
    return str.replace(/(^\w|[-_]\w)/g, s => s.replace(/[-_]/, '').toUpperCase());
}

type Format = 'nextjs' | 'nuxtjs' | 'svg';

const LIST_LIMIT = 40;
const GLYPH_PREFETCH = 14;
const SIZES = [16, 24, 32, 48, 64];
const ANGLES = [0, 90, 180, 270];
const COLORS = ['currentColor', '#10b981', '#38bdf8', '#f59e0b', '#ec4899', '#8b5cf6'];
const FORMATS: { id: Format; label: string; ext: string }[] = [
    { id: 'nextjs', label: 'Next.js', ext: 'tsx' },
    { id: 'nuxtjs', label: 'Nuxt', ext: 'vue' },
    { id: 'svg', label: 'SVG', ext: 'svg' },
];
/** Stage zoom: icons are drawn up to 224px (at most 8×), so even 16px is inspectable. */
const ZOOM = (size: number) => Math.min(8, 224 / size);

const CopyIcon = ({ size = 13 }: { size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
);
const CheckIcon = ({ size = 13 }: { size?: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 6 9 17l-5-5" />
    </svg>
);

/** The selected icon at a real size (used by the preview row). */
function PreviewGlyph({ svg, size, color, rotate }: { svg: string; size: number; color: string; rotate: number }) {
    if (!svg) return <span aria-hidden className="block bg-code-border/60" style={{ width: size, height: size }} />;
    return (
        <span
            aria-hidden
            className="block [&_svg]:block"
            style={{ width: size, height: size, transform: `rotate(${rotate}deg)` }}
            dangerouslySetInnerHTML={{ __html: sanitizeSvg(customizeSvg(svg, size, color)) }}
        />
    );
}

/** Mono `[NN] label` heading used by the inspector groups. */
function FieldLabel({ n, label, value }: { n: number; label: string; value?: React.ReactNode }) {
    return (
        <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
            <span className="text-muted-foreground/50 tabular-nums">[{String(n).padStart(2, '0')}]</span>
            <span>{label}</span>
            {value !== undefined && <span className="ml-auto normal-case tracking-normal text-foreground tabular-nums">{value}</span>}
        </div>
    );
}

/** Square segmented control. */
function Segmented<T extends string | number>({
    options,
    value,
    onChange,
    render = (o) => String(o),
}: {
    options: T[];
    value: T;
    onChange: (v: T) => void;
    render?: (o: T) => React.ReactNode;
}) {
    return (
        <div className="grid border border-border bg-muted/30 font-mono text-[11px]" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
            {options.map((o, i) => (
                <button
                    key={String(o)}
                    onClick={() => onChange(o)}
                    aria-pressed={value === o}
                    className={`h-8 tabular-nums transition-colors cursor-pointer ${i > 0 ? 'border-l border-border' : ''} ${value === o ? 'bg-foreground text-background font-bold' : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'}`}
                >
                    {render(o)}
                </button>
            ))}
        </div>
    );
}

export function InteractivePlayground({
    copyToClipboard,
    copiedCommand,
}: InteractivePlaygroundProps) {
    const [selectedIconName, setSelectedIconName] = useState<string>('');
    const [selectedFormat, setSelectedFormat] = useState<Format>('nextjs');
    const [canvasBg, setCanvasBg] = useState<'cad' | 'checker'>('cad');
    const [showPixels, setShowPixels] = useState(true);
    const [showKeylines, setShowKeylines] = useState(false);
    const [query, setQuery] = useState('');

    const [iconSize, setIconSize] = useState<number>(32);
    const [rotationAngle, setRotationAngle] = useState<number>(0);
    const [colorTheme, setColorTheme] = useState<string>('currentColor');

    // Registry-backed icon state
    const [icons, setIcons] = useState<RegistryIcon[]>([]);
    const [iconsLoading, setIconsLoading] = useState<boolean>(true);
    const [svgCache, setSvgCache] = useState<Record<string, string>>({});

    // Fetch the icon registry on mount (same source as ClientIconGrid)
    useEffect(() => {
        const ctrl = new AbortController();
        (async () => {
            try {
                const [brandsRes, regularRes] = await Promise.all([
                    fetch(`${ICONS_BASE}/brands.json`, { signal: ctrl.signal, cache: 'force-cache' }),
                    fetch(`${ICONS_BASE}/regular.json`, { signal: ctrl.signal, cache: 'force-cache' }).catch(() => null),
                ]);
                let all: RegistryIcon[] = [];
                if (brandsRes.ok) {
                    const brands = await brandsRes.json();
                    if (Array.isArray(brands)) all = all.concat(brands.map((b: RegistryIcon) => ({ ...b, category: 'Brands' })));
                }
                if (regularRes && regularRes.ok) {
                    const regular = await regularRes.json();
                    if (Array.isArray(regular)) all = all.concat(regular.map((r: RegistryIcon) => ({ ...r, category: 'Regular' })));
                }
                if (ctrl.signal.aborted) return;
                setIcons(all);
                if (all.length > 0) setSelectedIconName(all[0].name);
                setIconsLoading(false);
            } catch {
                if (!ctrl.signal.aborted) setIconsLoading(false);
            }
        })();
        return () => ctrl.abort();
    }, []);

    // Lazy-load SVG content for the selected icon when missing
    useEffect(() => {
        if (!selectedIconName || svgCache[selectedIconName] !== undefined) return;
        const icon = icons.find(i => i.name === selectedIconName);
        if (!icon) return;
        const ctrl = new AbortController();
        loadIconSvg(icon, ctrl.signal).then(svg => {
            if (ctrl.signal.aborted) return;
            setSvgCache(prev => ({ ...prev, [selectedIconName]: svg }));
        });
        return () => ctrl.abort();
    }, [selectedIconName, icons, svgCache]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return q ? icons.filter(i => i.name.toLowerCase().includes(q)) : icons;
    }, [icons, query]);
    const listed = filtered.slice(0, LIST_LIMIT);
    const prefetchKey = filtered.slice(0, GLYPH_PREFETCH).map(i => i.name).join('|');

    // Prefetch glyphs for the top of the library list
    // (many brand entries only carry a `target`, not inline `svgContent`)
    useEffect(() => {
        if (!prefetchKey) return;
        const ctrl = new AbortController();
        const toLoad = filtered
            .slice(0, GLYPH_PREFETCH)
            .filter(i => !i.svgContent && svgCache[i.name] === undefined);
        if (toLoad.length === 0) return;
        Promise.all(toLoad.map(async icon => [icon.name, await loadIconSvg(icon, ctrl.signal)] as const)).then(pairs => {
            if (ctrl.signal.aborted) return;
            setSvgCache(prev => {
                const next = { ...prev };
                for (const [name, svg] of pairs) next[name] = svg;
                return next;
            });
        });
        return () => ctrl.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [prefetchKey]);

    const selectedIcon = icons.find(i => i.name === selectedIconName);
    const selectedSvg = selectedIcon?.svgContent ?? (selectedIconName ? svgCache[selectedIconName] : undefined);
    const selectedSvgLoaded = selectedSvg !== undefined && selectedSvg.length > 0;
    const selectedCategory = selectedIcon?.category;
    const fmt = FORMATS.find(f => f.id === selectedFormat)!;
    const zoom = ZOOM(iconSize);
    const drawn = iconSize * zoom;
    const zoomLabel = Number.isInteger(zoom) ? String(zoom) : zoom.toFixed(1);
    const viewBoxLabel = selectedSvgLoaded
        ? extractViewBox(selectedSvg as string)
            .split(/[\s,]+/)
            .map(n => String(Math.round(Number(n) * 10) / 10))
            .join(' ')
        : '—';
    // Ruler marks in icon pixels, positioned from the artboard centre; labels every 4 or 8 px.
    const labelStep = iconSize <= 24 ? 4 : 8;
    const tickStep = zoom >= 3 ? 1 : 2;
    const rulerMarks = Array.from({ length: Math.floor(iconSize / tickStep) + 1 }, (_, j) => {
        const i = j * tickStep;
        return { i, at: i * zoom - drawn / 2, major: i % labelStep === 0, label: i % labelStep === 0 };
    });
    const stageSvg = selectedSvgLoaded ? sanitizeSvg(customizeSvg(selectedSvg as string, iconSize, colorTheme)) : '';
    const swatch = (c: string) => (c === 'currentColor' ? 'hsl(var(--foreground))' : c);

    const getCliCommand = () => `pphat add-icon ${selectedIconName || '<name>'} -f ${selectedFormat}`;

    const getCodeSnippet = () => {
        if (!selectedSvgLoaded) {
            return selectedIconName ? `// Loading ${selectedIconName}...` : `// Loading registry...`;
        }
        const raw = selectedSvg as string;
        const viewBox = extractViewBox(raw);
        const innerRaw = extractInner(raw);
        const isBrand = selectedCategory === 'Brands';

        // Detect fill/stroke defaults from source; fall back to sensible defaults per category
        const srcFill = extractSvgAttr(raw, 'fill');
        const srcStroke = extractSvgAttr(raw, 'stroke');
        const srcStrokeWidth = extractSvgAttr(raw, 'stroke-width');
        const fillAttr = srcFill ?? (isBrand ? 'currentColor' : 'none');
        const strokeAttr = srcStroke ?? (isBrand ? undefined : 'currentColor');
        const strokeWidthAttr = srcStrokeWidth ?? (isBrand ? undefined : '2');

        const componentName = `${toPascalCase(selectedIconName)}Icon`;
        const rotateStyle = rotationAngle !== 0 ? ` style={{ transform: 'rotate(${rotationAngle}deg)' }}` : '';
        const rotateAttr = rotationAngle !== 0 ? ` transform="rotate(${rotationAngle})"` : '';
        const colorProp = colorTheme !== 'currentColor' ? ` color="${colorTheme}"` : '';

        if (selectedFormat === 'nextjs') {
            const innerJsx = toReactAttrs(innerRaw);
            const attrs = [
                `ref={ref}`,
                `width="${iconSize}"`,
                `height="${iconSize}"`,
                `viewBox="${viewBox}"`,
                `fill="${fillAttr}"`,
                strokeAttr ? `stroke="${strokeAttr}"` : null,
                strokeWidthAttr ? `strokeWidth="${strokeWidthAttr}"` : null,
                `strokeLinecap="round"`,
                `strokeLinejoin="round"`,
            ].filter(Boolean).join(' ');
            return `import React, { forwardRef } from 'react';\n\nexport const ${componentName} = forwardRef<SVGSVGElement, React.SVGProps<SVGSVGElement>>((props, ref) => (\n    <svg ${attrs}${colorProp}${rotateStyle} {...props}>\n        ${innerJsx}\n    </svg>\n));`;
        }

        if (selectedFormat === 'nuxtjs') {
            const vueRotateStyle = rotationAngle !== 0 ? ` :style="{ transform: 'rotate(${rotationAngle}deg)' }"` : '';
            const attrs = [
                `width="${iconSize}"`,
                `height="${iconSize}"`,
                `viewBox="${viewBox}"`,
                `fill="${fillAttr}"`,
                strokeAttr ? `stroke="${strokeAttr}"` : null,
                strokeWidthAttr ? `stroke-width="${strokeWidthAttr}"` : null,
                `stroke-linecap="round"`,
                `stroke-linejoin="round"`,
            ].filter(Boolean).join(' ');
            return `<template>\n    <svg ${attrs}${colorProp}${vueRotateStyle}>\n        ${innerRaw}\n    </svg>\n</template>`;
        }

        // Raw SVG — patch the source directly (preserves everything)
        const patched = customizeSvg(raw, iconSize, colorTheme);
        return rotationAngle !== 0 ? patched.replace(/<svg\b/, `<svg${rotateAttr}`) : patched;
    };

    const codeSnippet = getCodeSnippet();
    const lineCount = codeSnippet.split('\n').length;

    const getHighlightedCodeHtml = () => {
        if (!codeSnippet) return "";
        const escaped = codeSnippet.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

        // VS Code Dark+ tokenizer
        const tokenRegex = /("[\s\S]*?"|'[\s\S]*?')|(&lt;\/?[a-zA-Z0-9_-]+)|(&gt;|\/&gt;)|(\b(?:import|from|export|const|default|function|return|template|ref)\b)|(\b(?:React|forwardRef|SVGProps|SVGSVGElement|displayName|[A-Z][a-zA-Z0-9]*Icon)\b)|(\b[a-zA-Z0-9_-]+=(?=(?:[^"]*"[^"]*")*[^"]*$))/g;

        return escaped.replace(tokenRegex, (match, str, tag, tagEnd, keyword, type, attr) => {
            if (str) return `<span style="color: #ce9178;">${str}</span>`;
            if (tag) {
                const parts = tag.split(/(&lt;\/?)/);
                return `<span style="color: #808080;">${parts[1]}</span><span style="color: #569cd6;">${parts[2]}</span>`;
            }
            if (tagEnd) return `<span style="color: #808080;">${tagEnd}</span>`;
            if (keyword) return `<span style="color: #c586c0; font-weight: 500;">${keyword}</span>`;
            if (type) return `<span style="color: #4ec9b0;">${type}</span>`;
            if (attr) {
                const attrName = attr.slice(0, -1);
                return `<span style="color: #9cdcfe;">${attrName}</span><span style="color: #d4d4d4;">=</span>`;
            }
            return match;
        });
    };

    return (
        <section id="playground" className="relative py-16 md:py-24 border-b border-border/60">
            <div className="container mx-auto max-w-6xl px-4 sm:px-6">
                {/* Section header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                    <div className="flex flex-col gap-3 max-w-xl">
                        <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                            <span className="text-primary">{"//"}</span> playground
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1] text-foreground">
                            Tune an icon, take the code
                        </h2>
                        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                            Pick any icon from the registry, set its size, rotation and color, and copy a ready-to-use Next.js, Nuxt or SVG file.
                        </p>
                    </div>

                    <dl className="grid grid-cols-2 border border-border bg-card/40 font-mono shrink-0">
                        <div className="flex flex-col gap-1 px-4 py-3">
                            <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">registry</dt>
                            <dd className="text-lg font-bold tabular-nums text-foreground min-w-10">
                                {iconsLoading ? <span className="inline-block w-8 h-4 bg-muted animate-pulse align-middle" aria-label="loading" /> : icons.length}
                            </dd>
                        </div>
                        <div className="flex flex-col gap-1 px-4 py-3 border-l border-border">
                            <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">output</dt>
                            <dd className="text-lg font-bold text-foreground">.{fmt.ext}</dd>
                        </div>
                    </dl>
                </div>

            </div>

            {/* Workbench: full width; the side padding clears the nav rails on wide screens */}
            <div className="px-4 sm:px-6 dock:px-24">
                <div className="relative border border-border bg-card/40">
                    <Brackets size={12} inset={-1} />

                    {/* Title strip */}
                    <div className="flex items-center gap-3 px-4 h-10 border-b border-border text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                        <span className="text-foreground font-bold">workbench</span>
                        <span className="text-muted-foreground/40">/</span>
                        <span className="normal-case tracking-normal truncate">
                            icons/{(selectedCategory ?? '…').toLowerCase()}/<span className="text-foreground">{selectedIconName || '…'}</span>
                        </span>
                        <span className="ml-auto hidden sm:flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 ${selectedSvgLoaded ? 'bg-primary' : 'bg-muted-foreground/50 animate-pulse'}`} />
                            {selectedSvgLoaded ? 'ready' : 'loading'}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_280px] xl:grid-cols-[280px_minmax(0,1fr)_320px]">
                        {/* ---------- Library ---------- */}
                        <div className="flex flex-col border-b lg:border-b-0 lg:border-r border-border min-h-0">
                            <label className="flex items-center gap-2 px-3 h-10 border-b border-border font-mono text-xs">
                                <span className="text-muted-foreground select-none">/</span>
                                <input
                                    value={query}
                                    onChange={e => setQuery(e.target.value)}
                                    placeholder="search icons"
                                    aria-label="Search icons"
                                    className="flex-1 min-w-0 bg-transparent outline-none text-foreground placeholder:text-muted-foreground/60"
                                />
                                {query && (
                                    <button onClick={() => setQuery('')} className="text-muted-foreground hover:text-foreground cursor-pointer" aria-label="Clear search">
                                        ×
                                    </button>
                                )}
                            </label>

                            <ul className="flex lg:flex-col overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto lg:h-120 scrollbar-thin">
                                {iconsLoading &&
                                    Array.from({ length: 8 }).map((_, i) => (
                                        <li key={i} className="flex items-center gap-2.5 px-3 h-9 shrink-0">
                                            <span className="w-4 h-4 bg-muted animate-pulse" />
                                            <span className="h-2.5 w-20 bg-muted animate-pulse" />
                                        </li>
                                    ))}
                                {!iconsLoading && listed.length === 0 && (
                                    <li className="px-3 py-6 font-mono text-[11px] text-muted-foreground">no match for &ldquo;{query}&rdquo;</li>
                                )}
                                {listed.map(item => {
                                    const active = item.name === selectedIconName;
                                    const glyph = item.svgContent ?? svgCache[item.name];
                                    return (
                                        <li key={item.name} className="shrink-0">
                                            <button
                                                onClick={() => setSelectedIconName(item.name)}
                                                aria-pressed={active}
                                                title={item.name}
                                                className={`relative w-full flex items-center gap-2.5 px-3 h-9 font-mono text-xs text-left transition-colors cursor-pointer ${active ? 'bg-muted/70 text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'}`}
                                            >
                                                <span aria-hidden className={`absolute left-0 inset-y-0 w-0.5 ${active ? 'bg-foreground/70' : 'bg-transparent'}`} />
                                                <span className="w-4 h-4 shrink-0 inline-flex items-center justify-center">
                                                    {glyph ? (
                                                        <span
                                                            aria-hidden
                                                            className="inline-flex [&_svg]:w-4 [&_svg]:h-4"
                                                            dangerouslySetInnerHTML={{ __html: sanitizeSvg(customizeSvg(glyph, 16, 'currentColor')) }}
                                                        />
                                                    ) : (
                                                        <span aria-hidden className="w-2 h-2 bg-current opacity-30" />
                                                    )}
                                                </span>
                                                <span className="flex-1 truncate">{item.name}</span>
                                                <span className="hidden lg:inline text-[9px] uppercase tracking-widest text-muted-foreground/50">
                                                    {item.category === 'Brands' ? 'br' : 'rg'}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>

                            <div className="hidden lg:flex items-center justify-between px-3 h-9 mt-auto border-t border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                                <span className="tabular-nums">
                                    {Math.min(filtered.length, LIST_LIMIT)} / {filtered.length}
                                </span>
                                <a href="/icons" className="hover:text-foreground transition-colors">all icons →</a>
                            </div>
                        </div>

                        {/* ---------- Stage ---------- */}
                        <div className="dark relative flex flex-col bg-code text-code-foreground min-h-120 lg:min-h-0 border-b lg:border-b-0 lg:border-r border-border">
                            {/* stage toolbar */}
                            <div className="flex items-center justify-between gap-3 px-3 h-10 border-b border-code-border font-mono text-[10px] uppercase tracking-widest text-code-muted">
                                <span className="truncate">
                                    stage · <span className="text-code-foreground tabular-nums">{zoomLabel}×</span>
                                </span>
                                <div className="flex items-center gap-2">
                                    <div className="flex border border-code-border">
                                        {([
                                            ['pixels', showPixels, setShowPixels],
                                            ['keylines', showKeylines, setShowKeylines],
                                        ] as const).map(([label, on, set], i) => (
                                            <button
                                                key={label}
                                                onClick={() => set(!on)}
                                                aria-pressed={on}
                                                className={`flex items-center gap-1.5 px-2.5 h-6 cursor-pointer transition-colors ${i > 0 ? 'border-l border-code-border' : ''} ${on ? 'text-code-foreground' : 'hover:text-code-foreground'}`}
                                            >
                                                <span aria-hidden className={`w-1.5 h-1.5 border border-current ${on ? 'bg-current' : ''}`} />
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="flex border border-code-border">
                                        {(['cad', 'checker'] as const).map((bg, i) => (
                                            <button
                                                key={bg}
                                                onClick={() => setCanvasBg(bg)}
                                                aria-pressed={canvasBg === bg}
                                                className={`px-2.5 h-6 cursor-pointer transition-colors ${i > 0 ? 'border-l border-code-border' : ''} ${canvasBg === bg ? 'bg-code-foreground text-code font-bold' : 'hover:text-code-foreground'}`}
                                            >
                                                {bg}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* canvas */}
                            <div
                                className={`relative flex-1 min-h-80 flex items-center justify-center overflow-hidden ${canvasBg === 'cad'
                                    ? 'bg-[linear-gradient(hsl(var(--code-border)/0.45)_1px,transparent_1px),linear-gradient(90deg,hsl(var(--code-border)/0.45)_1px,transparent_1px)] bg-size-[24px_24px] bg-center'
                                    : 'bg-[conic-gradient(#ffffff0d_25%,transparent_0_50%,#ffffff0d_0_75%,transparent_0)] bg-size-[20px_20px]'
                                    }`}
                            >
                                {/* rulers: measure the artboard in icon pixels */}
                                <div aria-hidden className="absolute top-0 inset-x-0 h-6 border-b border-code-border bg-code z-10">
                                    <span className="absolute inset-y-0 bg-code-header" style={{ left: `calc(50% - ${drawn / 2}px)`, width: drawn }} />
                                    {rulerMarks.map(m => (
                                        <span key={m.i} className="absolute bottom-0" style={{ left: `calc(50% + ${m.at}px)` }}>
                                            <span className={`absolute bottom-0 w-px ${m.major ? 'h-2.5 bg-code-muted' : 'h-1 bg-code-muted/50'}`} />
                                            {m.label && <span className="absolute bottom-3 -translate-x-1/2 font-mono text-[9px] leading-none text-code-muted tabular-nums">{m.i}</span>}
                                        </span>
                                    ))}
                                </div>
                                <div aria-hidden className="absolute top-0 left-0 bottom-0 w-6 border-r border-code-border bg-code z-10">
                                    <span className="absolute inset-x-0 bg-code-header" style={{ top: `calc(50% - ${drawn / 2}px)`, height: drawn }} />
                                    {rulerMarks.map(m => (
                                        <span key={m.i} className="absolute right-0" style={{ top: `calc(50% + ${m.at}px)` }}>
                                            <span className={`absolute right-0 h-px ${m.major ? 'w-2.5 bg-code-muted' : 'w-1 bg-code-muted/50'}`} />
                                            {m.label && <span className="absolute right-3 -translate-y-1/2 font-mono text-[9px] leading-none text-code-muted tabular-nums">{m.i}</span>}
                                        </span>
                                    ))}
                                </div>
                                <span aria-hidden className="absolute top-0 left-0 w-6 h-6 border-r border-b border-code-border bg-code z-20" />

                                {/* crosshair through the artboard centre */}
                                <div aria-hidden className="absolute left-6 right-0 top-1/2 border-t border-dashed border-code-border/80" />
                                <div aria-hidden className="absolute top-6 bottom-0 left-1/2 border-l border-dashed border-code-border/80" />

                                {/* corner HUD */}
                                <dl aria-hidden className="absolute top-9 left-9 grid grid-cols-[auto_auto] gap-x-3 gap-y-1 font-mono text-[9px] uppercase tracking-widest text-code-muted">
                                    <dt>viewbox</dt>
                                    <dd className="normal-case tracking-normal text-code-foreground tabular-nums">{viewBoxLabel}</dd>
                                    <dt>scale</dt>
                                    <dd className="normal-case tracking-normal text-code-foreground tabular-nums">1px → {zoomLabel}px</dd>
                                </dl>
                                <dl aria-hidden className="absolute top-9 right-4 grid grid-cols-[auto_auto] gap-x-3 gap-y-1 font-mono text-[9px] uppercase tracking-widest text-code-muted text-right">
                                    <dt>{(selectedCategory ?? '—').toLowerCase()}</dt>
                                    <dd className="normal-case tracking-normal text-code-foreground truncate max-w-32">{selectedIconName || '—'}</dd>
                                    <dt>rotate</dt>
                                    <dd className="normal-case tracking-normal text-code-foreground tabular-nums">{rotationAngle}°</dd>
                                </dl>

                                {/* artboard */}
                                <div className="relative" style={{ width: drawn, height: drawn }}>
                                    <Brackets size={8} inset={-6} color="hsl(var(--code-muted))" />
                                    <div aria-hidden className="absolute inset-0 border border-code-border bg-code/70" />

                                    {/* pixel grid: one cell per real pixel */}
                                    {showPixels && (
                                        <div
                                            aria-hidden
                                            className="absolute inset-0 pointer-events-none"
                                            style={{
                                                backgroundImage:
                                                    'linear-gradient(hsl(var(--code-muted) / 0.14) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--code-muted) / 0.14) 1px, transparent 1px)',
                                                backgroundSize: `${zoom}px ${zoom}px`,
                                            }}
                                        />
                                    )}

                                    {/* keylines: circle, square, diagonals */}
                                    {showKeylines && (
                                        <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none" style={{ stroke: 'hsl(var(--code-muted) / 0.6)', fill: 'none' }}>
                                            <circle cx="50" cy="50" r="41.5" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeDasharray="3 3" />
                                            <rect x="12.5" y="12.5" width="75" height="75" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeDasharray="3 3" />
                                            <path d="M0 0 L100 100 M100 0 L0 100" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                                        </svg>
                                    )}

                                    {selectedSvgLoaded ? (
                                        <span
                                            aria-hidden
                                            className="absolute inset-0 flex items-center justify-center [&_svg]:block [&_svg]:w-full [&_svg]:h-full"
                                            style={{
                                                color: swatch(colorTheme),
                                                transform: `rotate(${rotationAngle}deg)`,
                                                transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                                            }}
                                            dangerouslySetInnerHTML={{ __html: stageSvg }}
                                        />
                                    ) : (
                                        <div role="status" aria-label={selectedIconName ? `Loading ${selectedIconName}` : 'Loading registry'} className="absolute inset-0 flex items-center justify-center">
                                            <span aria-hidden className="w-5 h-5 border-2 border-code-border border-t-code-foreground animate-spin" />
                                        </div>
                                    )}

                                    {/* size tag */}
                                    <span aria-hidden className="absolute -bottom-6 left-1/2 -translate-x-1/2 font-mono text-[9px] text-code-muted tabular-nums whitespace-nowrap">
                                        {iconSize} × {iconSize}
                                    </span>
                                </div>
                            </div>

                            {/* previews: real sizes, then the icon on a light surface and inside UI */}
                            <div className="grid grid-cols-[repeat(5,minmax(3.5rem,1fr))_minmax(4.5rem,1fr)_minmax(9rem,2fr)] overflow-x-auto scrollbar-none border-t border-code-border">
                                {SIZES.map(s => {
                                    const on = iconSize === s;
                                    return (
                                        <button
                                            key={s}
                                            onClick={() => setIconSize(s)}
                                            aria-pressed={on}
                                            title={`Use ${s}px`}
                                            className={`relative flex items-center justify-center h-24 border-r border-code-border cursor-pointer transition-colors ${on ? 'bg-code-header' : 'hover:bg-code-header/50'}`}
                                        >
                                            {on && <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-code-foreground/80" />}
                                            <span className={`absolute top-1.5 left-2 font-mono text-[9px] tabular-nums ${on ? 'text-code-foreground' : 'text-code-muted'}`}>{s}</span>
                                            <span className="flex items-center justify-center" style={{ color: swatch(colorTheme) }}>
                                                <PreviewGlyph svg={selectedSvgLoaded ? (selectedSvg as string) : ''} size={s} color={colorTheme} rotate={rotationAngle} />
                                            </span>
                                        </button>
                                    );
                                })}
                                <div className="relative flex items-center justify-center h-24 border-r border-code-border bg-[#f4f6f8]">
                                    <span className="absolute top-1.5 left-2 font-mono text-[9px] uppercase tracking-widest text-slate-500">light</span>
                                    <span className="flex items-center justify-center" style={{ color: colorTheme === 'currentColor' ? '#0f172a' : colorTheme }}>
                                        <PreviewGlyph svg={selectedSvgLoaded ? (selectedSvg as string) : ''} size={24} color={colorTheme} rotate={rotationAngle} />
                                    </span>
                                </div>
                                <div className="relative flex items-center justify-center h-24 px-3">
                                    <span className="absolute top-1.5 left-2 font-mono text-[9px] uppercase tracking-widest text-code-muted">in ui</span>
                                    <span className="flex items-center justify-center max-w-full">
                                        <span className="inline-flex items-center gap-2 h-8 px-3 border border-code-border bg-code-header text-[11px] font-semibold text-code-foreground max-w-full">
                                            <span className="shrink-0" style={{ color: swatch(colorTheme) }}>
                                                <PreviewGlyph svg={selectedSvgLoaded ? (selectedSvg as string) : ''} size={16} color={colorTheme} rotate={rotationAngle} />
                                            </span>
                                            <span className="truncate capitalize">{selectedIconName || 'icon'}</span>
                                        </span>
                                    </span>
                                </div>
                            </div>

                            {/* readout */}
                            <div className="grid grid-cols-4 border-t border-code-border font-mono text-[10px] uppercase tracking-widest text-code-muted">
                                {[
                                    ['w', `${iconSize}`],
                                    ['h', `${iconSize}`],
                                    ['r', `${rotationAngle}°`],
                                    ['fill', colorTheme === 'currentColor' ? 'current' : colorTheme],
                                ].map(([k, v], i) => (
                                    <div key={k} className={`flex items-center gap-1.5 px-3 h-8 ${i > 0 ? 'border-l border-code-border' : ''}`}>
                                        <span>{k}</span>
                                        <span className="ml-auto normal-case tracking-normal text-code-foreground tabular-nums truncate">{v}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* ---------- Inspector ---------- */}
                        <div className="flex flex-col">
                            <div className="px-4 h-10 flex items-center border-b border-border text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                                inspector
                            </div>
                            <div className="flex flex-col gap-5 p-4">
                                <div className="flex flex-col gap-2">
                                    <FieldLabel n={1} label="size" value={`${iconSize}px`} />
                                    <Segmented options={SIZES} value={iconSize} onChange={setIconSize} />
                                </div>
                                <div className="flex flex-col gap-2">
                                    <FieldLabel n={2} label="rotate" value={`${rotationAngle}°`} />
                                    <Segmented options={ANGLES} value={rotationAngle} onChange={setRotationAngle} render={d => `${d}°`} />
                                </div>
                                <div className="flex flex-col gap-2">
                                    <FieldLabel n={3} label="color" value={colorTheme === 'currentColor' ? 'current' : colorTheme} />
                                    <div className="grid grid-cols-6 border border-border">
                                        {COLORS.map((c, i) => (
                                            <button
                                                key={c}
                                                onClick={() => setColorTheme(c)}
                                                title={c}
                                                aria-label={`Color ${c === 'currentColor' ? 'current' : c}`}
                                                aria-pressed={colorTheme === c}
                                                className={`relative h-8 flex items-center justify-center cursor-pointer transition-colors ${i > 0 ? 'border-l border-border' : ''} ${colorTheme === c ? 'bg-muted/70' : 'hover:bg-muted/40'}`}
                                            >
                                                <span aria-hidden className="block w-3 h-3" style={{ backgroundColor: swatch(c) }} />
                                                {colorTheme === c && <span aria-hidden className="absolute inset-x-1.5 bottom-0 h-0.5 bg-foreground/70" />}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="flex flex-col gap-2">
                                    <FieldLabel n={4} label="format" value={`.${fmt.ext}`} />
                                    <Segmented options={FORMATS.map(f => f.id)} value={selectedFormat} onChange={setSelectedFormat} render={id => FORMATS.find(f => f.id === id)!.label} />
                                </div>
                            </div>

                            <div className="mt-auto flex items-center gap-2 px-4 h-10 border-t border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                                <button
                                    onClick={() => {
                                        setIconSize(32);
                                        setRotationAngle(0);
                                        setColorTheme('currentColor');
                                    }}
                                    className="hover:text-foreground transition-colors cursor-pointer"
                                >
                                    reset
                                </button>
                                <span className="ml-auto normal-case tracking-normal">{selectedCategory ?? '—'}</span>
                            </div>
                        </div>
                    </div>

                    {/* ---------- Output ---------- */}
                    <div className="dark border-t border-border bg-code text-code-foreground">
                        <div className="flex items-stretch h-9 border-b border-code-border font-mono text-[11px]">
                            <span className="flex items-center gap-2 px-4 border-r border-code-border bg-code-header text-code-foreground">
                                <span className="w-1.5 h-1.5 bg-code-muted" />
                                {selectedIconName || 'icon'}.{fmt.ext}
                            </span>
                            <span className="flex items-center px-3 text-[10px] uppercase tracking-widest text-code-muted tabular-nums">{lineCount} lines</span>
                            <button
                                onClick={() => copyToClipboard(codeSnippet, 'playground-code')}
                                className="ml-auto flex items-center gap-1.5 px-4 border-l border-code-border text-[10px] uppercase tracking-widest text-code-muted hover:text-code-foreground transition-colors cursor-pointer"
                                title="Copy code"
                            >
                                {copiedCommand === 'playground-code' ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
                                {copiedCommand === 'playground-code' ? 'copied' : 'copy'}
                            </button>
                        </div>
                        <pre
                            className="max-h-64 overflow-auto px-4 py-3.5 leading-relaxed text-[11px] font-mono text-code-foreground scrollbar-thin"
                            dangerouslySetInnerHTML={{ __html: getHighlightedCodeHtml() }}
                        />
                        <div className="flex items-center gap-3 px-4 h-11 border-t border-code-border font-mono text-xs">
                            <span className="text-code-muted select-none">$</span>
                            <code className="flex-1 min-w-0 truncate select-all text-code-foreground">{getCliCommand()}</code>
                            <button
                                onClick={() => copyToClipboard(getCliCommand(), 'unified-stage-cli')}
                                className="flex items-center justify-center w-8 h-8 border border-code-border text-code-muted hover:text-code-foreground hover:bg-code-header transition-colors cursor-pointer"
                                title="Copy command"
                                aria-label="Copy command"
                            >
                                {copiedCommand === 'unified-stage-cli' ? <CheckIcon /> : <CopyIcon />}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
