import fs from "fs";
import path from "path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import React from "react";
import { idMaker, makeComponents } from "@/components/mdx/components";
import DocsToc from "@/components/docs/DocsToc";
import DocsHero from "@/components/docs/DocsHero";
import { Brackets } from "@/components/Brackets";

import { DOCS_CONFIG, FLAT_DOCS } from "@/config/docs";
import type { Metadata } from "next";

export async function generateStaticParams() {
    return FLAT_DOCS.map((doc) => ({
        slug: doc.slug === "index" ? [] : doc.slug.split("/"),
    }));
}

export const dynamicParams = false;
export const dynamic = "force-static";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
    const resolvedParams = await params;
    const slug = resolvedParams.slug ? resolvedParams.slug.join("/") : "index";
    const docItem = FLAT_DOCS.find((item) => item.slug === slug);
    
    if (!docItem) {
        return {
            title: "Not Found | @pphatdev/registry",
        };
    }
    
    return {
        title: `${docItem.title} Docs`,
        alternates: {
            canonical: docItem.href,
            // plain-Markdown twin for AI agents (see /llms.txt)
            types: { "text/markdown": `/llms/docs/${docItem.slug}.md` },
        },
        description: `Explore documentation for ${docItem.title} on the @pphatdev/registry.`,
        openGraph: {
            title: `${docItem.title} Docs | @pphatdev/registry`,
            description: `Explore documentation for ${docItem.title} on the @pphatdev/registry.`,
            type: "article",
            images: [
                {
                    url: "/docs.png",
                    width: 1200,
                    height: 630,
                    alt: "Documentation Preview",
                },
            ],
        },
        twitter: {
            card: "summary_large_image",
            title: `${docItem.title} Docs | @pphatdev/registry`,
            description: `Explore documentation for ${docItem.title} on the @pphatdev/registry.`,
            images: ["/docs.png"],
        },
    };
}
const pad = (n: number) => String(n).padStart(2, "0");
const REPO_EDIT = "https://github.com/pphatdev/registry.pphat.me/blob/master/content/docs";

