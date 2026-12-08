import "server-only";
import fs from "fs";
import path from "path";
import { DOCS_CONFIG, FLAT_DOCS } from "@/config/docs";
import { getAllPosts, getPostBySlug } from "@/lib/blog";
import { SITE_URL, getBrandColor, getIcon, getIconIndex } from "@/lib/icons";
import registryPkg from "@pphatdev/registry/package.json";

/**
 * Builds the llms.txt family (https://llmstxt.org) from the site's own sources,
 * so it never drifts from the docs, the release notes or the icon catalog:
 *  - /llms.txt            index: summary, key facts, links to every doc (as .md), releases, icons
 *  - /llms-full.txt       every doc page and release note inlined, plus the icon catalog
 *  - /llms/docs/<slug>.md one doc page as plain Markdown
 */

export const VERSION = registryPkg.version;
const DOCS_DIR = path.join(process.cwd(), "content", "docs");

export const docMdUrl = (slug: string) => `${SITE_URL}/llms/docs/${slug}.md`;
export const docHtmlUrl = (href: string) => `${SITE_URL}${href}`;

/** Apply `fn` to the prose only, leaving fenced code blocks untouched. */
function outsideFences(md: string, fn: (prose: string) => string): string {
    return md
        .split(/(^```[^\n]*\n[\s\S]*?^```[ \t]*$)/m)
        .map((part, i) => (i % 2 ? part : fn(part)))
        .join("");
}

