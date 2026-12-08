import Link from "next/link";
import { Brackets } from "./Brackets";
import { formatPostDate, getCategoryLabel, type BlogCategory, type BlogPostMeta } from "@/lib/blog-format";

const versionOf = (post: BlogPostMeta) => post.tags.find(t => /^v\d/.test(t));

/** Segmented category tabs with counts, ending in an RSS cell. */
export function BlogTabs({ categories, total, active }: { categories: BlogCategory[]; total: number; active?: string }) {
    const tabs = [{ slug: "", label: "All", count: total, href: "/blog" }, ...categories.map(c => ({ ...c, href: `/blog/category/${c.slug}` }))];
    return (
        <nav aria-label="Categories" className="relative flex flex-wrap items-stretch border border-border bg-card/40 font-mono text-[11px] uppercase tracking-widest mb-10">
            <Brackets size={8} inset={-1} />
            {tabs.map((t, i) => {
                const on = (active ?? "") === t.slug;
                return (
                    <Link
                        key={t.href}
                        href={t.href}
                        aria-current={on ? "page" : undefined}
                        className={`flex items-center gap-2 h-10 px-4 ${i ? "border-l border-border" : ""} transition-colors ${on ? "bg-foreground text-background font-bold" : "text-muted-foreground hover:text-foreground hover:bg-muted/40"}`}
                    >
                        {t.label}
                        <span className="tabular-nums text-[10px] opacity-60">{t.count}</span>
                    </Link>
                );
            })}
            <a href="/blog/rss.xml" title="Subscribe via RSS" className="ml-auto flex items-center gap-2 h-10 px-4 border-l border-border text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" aria-hidden><path d="M4 11a9 9 0 0 1 9 9" /><path d="M4 4a16 16 0 0 1 16 16" /><rect x="4" y="18" width="2" height="2" /></svg>
                rss
            </a>
        </nav>
    );
}

/** The newest post as a bracketed lead entry: a date/meta column beside the title and excerpt. */
export function FeaturedPost({ post }: { post: BlogPostMeta }) {
    const version = versionOf(post);
    return (
        <Link href={post.href} className="group relative grid grid-cols-1 md:grid-cols-[13rem_minmax(0,1fr)] border border-border bg-card/40 hover:bg-muted/30 transition-colors mb-12">
            <Brackets size={12} inset={-1} />
            <div className="flex md:flex-col justify-between gap-4 p-5 border-b md:border-b-0 md:border-r border-border font-mono">
                <div className="flex flex-col gap-1">
                    <span className="text-[9px] uppercase tracking-widest text-muted-foreground">current</span>
                    <time dateTime={post.date} className="text-lg font-bold tabular-nums text-foreground">{post.date}</time>
                </div>
                <div className="flex flex-col items-end md:items-start gap-2 text-[10px] uppercase tracking-widest text-muted-foreground">
                    <span><span className="text-primary">{"//"}</span> {getCategoryLabel(post.category)}</span>
                    {version && <span className="px-1.5 border border-border text-foreground normal-case tracking-normal text-xs font-bold">{version}</span>}
                </div>
            </div>
            <div className="flex flex-col gap-3 p-5 sm:p-7">
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-foreground">{post.title}</h2>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">{post.excerpt}</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-2 font-mono text-[10px] text-muted-foreground">
                    {post.tags.map(t => <span key={t}>#{t}</span>)}
                    <span className="ml-auto text-xs font-bold text-foreground inline-flex items-center gap-2">
                        <span className="w-6 h-px bg-primary" />
                        read
                        <span className="transition-transform group-hover:translate-x-0.5">→</span>
                    </span>
                </div>
            </div>
        </Link>
    );
}

/** git-log style timeline: date column, a spine with square nodes, then title, excerpt and tags. */
export function PostLog({ posts, startIndex = 0 }: { posts: BlogPostMeta[]; startIndex?: number }) {
    if (!posts.length) return null;
    return (
        <ol className="relative">
            <span aria-hidden className="absolute top-2 bottom-2 left-[7.25rem] sm:left-[9.25rem] w-px bg-border" />
            {posts.map((post, i) => {
                const version = versionOf(post);
                return (
                    <li key={post.slug}>
                        <Link href={post.href} className="group relative grid grid-cols-[6.5rem_1.5rem_minmax(0,1fr)] sm:grid-cols-[8.5rem_1.5rem_minmax(0,1fr)] gap-x-0 py-6 hover:bg-muted/20 transition-colors">
                            <div className="flex flex-col items-end gap-1 pr-4 font-mono">
                                <time dateTime={post.date} className="text-xs font-bold tabular-nums text-foreground">{post.date}</time>
                                <span className="text-[9px] uppercase tracking-widest text-muted-foreground/70 tabular-nums">#{String(startIndex + i + 1).padStart(3, "0")}</span>
                            </div>
                            <span aria-hidden className="relative flex justify-center pt-1">
                                <span className="w-2.5 h-2.5 border border-muted-foreground/60 bg-background group-hover:bg-primary group-hover:border-primary transition-colors" />
                            </span>
                            <div className="flex flex-col gap-2 pl-3 pr-2 min-w-0">
                                <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                                    {getCategoryLabel(post.category)}
                                    {version && <span className="px-1 border border-border normal-case tracking-normal text-foreground">{version}</span>}
                                    <span className="hidden sm:inline text-muted-foreground/50 normal-case tracking-normal">{formatPostDate(post.date)}</span>
                                </span>
                                <h3 className="text-lg font-bold leading-snug text-foreground group-hover:underline underline-offset-4 decoration-primary">{post.title}</h3>
                                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">{post.excerpt}</p>
                                {post.tags.length > 0 && (
                                    <span className="flex flex-wrap gap-x-3 font-mono text-[10px] text-muted-foreground/70">
                                        {post.tags.map(t => <span key={t}>#{t}</span>)}
                                    </span>
                                )}
                            </div>
                        </Link>
                    </li>
                );
            })}
        </ol>
    );
}

/** Section rule with a label and count, used above the log. */
export function LogRule({ label, count }: { label: string; count: number }) {
    return (
        <div className="flex items-center gap-3 mb-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            <span className="text-foreground font-bold">{label}</span>
            <span className="flex-1 border-t border-dashed border-border" />
            <span className="tabular-nums">{count} entr{count === 1 ? "y" : "ies"}</span>
        </div>
    );
}