export default async function DocsPage({
    params,
}: {
    params: Promise<{ slug?: string[] }>;
}) {
    const resolvedParams = await params;
    const slug = resolvedParams.slug ? resolvedParams.slug.join("/") : "index";

    const contentPath = path.join(process.cwd(), "content", "docs", `${slug}.mdx`);

    if (!fs.existsSync(contentPath)) {
        notFound();
    }

    const source = fs.readFileSync(contentPath, "utf8");
    const dateModified = fs.statSync(contentPath).mtime.toISOString();

    // Pagination links logic
    const currentIndex = FLAT_DOCS.findIndex((item) => item.slug === slug);
    const prevDoc = currentIndex > 0 ? FLAT_DOCS[currentIndex - 1] : null;
    const nextDoc = currentIndex < FLAT_DOCS.length - 1 ? FLAT_DOCS[currentIndex + 1] : null;
    const currentDoc = FLAT_DOCS[currentIndex];
    const canonicalUrl = `https://registry.pphat.me${currentDoc?.href ?? "/docs"}`;

    const techArticleJsonLd = {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        headline: `${currentDoc?.title ?? "Introduction"} — @pphatdev/registry Docs`,
        description: `Documentation for ${currentDoc?.title ?? "@pphatdev/registry"}.`,
        url: canonicalUrl,
        mainEntityOfPage: canonicalUrl,
        inLanguage: "en",
        datePublished: "2026-07-18",
        dateModified,
        author: {
            "@type": "Person",
            name: "Sophat LEAT (PPhat)",
            url: "https://pphat.me",
        },
        publisher: {
            "@type": "Person",
            name: "Sophat LEAT (PPhat)",
            url: "https://pphat.me",
        },
        image: "https://registry.pphat.me/docs.png",
        isPartOf: { "@id": "https://registry.pphat.me/#website" },
        about: { "@id": "https://registry.pphat.me/#app" },
    };

    const groupIndex = DOCS_CONFIG.findIndex(g => g.items.some(i => i.slug === slug));
    const group = DOCS_CONFIG[groupIndex];
    const itemIndex = group ? group.items.findIndex(i => i.slug === slug) : -1;
    const sectionNo = groupIndex >= 0 ? `${pad(groupIndex + 1)}.${itemIndex + 1}` : "";
    const words = source.replace(/<[^>]+>|```[\s\S]*?```/g, " ").split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.round(words / 200));
    const updated = new Date(dateModified).toISOString().slice(0, 10);
    const crumbs = slug === "index" ? [] : slug.split("/");

    return (
        <div className="flex gap-10 pb-20">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(techArticleJsonLd).replace(/</g, "\\u003c"),
                }}
            />

            <article id="doc-article" className="flex-1 min-w-0 max-w-5xl mx-auto animate-[fade-up_0.5s_both] [counter-reset:h2]">
                {/* landing hero: inside the article so it shares the article's column */}
                {slug === "index" && <DocsHero />}

                {/* header strip */}
                <div id="top" className="scroll-mt-24 flex flex-wrap items-center gap-x-4 gap-y-2 mb-8 pb-3 border-b border-dashed border-border font-mono text-[11px] text-muted-foreground">
                    <nav aria-label="Breadcrumb">
                        <ol className="flex items-center gap-2">
                            <li><Link href="/docs" className="hover:text-foreground transition-colors">docs</Link></li>
                            {crumbs.map((c, i) => (
                                <React.Fragment key={c}>
                                    <li aria-hidden className="text-muted-foreground/40">/</li>
                                    <li className={i === crumbs.length - 1 ? "text-foreground font-bold" : ""}>{c}</li>
                                </React.Fragment>
                            ))}
                        </ol>
                    </nav>
                    <span className="ml-auto flex items-center gap-4 text-[10px] uppercase tracking-widest">
                        <span className="tabular-nums">{minutes} min read</span>
                        <span className="hidden sm:inline tabular-nums">rev {updated}</span>
                        <a href={`${REPO_EDIT}/${slug}.mdx`} target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">
                            edit ↗
                        </a>
                    </span>
                </div>

                {group && (
                    <span className="block mb-3 text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                        <span className="text-primary">{"//"}</span> {sectionNo} <span className="text-muted-foreground/50">·</span> {group.title}
                    </span>
                )}

                <div className="max-w-none">
                    <MDXRemote source={source} components={makeComponents(idMaker(), slug === "index")} options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }} />
                </div>

                {/* prev / next */}
                <nav aria-label="Pagination" className="relative mt-16 grid grid-cols-1 sm:grid-cols-2 border border-border font-mono">
                    <Brackets size={8} inset={-1} />
                    {prevDoc ? (
                        <Link href={prevDoc.href} className="group flex flex-col gap-1 p-4 hover:bg-muted/30 transition-colors">
                            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">← previous</span>
                            <span className="text-sm font-bold text-foreground">{prevDoc.title}</span>
                        </Link>
                    ) : (
                        <span className="hidden sm:block" />
                    )}
                    {nextDoc ? (
                        <Link href={nextDoc.href} className="group flex flex-col items-end gap-1 p-4 text-right border-t sm:border-t-0 sm:border-l border-border hover:bg-muted/30 transition-colors">
                            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">next →</span>
                            <span className="text-sm font-bold text-foreground">{nextDoc.title}</span>
                        </Link>
                    ) : (
                        <span className="hidden sm:block sm:border-l border-border" />
                    )}
                </nav>
            </article>

            {/* on this page */}
            <aside className="hidden xl:block w-60 shrink-0">
                <div className="sticky top-24 dock:top-8 relative border border-border bg-card/40">
                    <Brackets size={8} inset={-1} />
                    <DocsToc articleId="doc-article" />
                </div>
            </aside>
        </div>
    );
}