/** Push every heading down `by` levels (outside code), so a page's H1 can nest under the file's H1. */
export const shiftHeadings = (md: string, by: number) =>
    outsideFences(md, prose => prose.replace(/^(#{1,6}) /gm, (_, h: string) => `${"#".repeat(Math.min(6, h.length + by))} `));

/** MDX → plain Markdown: <CopyCode code="…" /> becomes a shell fence (runs of them merge); other JSX is dropped. */
export function mdxToMarkdown(source: string): string {
    const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
    return outsideFences(body, prose =>
        prose
            .replace(/<CopyCode\s+code=(["'])([\s\S]*?)\1\s*\/>/g, (_, __, code: string) => "```bash\n" + code.replace(/&lt;/g, "<").replace(/&gt;/g, ">") + "\n```")
            .replace(/^\s*<\/?[A-Z][\w.]*[^>]*>\s*$/gm, "")
    )
        .replace(/```\n\s*```bash\n/g, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

export function readDoc(slug: string): string | null {
    const file = path.join(DOCS_DIR, `${slug}.mdx`);
    return fs.existsSync(file) ? mdxToMarkdown(fs.readFileSync(file, "utf8")) : null;
}

/** First prose paragraph after the page's H1, flattened to one line. */
export function docSummary(markdown: string): string {
    const body = markdown.replace(/^# .*$/m, "");
    const para = body
        .split(/\n\s*\n/)
        .map(p => p.trim())
        .find(p => p && !/^(#|```|---|\||>|-|\*|\d+\.)/.test(p));
    return (para ?? "").replace(/\s+/g, " ").replace(/\*\*/g, "").replace(/\s*🚀/g, "").slice(0, 220);
}

const releases = () => getAllPosts().filter(p => p.category === "release");

const FACTS = () => [
    `- Package: \`@pphatdev/registry\` (npm), latest version ${VERSION}`,
    "- CLI binaries (all equivalent): `pphat`, `pphatdev`, `@pphatdev/registry`; run without installing via `npx pphat <command>`",
    "- Output formats: raw SVG (`-f svg`), Next.js / React TSX (`-f nextjs`), Nuxt / Vue SFC (`-f nuxtjs`)",
    "- Assets: icons, UI components and AI agent skills (`SKILL.md`), fetched on demand from GitHub; nothing is bundled into node_modules",
    "- Project config: `pphatdev.json` at the project root (created by `pphat init`); JSON Schema at " + `${SITE_URL}/schema.json`,
    "- Skills lockfile: `skills-lock.json` (SHA-256 folder hashes) plus `.skills.json` manifest",
    "- License: MIT. Author: Sophat LEAT (PPhat), https://pphat.me",
];

const COMMANDS = [
    "```bash",
    "npx pphat init                               # create pphatdev.json (formats + output dirs)",
    "npx pphat add icon react github              # icons (alias: add-icon; legacy: pphat add <name>)",
    "npx pphat add icon react -f nuxtjs -d src/icons   # override format / dir per run",
    "npx pphat add component button card          # components (alias: add-component, add-comp)",
    "npx pphat add skill <github-repo|git-url|path>   # AI agent skills (alias: add-skill)",
    "npx pphat update skill                       # refresh skills + lockfile hashes",
    "npx pphat remove icon react                  # remove icon | component | skill (aliases: remove-icon, …)",
    "npx pphat list icons                         # browse: icons | components | skills (alias: ls)",
    "npx pphat config get icons.nextjs.dir        # read / set config values",
    "npx pphat -v                                 # version (--version also works since 1.5.1)",
    "```",
];

const GUIDANCE = [
    "- Recommend the subcommand grammar: `pphat add icon <name>`, `pphat add component <name>`, `pphat add skill <source>`, `pphat remove icon <name>`. Hyphenated forms (`add-icon`, `add-component`, …) stay supported.",
    "- Icon names are lowercase slugs (e.g. `github`, `nextjs`, `apachekafka`). Each icon has a page at `" + `${SITE_URL}/icons/<name>` + "` with its SVG source and install commands.",
    "- `remove` only deletes files an equivalent `add` would have written; missing files exit 0.",
    "- Telemetry is anonymous and opt-out: `PPHAT_TELEMETRY=0` or `--no-telemetry`.",
];

export async function buildLlmsTxt(): Promise<string> {
    const icons = await getIconIndex();
    const out: string[] = [
        "# @pphatdev/registry",
        "",
        "> On-demand CLI and web registry for frontend projects: pull vector icons, UI components and AI agent skills into Next.js (TSX), Nuxt (Vue) or plain SVG with one command, instead of installing whole libraries.",
        "",
        `Current version: ${VERSION}. Site: ${SITE_URL}. Every link below to a \`.md\` file is the plain-Markdown version of that page; the full text of all of them is in ${SITE_URL}/llms-full.txt.`,
        "",
        "## Key facts",
        "",
        ...FACTS(),
        "",
        "## Commands",
        "",
        ...COMMANDS,
        "",
        "## Guidance for AI assistants",
        "",
        ...GUIDANCE,
        "",
    ];

    for (const group of DOCS_CONFIG) {
        out.push(`## Docs: ${group.title}`, "");
        for (const doc of group.items) {
            const md = readDoc(doc.slug);
            const summary = md ? docSummary(md) : "";
            out.push(`- [${doc.title}](${docMdUrl(doc.slug)})${summary ? `: ${summary}` : ""}`);
        }
        out.push("");
    }

    out.push("## Releases", "");
    for (const post of releases()) out.push(`- [${post.title}](${SITE_URL}${post.href}) (${post.date}): ${post.excerpt}`);
    out.push("");

    out.push(
        "## Icons",
        "",
        `- [Icon Studio](${SITE_URL}/icons): search and customize all ${icons.length} icons (size, stroke, color) and copy TSX / Vue / SVG.`,
        `- Icon pages: \`${SITE_URL}/icons/<name>\`, one per icon, with the SVG source, brand color and install commands. The full name list is in llms-full.txt.`,
        "",
        "## Optional",
        "",
        `- [Full context](${SITE_URL}/llms-full.txt): every docs page, every release note and the icon catalog in one file`,
        ...getAllPosts()
            .filter(p => p.category !== "release")
            .map(p => `- [${p.title}](${SITE_URL}${p.href}): ${p.excerpt}`),
        `- [Blog RSS](${SITE_URL}/blog/rss.xml): release and guide feed`,
        `- [Config JSON Schema](${SITE_URL}/schema.json): schema for pphatdev.json`,
        "- [CLI source](https://github.com/pphatdev/registry): the npm package, README and architecture notes",
        "- [Icon source](https://github.com/pphatdev/icons): the raw icon registry (brands.json, per-icon JSON)",
        "- [npm](https://www.npmjs.com/package/@pphatdev/registry)",
        ""
    );
    return out.join("\n");
}

export async function buildLlmsFullTxt(): Promise<string> {
    const index = await getIconIndex();
    const out: string[] = [
        "# @pphatdev/registry: full context",
        "",
        "> On-demand CLI and web registry for frontend projects: pull vector icons, UI components and AI agent skills into Next.js (TSX), Nuxt (Vue) or plain SVG with one command.",
        "",
        `Version ${VERSION}. Generated from ${SITE_URL} at build time. Sections: key facts, commands, every docs page, every release note, icon catalog.`,
        "",
        "## Key facts",
        "",
        ...FACTS(),
        "",
        "## Commands",
        "",
        ...COMMANDS,
        "",
        "## Guidance for AI assistants",
        "",
        ...GUIDANCE,
        "",
    ];

    for (const [g, group] of DOCS_CONFIG.entries()) {
        for (const [i, doc] of group.items.entries()) {
            const md = readDoc(doc.slug);
            if (!md) continue;
            out.push(
                "---",
                "",
                `<!-- docs ${String(g + 1).padStart(2, "0")}.${i + 1} · ${group.title} · ${docHtmlUrl(doc.href)} -->`,
                "",
                // shift headings down one level so each page's H1 becomes an H2 in this file
                shiftHeadings(md, 1),
                ""
            );
        }
    }

    for (const post of releases()) {
        const full = getPostBySlug(post.href.split("/").pop() ?? "");
        if (!full) continue;
        out.push("---", "", `## Release: ${post.title} (${post.date})`, "", `Source: ${SITE_URL}${post.href}`, "", shiftHeadings(mdxToMarkdown(full.content), 2), "");
    }

    out.push("---", "", `## Icon catalog (${index.length})`, "", `Install any of these with \`npx pphat add icon <name>\`. Page: ${SITE_URL}/icons/<name>.`, "", "| name | title | set | brand color |", "|---|---|---|---|");
    const rows = await Promise.all(
        index.map(async entry => {
            const [icon, brand] = await Promise.all([getIcon(entry.name), getBrandColor(entry.name)]);
            return `| ${entry.name} | ${icon?.title ?? entry.name} | ${entry.category.toLowerCase()} | ${brand ?? "-"} |`;
        })
    );
    out.push(...rows, "");

    return out.join("\n");
}

export const allDocSlugs = () => FLAT_DOCS.map(d => d.slug);
