/**
 * Build-time access to the pphatdev/icons registry for the static icon pages,
 * the icons index, the sitemap and the per-icon Open Graph images.
 * Every fetch is cached, so each file is downloaded once per build.
 */

export const ICONS_BASE = "https://raw.githubusercontent.com/pphatdev/icons/main";
export const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://registry.pphat.me";

export type IconCategory = "Brands" | "Regular";

export type IconEntry = {
    name: string;
    target: string;
    category: IconCategory;
};

export type IconDetail = IconEntry & {
    /** Human title from the SVG's <title>, falling back to the slug. */
    title: string;
    svg: string;
    viewBox: string;
};

const LISTS: [string, IconCategory][] = [
    ["brands.json", "Brands"],
    ["regular.json", "Regular"],
];

async function fetchJson<T>(url: string): Promise<T | null> {
    try {
        const res = await fetch(url, { cache: "force-cache" });
        return res.ok ? ((await res.json()) as T) : null;
    } catch {
        return null;
    }
}

let indexPromise: Promise<IconEntry[]> | null = null;

/** Every icon in the registry, sorted by name; slugs are unique. */
export function getIconIndex(): Promise<IconEntry[]> {
    indexPromise ??= (async () => {
        const lists = await Promise.all(
            LISTS.map(async ([file, category]) => {
                const rows = await fetchJson<{ name?: unknown; target?: unknown }[]>(`${ICONS_BASE}/${file}`);
                return (Array.isArray(rows) ? rows : [])
                    .filter((r): r is { name: string; target: string } => typeof r.name === "string" && typeof r.target === "string")
                    .map(r => ({ name: r.name, target: r.target, category }));
            })
        );
        const seen = new Set<string>();
        return lists
            .flat()
            .filter(i => /^[a-z0-9][a-z0-9-]*$/.test(i.name) && !seen.has(i.name) && seen.add(i.name))
            .sort((a, b) => a.name.localeCompare(b.name));
    })();
    return indexPromise;
}

/** "apachekafka" → "Apachekafka", "next-js" → "Next Js" (used only when the SVG has no <title>). */
export const prettifyName = (name: string) => name.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

const decodeEntities = (s: string) =>
    s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

export async function getIcon(name: string): Promise<IconDetail | null> {
    const entry = (await getIconIndex()).find(i => i.name === name);
    if (!entry) return null;
    const data = await fetchJson<{ files?: { content?: string }[] }>(`${ICONS_BASE}/${entry.target}`);
    const svg = data?.files?.[0]?.content?.trim() ?? "";
    const title = decodeEntities(svg.match(/<title>([^<]{1,80})<\/title>/i)?.[1]?.trim() ?? "") || prettifyName(name);
    const viewBox = svg.match(/viewBox="([^"]+)"/i)?.[1] ?? "0 0 24 24";
    return { ...entry, title, svg, viewBox };
}

/**
 * The SVG as an <img>-safe data URI. Scripts never run inside an <img>, so this is
 * safe to render on the server; `currentColor` is swapped for `ink` since an image
 * has no inherited color.
 */
export function svgDataUri(svg: string, ink: string): string {
    const painted = svg.replace(/currentColor/g, ink);
    return `data:image/svg+xml;base64,${Buffer.from(painted).toString("base64")}`;
}

/** Icons next to `name` alphabetically (wrapping), for "related" links. */
export async function getNeighbours(name: string, count: number): Promise<IconEntry[]> {
    const all = await getIconIndex();
    const at = all.findIndex(i => i.name === name);
    if (at < 0 || all.length < 2) return [];
    const out: IconEntry[] = [];
    for (let d = 1; out.length < Math.min(count, all.length - 1); d++) {
        out.push(all[(at + d) % all.length]);
        if (out.length < count && d < all.length - 1 && out.length < all.length - 1) out.push(all[(at - d + all.length) % all.length]);
    }
    return out.slice(0, count).sort((a, b) => a.name.localeCompare(b.name));
}

export const toPascalCase = (name: string) => name.replace(/(^\w|-\w)/g, s => s.replace("-", "").toUpperCase());

/* ---------- brand colors + contrast ---------- */

/** Simple Icons dataset (CC0): official brand hex per slug. Pinned to a major version. */
const SIMPLE_ICONS_DATA = "https://cdn.jsdelivr.net/npm/simple-icons@16/data/simple-icons.json";

/** Registry names whose Simple Icons slug differs. */
const BRAND_SLUG_ALIASES: Record<string, string> = {
    html: "html5",
    nextjs: "nextdotjs",
    nodejs: "nodedotjs",
    handlebarsjs: "handlebarsdotjs",
    tor: "torproject",
    mcp: "modelcontextprotocol",
    sevenzip: "7zip",
};

/** Simple Icons' own title → slug rule. */
const siSlug = (title: string) =>
    title
        .toLowerCase()
        .replace(/\+/g, "plus")
        .replace(/\./g, "dot")
        .replace(/&/g, "and")
        .normalize("NFD")
        .replace(/[^a-z0-9]/g, "");

let brandMapPromise: Promise<Map<string, string>> | null = null;

function getBrandMap(): Promise<Map<string, string>> {
    brandMapPromise ??= (async () => {
        const rows = await fetchJson<{ title: string; slug?: string; hex: string }[]>(SIMPLE_ICONS_DATA);
        const map = new Map<string, string>();
        for (const r of Array.isArray(rows) ? rows : []) {
            if (/^[0-9a-f]{6}$/i.test(r.hex)) map.set(r.slug ?? siSlug(r.title), `#${r.hex.toUpperCase()}`);
        }
        return map;
    })();
    return brandMapPromise;
}

/** Official brand color for a registry icon, e.g. "kalilinux" → "#557C94"; null when unknown. */
export async function getBrandColor(name: string): Promise<string | null> {
    const map = await getBrandMap();
    return map.get(BRAND_SLUG_ALIASES[name] ?? name.replace(/-/g, "")) ?? null;
}

const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map(i => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast ratio between two #RRGGBB colors (1–21). */
export function contrast(a: string, b: string): number {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
}

/** WCAG minimum for graphical objects such as icons. */
export const ICON_MIN_CONTRAST = 3;

/**
 * Ink that fits `surface`: the brand color when it clears 3:1 against it,
 * otherwise whichever of near-black / near-white reads better.
 */
export function fitInk(surface: string, brand: string | null): { ink: string; brand: boolean; ratio: number } {
    if (brand) {
        const ratio = contrast(brand, surface);
        if (ratio >= ICON_MIN_CONTRAST) return { ink: brand, brand: true, ratio };
    }
    const dark = "#18181B";
    const light = "#FAFAFA";
    const ink = contrast(dark, surface) >= contrast(light, surface) ? dark : light;
    return { ink, brand: false, ratio: contrast(ink, surface) };
}
