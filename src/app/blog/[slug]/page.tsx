import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import type { Metadata } from "next";

import { idMaker, makeComponents } from "@/components/mdx/components";
import DocsToc from "@/components/docs/DocsToc";
import { Brackets } from "@/components/Brackets";
import { SideRulers } from "@/components/home/SideRulers";
import { CopyButton } from "@/components/CopyCommand";
import {
    formatPostDate,
    getAllPosts,
    getAllPostSlugs,
    getCategoryLabel,
    getPostBySlug,
} from "@/lib/blog";

export const dynamicParams = false;
export const dynamic = "force-static";

export function generateStaticParams() {
    return getAllPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>;
}): Promise<Metadata> {
    const { slug } = await params;
    const post = getPostBySlug(slug);

    if (!post) {
        return { title: "Not Found | @pphatdev/registry" };
    }

    const url = `https://registry.pphat.me${post.href}`;

    return {
        title: post.title,
        description: post.excerpt,
        openGraph: {
            title: `${post.title} | @pphatdev/registry`,
            description: post.excerpt,
            type: "article",
            url,
            publishedTime: post.date,
            authors: [post.author],
            tags: post.tags,
            images: [
                {
                    url: post.cover ?? "/docs.png",
                    width: 1200,
                    height: 630,
                    alt: post.title,
                },
            ],
        },
        twitter: {
            card: "summary_large_image",
            title: `${post.title} | @pphatdev/registry`,
            description: post.excerpt,
            images: [post.cover ?? "/docs.png"],
        },
        alternates: {
            canonical: url,
        },
    };
}

