"use client";

import React, { useState, useEffect, useRef } from "react";
import { ReactIcon } from "@/components/icons/react";
import { NuxtIcon } from "@/components/icons/nuxt";
import { Brackets } from "@/components/Brackets";
import Link from "next/link";

interface CopyDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    icon: { name: string; svgContent?: string; target?: string; [key: string]: unknown } | null;
    size: number;
    strokeWidth: number;
    color: string;
    downloadCount?: number;
}

function formatDownloadCount(count: number): string {
    if (count < 1000) return String(count);
    if (count < 1_000_000) return `${(count / 1000).toFixed(count < 10_000 ? 1 : 0)}k`;
    return `${(count / 1_000_000).toFixed(1)}M`;
}

export default function CopyDrawer({ isOpen, onClose, icon, size, strokeWidth, color, downloadCount }: CopyDrawerProps) {
    const [renderedIcon, setRenderedIcon] = useState<{ name: string; svgContent?: string; target?: string; [key: string]: unknown } | null>(null);
    const [svgContent, setSvgContent] = useState<string>("");
    const [loading, setLoading] = useState(false);
    const [copiedFormat, setCopiedFormat] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'svg' | 'nextjs' | 'nuxtjs'>('svg');
    const [isVisible, setIsVisible] = useState(false);

    // Visual Design Studio Controls
    const [canvasBg, setCanvasBg] = useState<'dots' | 'checker' | 'solid'>('dots');
    const [zoom, setZoom] = useState<number>(1.5);

    // Keep the drawer mounted, use isVisible for transitions
    useEffect(() => {
        if (isOpen) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setIsVisible(true);
            document.body.style.overflow = 'hidden';
        } else {
            setIsVisible(false);
            document.body.style.overflow = '';
        }
    }, [isOpen]);

    // Track the current icon to prevent layout shift during exit animation
    useEffect(() => {
        if (icon) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setRenderedIcon(icon);
            
            if (icon.svgContent) {
                setSvgContent(icon.svgContent);
            } else if (icon.target) {
                setLoading(true);
                fetch(`https://raw.githubusercontent.com/pphatdev/icons/main/${icon.target}`)
                    .then(res => res.ok ? res.json() : Promise.reject())
                    .then(data => {
                        setSvgContent(data.files[0]?.content || "");
                        setLoading(false);
                    })
                    .catch(() => {
                        setLoading(false);
                    });
            }
        }
    }, [icon]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const getCustomizedSvg = () => {
        if (!svgContent) return "";
        let finalSvg = svgContent;
        
        if (finalSvg.includes('width="')) finalSvg = finalSvg.replace(/width="[^"]+"/, `width="${size}"`);
        else finalSvg = finalSvg.replace('<svg ', `<svg width="${size}" `);
        
        if (finalSvg.includes('height="')) finalSvg = finalSvg.replace(/height="[^"]+"/, `height="${size}"`);
        else finalSvg = finalSvg.replace('<svg ', `<svg height="${size}" `);
        
        if (finalSvg.includes('stroke-width="')) finalSvg = finalSvg.replace(/stroke-width="[^"]+"/, `stroke-width="${strokeWidth}"`);
        
        if (color) {
            finalSvg = finalSvg.replace(/currentColor/g, color);
        }
        return finalSvg;
    };

    const toPascalCase = (str: string) => {
        return str.replace(/(^\w|-\w)/g, (clearAndUpper) => clearAndUpper.replace(/-/, "").toUpperCase());
    };

    const formatCssInsideStyle = (cssContent: string) => {
        const clean = cssContent.replace(/\s+/g, ' ').trim();
        if (!clean) return [];

        const rules: string[] = [];
        let depth = 0;
        let currentRule = '';

        for (let i = 0; i < clean.length; i++) {
            const char = clean[i];
            currentRule += char;
            if (char === '{') {
                depth++;
            } else if (char === '}') {
                depth--;
                if (depth === 0) {
                    let ruleStr = currentRule.trim()
                        .replace(/\s*{\s*/g, ' { ')
                        .replace(/\s*}\s*/g, '} ')
                        .replace(/\s*;\s*/g, '; ')
                        .replace(/\s*:\s*/g, ': ')
                        .replace(/\s+/g, ' ')
                        .trim();
                    ruleStr = ruleStr.replace(/;\s*}/g, ';}').replace(/{\s+/g, '{ ').replace(/\s+}/g, ' }');
                    rules.push(ruleStr);
                    currentRule = '';
                }
            }
        }
        if (currentRule.trim()) {
            rules.push(currentRule.trim());
        }
        return rules;
    };

    const formatSvgParts = (content: string, baseIndent: number, tabSize: number, isReact: boolean) => {
        const svgMatch = content.match(/<svg([^>]*)>([\s\S]*?)<\/svg>/i);
        if (!svgMatch) return null;
        const attrIndent = baseIndent + tabSize;
        const attrString = svgMatch[1].trim();
        const attrsMatch = attrString.match(/[^\s="']+=(?:"[^"]*"|'[^']*')|[^\s="']+/g) || [];
        const formattedAttributes = attrsMatch.map((attr) => " ".repeat(attrIndent) + attr).join("\n");
        
        let innerContent = svgMatch[2].trim();

        // Pre-format <style> blocks before splitting HTML tags
        const styleBlocks: string[] = [];
        innerContent = innerContent.replace(/<style>([\s\S]*?)<\/style>/gi, (_, css) => {
            const rules = formatCssInsideStyle(css);
            const index = styleBlocks.length;
            const formattedCss = rules.map(r => " ".repeat(attrIndent + tabSize) + r).join("\n");
            if (isReact) {
                styleBlocks.push(" ".repeat(attrIndent) + "<style>{`\n" + formattedCss + "\n" + " ".repeat(attrIndent) + "`}</style>");
            } else {
                styleBlocks.push(" ".repeat(attrIndent) + "<style>\n" + formattedCss + "\n" + " ".repeat(attrIndent) + "</style>");
            }
            return `__STYLE_BLOCK_${index}__`;
        });

        innerContent = innerContent.replace(/(>)\s*(<)/g, "$1\n$2");

        const lines = innerContent.split("\n");
        const formattedInner = [];
        let currentIndent = attrIndent;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trim();
            if (!trimmed) continue;

            if (trimmed.startsWith("__STYLE_BLOCK_") && trimmed.endsWith("__")) {
                const index = parseInt(trimmed.replace("__STYLE_BLOCK_", "").replace("__", ""), 10);
                if (styleBlocks[index] !== undefined) {
                    formattedInner.push(styleBlocks[index]);
                }
            } else if (trimmed.startsWith("</")) {
                currentIndent = Math.max(attrIndent, currentIndent - tabSize);
                formattedInner.push(" ".repeat(currentIndent) + trimmed);
            } else if (trimmed.startsWith("<") && !trimmed.startsWith("</")) {
                formattedInner.push(" ".repeat(currentIndent) + trimmed);
                if (!trimmed.endsWith("/>") && !trimmed.includes("</")) {
                    currentIndent += tabSize;
                }
            } else {
                formattedInner.push(" ".repeat(currentIndent) + trimmed);
            }
        }
        return { attributes: formattedAttributes, rawAttributes: attrString, inner: formattedInner.join("\n") };
    };

    const transformRegistryContent = (name: string, content: string, format: string) => {
        if (format === "nextjs") {
            const componentName = `${toPascalCase(name)}Icon`;
            let reactContent = content.replace(/class=/g, "className=");
            const parts = formatSvgParts(reactContent, 4, 4, true);
            if (!parts) {
                reactContent = reactContent.replace(/<svg /, "<svg {...props} ");
                const fallbackContent = `import React, { forwardRef } from 'react';\n\nexport const ${componentName} = forwardRef<SVGSVGElement, React.SVGProps<SVGSVGElement>>((props, ref) => (\n  ${reactContent}\n));\n\n${componentName}.displayName = '${componentName}';\n`;
                return { path: `${name}.tsx`, content: fallbackContent };
            }
            const finalContent = `import React, { forwardRef } from 'react';\n\nexport const ${componentName} = forwardRef<SVGSVGElement, React.SVGProps<SVGSVGElement>>((props, ref) => (\n    <svg\n        ref={ref}\n${parts.attributes}\n        {...props}\n    >\n${parts.inner}\n    </svg>\n));\n\n${componentName}.displayName = '${componentName}';\n`;
            return { path: `${name}.tsx`, content: finalContent };
        } else if (format === "nuxtjs") {
            const parts = formatSvgParts(content, 4, 4, false);
            if (!parts) {
                return { path: `${name}.vue`, content: `<template>\n    ${content}\n</template>\n` };
            }
            const finalContent = `<template>\n    <svg ${parts.rawAttributes}>\n${parts.inner}\n    </svg>\n</template>\n`;
            return { path: `${name}.vue`, content: finalContent };
        }

        const parts = formatSvgParts(content, 0, 4, false);
        if (parts) {
            const formattedSvg = `<svg ${parts.rawAttributes}>\n${parts.inner}\n</svg>\n`;
            return { path: `${name}.svg`, content: formattedSvg };
        }

        return { path: `${name}.svg`, content };
    };

    const getExampleUsageSnippet = () => {
        const iconName = (renderedIcon?.name as string) || 'icon';
        const componentName = `${toPascalCase(iconName)}Icon`;

        if (activeTab === 'nextjs') {
            return `import { ${componentName} } from "@/components/icons/${iconName}";\n\nexport default function Page() {\n    return <${componentName} size={${size}} color="${color}" />;\n}`;
        } else if (activeTab === 'nuxtjs') {
            return `<script setup>\nimport ${componentName} from "@/components/icons/${iconName}.vue";\n</script>\n\n<template>\n    <${componentName} />\n</template>`;
        } else {
            return `<img src="/icons/${iconName}.svg" alt="${iconName}" width="${size}" height="${size}" />`;
        }
    };

    const getCodeSnippet = () => {
        const iconName = (renderedIcon?.name as string) || 'icon';
        const rawSvg = getCustomizedSvg();
        return transformRegistryContent(iconName, rawSvg, activeTab).content;
    };

    const getHighlightedCodeHtml = (customCode?: string) => {
        const raw = customCode !== undefined ? customCode : getCodeSnippet();
        if (!raw) return "";

        const escaped = raw
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

        // Primary Emerald Project Palette Tokenizer
        const tokenRegex = /("[\s\S]*?"|'[\s\S]*?')|(&lt;\/?[a-zA-Z0-9_-]+)|(&gt;|\/&gt;)|(\b(?:import|from|export|const|default|function|return|template|ref|setup|script)\b)|(\b(?:React|forwardRef|SVGProps|SVGSVGElement|displayName|[A-Z][a-zA-Z0-9]*Icon)\b)|(\b[a-zA-Z0-9_-]+=(?=(?:[^"]*"[^"]*")*[^"]*$))|(\/\/.*|&lt;!--[\s\S]*?--&gt;)/g;

        return escaped.replace(tokenRegex, (match, str, tag, tagEnd, keyword, type, attr, comment) => {
            if (comment) return `<span style="color: #6a737d;">${comment}</span>`; // Muted Comment
            if (str) return `<span style="color: #a5d6ff;">${str}</span>`; // Soft Blue String
            if (tag) {
                const parts = tag.split(/(&lt;\/?)/);
                return `<span style="color: #8b949e;">${parts[1]}</span><span style="color: #7ee787; font-medium;">${parts[2]}</span>`; // Mint Tag
            }
            if (tagEnd) return `<span style="color: #8b949e;">${tagEnd}</span>`; // Tag Bracket
            if (keyword) return `<span style="color: #ff7b72; font-weight: 500;">${keyword}</span>`; // Soft Red Keyword
            if (type) return `<span style="color: #79c0ff; font-weight: 500;">${type}</span>`; // Soft Cyan Type
            if (attr) {
                const attrName = attr.slice(0, -1);
                return `<span style="color: #d2a8ff;">${attrName}</span><span style="color: #8b949e;">=</span>`; // Soft Purple Attribute
            }
            return match;
        });
    };

    const copyToClipboard = async (text: string, format: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedFormat(format);
            setTimeout(() => setCopiedFormat(null), 2000);
        } catch (err) {
            console.error("Failed to copy", err);
        }
    };

    const downloadFile = () => {
        const iconName = (renderedIcon?.name as string) || 'icon';
        const rawSvg = getCustomizedSvg();
        const compiled = transformRegistryContent(iconName, rawSvg, activeTab);
        
        let mimeType = "text/plain";
        if (activeTab === 'svg') mimeType = "image/svg+xml";
        else if (activeTab === 'nextjs') mimeType = "text/typescript";
        
        const blob = new Blob([compiled.content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = compiled.path;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const getCliCommand = () => {
        const iconName = renderedIcon?.name || 'icon';
        return `npx pphat add icon ${iconName} -f ${activeTab}`;
    };

    const [dragY, setDragY] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const startY = useRef(0);

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        const target = e.target as HTMLElement;
        if (target.closest('button') || target.closest('code') || target.closest('a') || target.closest('pre')) return;
        
        setIsDragging(true);
        startY.current = e.clientY;
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isDragging) return;
        const deltaY = e.clientY - startY.current;
        if (deltaY > 0) {
            setDragY(deltaY);
        }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isDragging) return;
        setIsDragging(false);
        e.currentTarget.releasePointerCapture(e.pointerId);
        if (dragY > 120) {
            onClose();
        }
        setDragY(0);
    };

    const name = (renderedIcon?.name as string) || "icon";
    const tabs = [
        { id: "svg" as const, label: "SVG", ext: "svg", lang: "XML", file: `${name}.svg`, usageFile: "example.html", glyph: <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="square" strokeLinejoin="miter" className="shrink-0"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg> },
        { id: "nextjs" as const, label: "Next.js", ext: "tsx", lang: "TSX", file: `${name}.tsx`, usageFile: "page.tsx", glyph: <ReactIcon width={13} height={13} className="shrink-0" /> },
        { id: "nuxtjs" as const, label: "Nuxt", ext: "vue", lang: "VUE", file: `${name}.vue`, usageFile: "App.vue", glyph: <NuxtIcon width={13} height={13} className="shrink-0" /> },
    ];
    const tab = tabs.find(t => t.id === activeTab)!;
    const cli = getCliCommand();
    const swatch = color === "currentColor" ? "hsl(var(--foreground))" : color;

    const canvasStyle: React.CSSProperties =
        canvasBg === "dots"
            ? { backgroundImage: "radial-gradient(hsl(var(--border)) 1px, transparent 1px)", backgroundSize: "16px 16px", backgroundPosition: "center" }
            : canvasBg === "checker"
                ? { backgroundImage: "conic-gradient(hsl(var(--muted)) 90deg, transparent 90deg 180deg, hsl(var(--muted)) 180deg 270deg, transparent 270deg)", backgroundSize: "16px 16px", backgroundPosition: "center" }
                : {};

    return (
        <div className={`fixed inset-0 z-60 flex flex-col justify-end ${isVisible ? "pointer-events-auto" : "pointer-events-none"}`}>
            {/* Backdrop */}
            <div
                className={`absolute inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ${isVisible ? "opacity-100" : "opacity-0"}`}
                onClick={onClose}
            />

            {/* Sheet */}
            <div
                role="dialog"
                aria-modal="true"
                aria-label={`${name} icon`}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="relative z-10 w-full max-h-[92vh] flex flex-col bg-background border-t border-border shadow-2xl shadow-black/40 overflow-y-auto md:overflow-hidden touch-none select-none"
                style={{
                    transform: isVisible ? `translateY(${isDragging && dragY > 0 ? dragY : 0}px)` : "translateY(100%)",
                    transition: isDragging ? "none" : "transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)",
                }}
            >
                {/* drag handle */}
                <div className="flex justify-center pt-2.5 pb-1.5 cursor-grab active:cursor-grabbing" onClick={onClose}>
                    <span className="w-10 h-1 bg-muted-foreground/30 hover:bg-muted-foreground/50 transition-colors" />
                </div>

                <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pb-6">
                    <div className="relative border border-border bg-card/40">
                        <Brackets size={12} inset={-1} />

                        {/* Header */}
                        <div className="flex items-stretch h-12 border-b border-border font-mono">
                            <div className="flex items-center gap-3 px-4 min-w-0">
                                <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground shrink-0">
                                    <span className="text-primary">{"//"}</span> inspect
                                </span>
                                <h2 className="text-sm font-bold text-foreground truncate">{name}</h2>
                                <span className="hidden sm:inline text-[10px] uppercase tracking-widest text-muted-foreground/70 tabular-nums whitespace-nowrap">
                                    {size}px · stroke {strokeWidth}
                                </span>
                            </div>
                            <div className="ml-auto flex items-stretch">
                                <Link
                                    href={`/icons/${name}`}
                                    className="flex items-center gap-1.5 px-4 border-l border-border text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
                                >
                                    page<span aria-hidden>↗</span>
                                </Link>
                                {typeof downloadCount === "number" && downloadCount > 0 && (
                                    <div
                                        className="hidden sm:flex flex-col justify-center px-4 border-l border-border"
                                        title={`${downloadCount.toLocaleString()} total downloads (top-100 icons, all-time)`}
                                    >
                                        <span className="text-[8px] uppercase tracking-widest text-muted-foreground leading-none">downloads</span>
                                        <span className="text-xs font-bold tabular-nums text-foreground leading-tight">{formatDownloadCount(downloadCount)}</span>
                                    </div>
                                )}
                                <button
                                    onClick={onClose}
                                    aria-label="Close"
                                    className="flex items-center gap-2 px-4 border-l border-border text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
                                >
                                    <span className="hidden sm:inline border border-border px-1 leading-4">esc</span>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12">
                            {/* ---------- stage ---------- */}
                            <div className="dark md:col-span-7 flex flex-col bg-background text-foreground border-b md:border-b-0 md:border-r border-border font-mono">
                                {/* stage toolbar */}
                                <div className="flex items-stretch h-9 border-b border-border text-[10px] uppercase tracking-widest">
                                    <span className="flex items-center px-3 text-muted-foreground">canvas</span>
                                    {(["dots", "checker", "solid"] as const).map(bg => (
                                        <button
                                            key={bg}
                                            onClick={() => setCanvasBg(bg)}
                                            aria-pressed={canvasBg === bg}
                                            className={`px-3 border-l border-border transition-colors cursor-pointer ${canvasBg === bg ? "bg-foreground text-background font-bold" : "text-muted-foreground hover:text-foreground"}`}
                                        >
                                            {bg === "checker" ? "grid" : bg}
                                        </button>
                                    ))}
                                    <div className="ml-auto flex border-l border-border">
                                        {[1, 1.5, 2].map(z => (
                                            <button
                                                key={z}
                                                onClick={() => setZoom(z)}
                                                aria-pressed={zoom === z}
                                                className={`px-3 border-l first:border-l-0 border-border normal-case tracking-normal tabular-nums transition-colors cursor-pointer ${zoom === z ? "bg-foreground text-background font-bold" : "text-muted-foreground hover:text-foreground"}`}
                                            >
                                                {z.toFixed(1)}×
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* canvas */}
                                <div className="relative flex-1 min-h-80 md:min-h-104 flex items-center justify-center overflow-hidden">
                                    <div className="absolute inset-0 pointer-events-none" style={canvasStyle} />
                                    {/* crosshair keylines */}
                                    <span className="absolute inset-y-0 left-1/2 w-px bg-border/60 pointer-events-none" />
                                    <span className="absolute inset-x-0 top-1/2 h-px bg-border/60 pointer-events-none" />

                                    {loading ? (
                                        <div className="relative flex flex-col items-center gap-3">
                                            <span className="w-8 h-8 bg-muted animate-pulse" />
                                            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">rendering…</span>
                                        </div>
                                    ) : (
                                        <div className="relative p-10 border border-dashed border-muted-foreground/40 bg-background/70">
                                            <Brackets size={8} inset={-4} color="hsl(var(--foreground) / 0.7)" />
                                            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-1.5 bg-background text-[10px] tabular-nums text-muted-foreground whitespace-nowrap">
                                                {size} × {size}
                                            </span>
                                            <div
                                                className="flex items-center justify-center"
                                                style={{ color, transform: `scale(${zoom})`, transition: "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)" }}
                                                dangerouslySetInnerHTML={{ __html: getCustomizedSvg() }}
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* spec strip */}
                                <div className="flex items-center gap-4 h-9 px-3 border-t border-border text-[10px] uppercase tracking-widest text-muted-foreground tabular-nums overflow-x-auto whitespace-nowrap">
                                    <span className="flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 border border-border" style={{ backgroundColor: swatch }} />
                                        <span className="text-foreground">{color}</span>
                                    </span>
                                    <span>stroke <span className="text-foreground">{strokeWidth}</span></span>
                                    <span>viewbox <span className="text-foreground">0 0 24 24</span></span>
                                    <span className="ml-auto text-muted-foreground/50">zoom {zoom.toFixed(1)}×</span>
                                </div>
                            </div>

                            {/* ---------- output ---------- */}
                            <div className="md:col-span-5 flex flex-col font-mono min-w-0">
                                {/* format */}
                                <div className="flex border-b border-border">
                                    {tabs.map(t => (
                                        <button
                                            key={t.id}
                                            onClick={() => setActiveTab(t.id)}
                                            aria-pressed={activeTab === t.id}
                                            className={`flex-1 flex items-center justify-center gap-2 h-10 border-l first:border-l-0 border-border text-[11px] uppercase tracking-widest transition-colors cursor-pointer ${activeTab === t.id ? "bg-foreground text-background font-bold" : "text-muted-foreground hover:text-foreground hover:bg-muted/40"}`}
                                        >
                                            {t.glyph}
                                            {t.label}
                                        </button>
                                    ))}
                                </div>

                                <div className="flex flex-col gap-4 p-4 md:overflow-y-auto md:max-h-[calc(92vh-11rem)]">
                                    {/* 01 install */}
                                    <Step index="01" title="install">
                                        <div className="dark flex items-center gap-2 h-10 pl-3 pr-1 border border-code-border bg-code text-code-foreground text-[11px]">
                                            <span className="text-code-muted select-none">$</span>
                                            <code className="flex-1 min-w-0 truncate select-all">{cli}</code>
                                            <CopyButton done={copiedFormat === "CLI"} onClick={() => copyToClipboard(cli, "CLI")} label="Copy CLI command" />
                                        </div>
                                    </Step>

                                    {/* 02 source */}
                                    <Step index="02" title="source">
                                        <CodePane
                                            file={tab.file}
                                            lang={tab.lang}
                                            html={getHighlightedCodeHtml(getCodeSnippet())}
                                            copied={copiedFormat === "Snippet"}
                                            onCopy={() => copyToClipboard(getCodeSnippet(), "Snippet")}
                                            onDownload={downloadFile}
                                        />
                                    </Step>

                                    {/* 03 usage */}
                                    <Step index="03" title="usage">
                                        <CodePane
                                            file={tab.usageFile}
                                            lang="USAGE"
                                            html={getHighlightedCodeHtml(getExampleUsageSnippet())}
                                            copied={copiedFormat === "Usage"}
                                            onCopy={() => copyToClipboard(getExampleUsageSnippet(), "Usage")}
                                        />
                                    </Step>
                                </div>

                                <div className="mt-auto flex items-stretch h-10 border-t border-border text-[10px] uppercase tracking-widest">
                                    <button onClick={onClose} className="md:hidden flex-1 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer">
                                        close
                                    </button>
                                    <span className="hidden md:flex items-center px-4 text-muted-foreground/60">{tab.file}</span>
                                    <button
                                        onClick={downloadFile}
                                        className="group flex-1 md:flex-none flex items-center justify-center gap-2 px-5 border-l border-border bg-foreground text-background font-bold hover:bg-foreground/90 transition-colors cursor-pointer md:ml-auto"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" className="transition-transform group-hover:translate-y-0.5"><path d="M21 15v6H3v-6" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></svg>
                                        download .{tab.ext}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function Step({ index, title, children }: { index: string; title: string; children: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-2">
            <span className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-muted-foreground">
                <span className="text-muted-foreground/50 tabular-nums">{index}</span>
                <span className="text-foreground font-bold">{title}</span>
                <span className="flex-1 border-t border-dashed border-border" />
            </span>
            {children}
        </div>
    );
}

const CopyGlyph = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square"><rect width="13" height="13" x="9" y="9" /><path d="M5 15H3V3h12v2" /></svg>
);

function CopyButton({ done, onClick, label }: { done: boolean; onClick: () => void; label: string }) {
    return (
        <button
            type="button"
            onClick={onClick}
            title={label}
            aria-label={done ? "Copied" : label}
            className="flex items-center justify-center w-8 h-8 border border-code-border text-code-muted hover:text-code-foreground hover:bg-code-header transition-colors cursor-pointer"
        >
            {done ? <span className="text-[9px] font-bold">OK</span> : <CopyGlyph />}
        </button>
    );
}

function CodePane({ file, lang, html, copied, onCopy, onDownload }: { file: string; lang: string; html: string; copied: boolean; onCopy: () => void; onDownload?: () => void }) {
    return (
        <div className="dark border border-code-border bg-code text-code-foreground text-[11px]">
            <div className="flex items-stretch h-8 border-b border-code-border bg-code-header text-[10px] text-code-muted">
                <span className="flex items-center px-3 text-code-foreground truncate">{file}</span>
                <span className="flex items-center px-2 uppercase tracking-widest text-[9px]">{lang}</span>
                <div className="ml-auto flex">
                    {onDownload && (
                        <button type="button" onClick={onDownload} title="Download file" aria-label="Download file" className="px-2.5 border-l border-code-border uppercase tracking-widest text-[9px] hover:text-code-foreground transition-colors cursor-pointer">
                            save
                        </button>
                    )}
                    <button type="button" onClick={onCopy} title="Copy" aria-label={copied ? "Copied" : "Copy code"} className="flex items-center justify-center w-9 border-l border-code-border hover:text-code-foreground transition-colors cursor-pointer">
                        {copied ? <span className="text-[9px] font-bold">OK</span> : <CopyGlyph />}
                    </button>
                </div>
            </div>
            <div className="p-3 max-h-40 overflow-auto leading-relaxed select-text scrollbar-thin">
                <pre className="whitespace-pre" dangerouslySetInnerHTML={{ __html: html }} />
            </div>
        </div>
    );
}
