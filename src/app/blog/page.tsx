import type { Metadata } from "next";
import { BlogTabs, FeaturedPost, LogRule, PostLog } from "@/components/BlogLog";
import BlogHeader from "@/components/BlogHeader";
import registryPkg from "@pphatdev/registry/package.json";
import { getAllPosts, getAllCategories } from "@/lib/blog";

export const dynamic = "force-static";

export const metadata: Metadata = {
    title: "Blog",
    description: "Release notes, guides, and announcements from the @pphatdev/registry project.",
    openGraph: {
        title: "Blog | @pphatdev/registry",
        description: "Release notes, guides, and announcements from the @pphatdev/registry project.",
        type: "website",
        images: [
            {
                url: "/docs.png",
                width: 1200,
                height: 630,
                alt: "@pphatdev/registry blog",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: "Blog | @pphatdev/registry",
        description: "Release notes, guides, and announcements from the @pphatdev/registry project.",
        images: ["/docs.png"],
    },
    alternates: {
        canonical: "https://registry.pphat.me/blog",
        types: {
            "application/rss+xml": "https://registry.pphat.me/blog/rss.xml",
        },
    },
};

export default function BlogIndexPage() {
    const posts = getAllPosts();
    const categories = getAllCategories();
    const [latest, ...rest] = posts;
    const releases = posts.filter(p => p.category === "release").length;

    return (
        <div className="animate-[fade-up_0.5s_both] pb-16">
            <BlogHeader
                label="log"
                title="Release notes & updates"
                intro={<>Everything new in <code className="px-1.5 py-0.5 border border-border bg-muted/50 font-mono text-[0.85em] text-foreground">@pphatdev/registry</code>: CLI releases, workflow guides and roadmap notes.</>}
                readouts={[
                    ["entries", String(posts.length)],
                    ["releases", String(releases)],
                    ["current", `v${registryPkg.version}`],
                    ["updated", latest?.date ?? "-"],
                ]}
            />

            <BlogTabs categories={categories} total={posts.length} />

            {posts.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-border text-muted-foreground text-sm font-mono">No posts yet. Check back soon.</div>
            ) : (
                <>
                    <FeaturedPost post={latest} />
                    {rest.length > 0 && (
                        <>
                            <LogRule label="earlier" count={rest.length} />
                            <PostLog posts={rest} startIndex={1} />
                        </>
                    )}
                </>
            )}
        </div>
    );
}
