import Hero from "@/components/Hero";
import IconGrid from "@/components/IconGrid";
import IconIndex from "@/components/IconIndex";
import IconContribute from "@/components/IconContribute";
import { Metadata } from "next";
import { SITE_URL, getIconIndex } from "@/lib/icons";

export async function generateMetadata(): Promise<Metadata> {
    const count = (await getIconIndex()).length;
    const total = count ? `${count}+` : "Hundreds of";
    const description = `${total} free SVG icons and brand logos. Search, set size, stroke and color, then add any icon to Next.js (TSX), Nuxt (Vue) or plain HTML with one command: npx pphat add icon <name>.`;
    return {
        title: "Icon Studio: free SVG icons for React, Next.js and Vue",
        description,
        keywords: ["svg icons", "brand icons", "logo svg", "react icons", "nextjs icons", "vue icons", "nuxt icons", "icon library", "free icons", "icon cli"],
        alternates: { canonical: "/icons" },
        openGraph: {
            url: "/icons",
            title: "Icon Studio | @pphatdev/registry",
            description,
            images: [{ url: "/icons.png", width: 1200, height: 630, alt: "Icon Studio preview" }],
        },
        twitter: {
            card: "summary_large_image",
            title: "Icon Studio | @pphatdev/registry",
            description,
            images: ["/icons.png"],
        },
    };
}

export default async function IconsPage() {
    const icons = await getIconIndex();
    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                "@id": `${SITE_URL}/icons#page`,
                url: `${SITE_URL}/icons`,
                name: "Icon Studio",
                description: "Free SVG icons and brand logos for Next.js, Nuxt and plain HTML, added with one CLI command.",
                isPartOf: { "@type": "WebSite", name: "@pphatdev/registry", url: SITE_URL },
                mainEntity: { "@id": `${SITE_URL}/icons#list` },
            },
            {
                "@type": "ItemList",
                "@id": `${SITE_URL}/icons#list`,
                numberOfItems: icons.length,
                itemListElement: icons.map((icon, i) => ({
                    "@type": "ListItem",
                    position: i + 1,
                    name: icon.name,
                    url: `${SITE_URL}/icons/${icon.name}`,
                })),
            },
            {
                "@type": "BreadcrumbList",
                itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Registry", item: SITE_URL },
                    { "@type": "ListItem", position: 2, name: "Icons", item: `${SITE_URL}/icons` },
                ],
            },
        ],
    };

    return (
        <main className="flex-1 relative flex flex-col">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
            <Hero />
            <IconGrid />
            <IconContribute existing={icons.map(i => i.name)} />
            <IconIndex icons={icons} />
        </main>
    );
}
