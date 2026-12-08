import { allDocSlugs, docHtmlUrl, readDoc } from "@/lib/llms";
import { FLAT_DOCS } from "@/config/docs";

export const dynamic = "force-static";
export const dynamicParams = false;

/** /llms/docs/<slug>.md, e.g. /llms/docs/icons/usage.md and /llms/docs/index.md */
export function generateStaticParams() {
    return allDocSlugs().map(slug => {
        const parts = slug.split("/");
        parts[parts.length - 1] += ".md";
        return { slug: parts };
    });
}

export async function GET(_: Request, { params }: { params: Promise<{ slug: string[] }> }) {
    const slug = (await params).slug.join("/").replace(/\.md$/, "");
    const md = readDoc(slug);
    const doc = FLAT_DOCS.find(d => d.slug === slug);
    if (!md || !doc) return new Response("Not found", { status: 404 });
    return new Response(`${md}\n\n---\nHTML version: ${docHtmlUrl(doc.href)}\n`, {
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
}