export default async function BlogPostPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const post = getPostBySlug(slug);
    if (!post) notFound();

    const allPosts = getAllPosts();
    const currentIndex = allPosts.findIndex((p) => p.slug === slug);
    const prevPost = currentIndex > 0 ? allPosts[currentIndex - 1] : null;
    const nextPost = currentIndex < allPosts.length - 1 ? allPosts[currentIndex + 1] : null;
    const url = `https://registry.pphat.me${post.href}`;

    const articleJsonLd = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: post.title,
        description: post.excerpt,
        url,
        mainEntityOfPage: url,
        inLanguage: "en",
        datePublished: post.date,
        dateModified: post.date,
        keywords: post.tags.join(", "),
        author: {
            "@type": "Person",
            name: post.author,
            url: "https://pphat.me",
        },
        publisher: {
            "@type": "Person",
            name: "Sophat LEAT (PPhat)",
            url: "https://pphat.me",
        },
        image: `https://registry.pphat.me${post.cover ?? "/docs.png"}`,
        articleSection: getCategoryLabel(post.category),
    };

    const words = post.content.replace(/<[^>]+>|```[\s\S]*?```/g, " ").split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.round(words / 200));
    const version = post.tags.find(t => /^v\d/.test(t));
    const meta: [string, React.ReactNode][] = [
        ["published", <time key="d" dateTime={post.date}>{post.date}</time>],
        ["read", `${minutes} min`],
        ["author", post.author],
        ["filed", <Link key="c" href={`/blog/category/${post.category}`} className="hover:underline underline-offset-4 decoration-primary">{getCategoryLabel(post.category).toLowerCase()}</Link>],
    ];

    return (
        <div className="flex gap-10 pb-20">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c"),
                }}
            />

            <article id="post-article" className="relative flex-1 min-w-0 max-w-3xl mx-auto animate-[fade-up_0.5s_both] [counter-reset:h2]">
                {/* ruler down the article's left edge */}
                <div aria-hidden className="hidden md:block absolute -left-12 inset-y-0 w-10">
                    <SideRulers edges="left" />
                </div>
                {/* header strip */}
                <div id="top" className="scroll-mt-24 flex flex-wrap items-center gap-x-4 gap-y-2 mb-8 pb-3 border-b border-dashed border-border font-mono text-[11px] text-muted-foreground">
                    <nav aria-label="Breadcrumb">
                        <ol className="flex items-center gap-2">
                            <li><Link href="/blog" className="hover:text-foreground transition-colors">blog</Link></li>
                            <li aria-hidden className="text-muted-foreground/40">/</li>
                            <li><Link href={`/blog/category/${post.category}`} className="hover:text-foreground transition-colors">{post.category}</Link></li>
                            <li aria-hidden className="text-muted-foreground/40">/</li>
                            <li className="text-foreground font-bold truncate max-w-[40vw]">{slug}</li>
                        </ol>
                    </nav>
                    <span className="ml-auto text-[10px] uppercase tracking-widest tabular-nums">{formatPostDate(post.date)}</span>
                </div>

                <header className="mb-10">
                    <span className="flex items-center gap-2 mb-3 text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                        <span className="text-primary">{"//"}</span> {getCategoryLabel(post.category)}
                        {version && <span className="px-1.5 border border-border normal-case tracking-normal text-foreground text-xs font-bold">{version}</span>}
                    </span>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.08] mb-4 text-foreground">{post.title}</h1>
                    <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">{post.excerpt}</p>

                    <dl className="relative grid grid-cols-2 sm:grid-cols-4 mt-8 border border-border bg-card/40 font-mono">
                        <Brackets size={8} inset={-1} />
                        {meta.map(([k, v], i) => (
                            <div key={k} className={`flex flex-col gap-1 px-4 py-3 min-w-0 ${i % 2 ? "border-l border-border" : ""} ${i >= 2 ? "border-t sm:border-t-0 border-border" : ""} ${i === 2 ? "sm:border-l" : ""}`}>
                                <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">{k}</dt>
                                <dd className="text-sm font-bold tabular-nums text-foreground truncate">{v}</dd>
                            </div>
                        ))}
                    </dl>
                    {post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-3 font-mono text-[10px] text-muted-foreground">
                            {post.tags.map(t => <span key={t}>#{t}</span>)}
                        </div>
                    )}
                </header>

                <div className="max-w-none">
                    <MDXRemote source={post.content} components={makeComponents(idMaker())} options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }} />
                </div>

                {/* subscribe */}
                <div className="mt-14 flex flex-wrap items-center gap-3 px-4 py-3 border border-dashed border-border font-mono text-[11px] text-muted-foreground">
                    <span className="uppercase tracking-widest text-[10px]"><span className="text-primary">{"//"}</span> follow releases</span>
                    <a href="/blog/rss.xml" className="text-foreground font-bold hover:underline underline-offset-4 decoration-primary">rss feed ↗</a>
                    <span className="text-muted-foreground/50">·</span>
                    <Link href="/docs" className="hover:text-foreground transition-colors">read the docs →</Link>
                </div>

                {/* newer / older */}
                <nav aria-label="More posts" className="relative mt-6 grid grid-cols-1 sm:grid-cols-2 border border-border font-mono">
                    <Brackets size={8} inset={-1} />
                    {prevPost ? (
                        <Link href={prevPost.href} className="flex flex-col gap-1 p-4 hover:bg-muted/30 transition-colors">
                            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">← newer · {prevPost.date}</span>
                            <span className="text-sm font-bold text-foreground">{prevPost.title}</span>
                        </Link>
                    ) : (
                        <span className="hidden sm:block" />
                    )}
                    {nextPost ? (
                        <Link href={nextPost.href} className="flex flex-col items-end gap-1 p-4 text-right border-t sm:border-t-0 sm:border-l border-border hover:bg-muted/30 transition-colors">
                            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">older · {nextPost.date} →</span>
                            <span className="text-sm font-bold text-foreground">{nextPost.title}</span>
                        </Link>
                    ) : (
                        <span className="hidden sm:block sm:border-l border-border" />
                    )}
                </nav>
            </article>

            {/* right rail */}
            <aside className="hidden xl:block w-60 shrink-0">
                <div className="sticky top-24 dock:top-8 flex flex-col gap-4">
                    <div className="relative border border-border bg-card/40 font-mono">
                        <Brackets size={8} inset={-1} />
                        <div className="flex items-center h-9 px-3 border-b border-border text-[10px] uppercase tracking-widest text-foreground font-bold">share</div>
                        <div className="dark flex items-center gap-2 h-10 pl-3 pr-1 bg-code text-code-foreground text-[11px]">
                            <code className="flex-1 min-w-0 truncate text-code-muted">{url.replace("https://", "")}</code>
                            <CopyButton text={url} label="Copy link" />
                        </div>
                    </div>
                    <div className="relative border border-border bg-card/40">
                        <Brackets size={8} inset={-1} />
                        <DocsToc articleId="post-article" />
                    </div>
                </div>
            </aside>
        </div>
    );
}
