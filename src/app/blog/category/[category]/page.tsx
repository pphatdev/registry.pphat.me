import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { BlogTabs, LogRule, PostLog } from "@/components/BlogLog";
import BlogHeader from "@/components/BlogHeader";
import {
    getAllCategories,
    getAllPosts,
    getCategoryLabel,
    getPostsByCategory,
} from "@/lib/blog";

export const dynamicParams = false;
export const dynamic = "force-static";

export function generateStaticParams() {
    return getAllCategories().map((cat) => ({ category: cat.slug }));
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ category: string }>;
}): Promise<Metadata> {
    const { category } = await params;
    const label = getCategoryLabel(category);
    return {
        title: `${label} — Blog`,
        description: `${label} from the @pphatdev/registry project.`,
        openGraph: {
            title: `${label} — Blog | @pphatdev/registry`,
            description: `${label} from the @pphatdev/registry project.`,
            type: "website",
            images: [{ url: "/docs.png", width: 1200, height: 630, alt: label }],
        },
        alternates: {
            canonical: `https://registry.pphat.me/blog/category/${category}`,
        },
    };
}

export default async function BlogCategoryPage({
    params,
}: {
    params: Promise<{ category: string }>;
}) {
    const { category } = await params;
    const posts = getPostsByCategory(category);
    if (posts.length === 0) notFound();

    const categories = getAllCategories();
    const totalCount = getAllPosts().length;
    const label = getCategoryLabel(category);

    return (
        <div className="animate-[fade-up_0.5s_both] pb-16">
            <BlogHeader
                label={`log / ${category}`}
                title={label}
                intro={<>{posts.length} entr{posts.length === 1 ? "y" : "ies"} filed under <span className="font-mono text-foreground font-bold">{label.toLowerCase()}</span>.</>}
                crumbs={[{ href: "/blog", label: "blog" }, { label: category }]}
            />
            <BlogTabs categories={categories} total={totalCount} active={category} />
            <LogRule label={label} count={posts.length} />
            <PostLog posts={posts} />
        </div>
    );
}
