/**
 * Client-side helpers for contributing an icon to pphatdev/icons.
 *
 * An icon in the registry is one file, `brands/<name>.json` or `regular/<name>.json`:
 * `{ name, files: [{ path: "<name>.svg", content: "<svg…>" }] }`. The repo's GitHub
 * workflow rebuilds the root brands.json / regular.json on the PR, so a contribution is
 * just that file. Style rules come from the repo's .agents/RULES.md: 48×48, a padded
 * viewBox with a rounded `currentColor` background at 0.1 opacity, `currentColor` for the
 * main colour (white allowed as the second), and a <title>.
 *
 * Everything here needs a DOM (DOMParser / DOMPurify) and runs in the browser only.
 */
import DOMPurify from "dompurify";

export const ICONS_REPO = "pphatdev/icons";
export const ICONS_BRANCH = "main";
export type SubmitCategory = "brands" | "regular";

/** GitHub rejects very long URLs; past this the PR link opens empty and the JSON is copied instead. */
export const MAX_PREFILL_URL = 7500;

const SVG_NS = "http://www.w3.org/2000/svg";
/** The registry frame around a 24-unit glyph is viewBox "-10.2941 -10.2941 44.5884 44.5884" (from RULES.md). */
const PAD_RATIO = 10.2941 / 24;
const FRAME_RATIO = 44.5884 / 24;
/** …and rounds the background with rx 15 on that 44.5884 box. */
const RX_RATIO = 15 / 44.5884;
const DRAWABLE = new Set(["path", "circle", "ellipse", "polygon", "rect", "polyline", "text"]);
const WHITE = /^(#fff|#ffffff|white|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\))$/i;
const KEEP_PAINT = /^(none|transparent|currentcolor|inherit)$/i;

export const isValidName = (name: string) => /^[a-z0-9][a-z0-9-]*$/.test(name) && !name.endsWith("-");
export const slugify = (s: string) =>
    s
        .toLowerCase()
        .replace(/\.svg$/, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

const num = (n: number) => String(+n.toFixed(4));
const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export type CheckLevel = "pass" | "warn" | "fail";
export type Check = { id: string; label: string; level: CheckLevel; note: string };

export type Analysis = {
    /** Sanitized input, or "" when it isn't an SVG. */
    clean: string;
    /** The SVG that will be submitted (fitted to the frame when `fit` is on). */
    output: string;
    checks: Check[];
    /** Title found in the input's <title>, for prefilling the form. */
    foundTitle: string | null;
    ok: boolean;
};

function parse(svg: string): SVGSVGElement | null {
    const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
    const root = doc.documentElement;
    if (doc.getElementsByTagName("parsererror").length || root.localName !== "svg") return null;
    return root as unknown as SVGSVGElement;
}

function readBox(svg: SVGSVGElement): [number, number, number, number] | null {
    const vb = svg.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number);
    if (vb && vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0) return vb as [number, number, number, number];
    const w = parseFloat(svg.getAttribute("width") ?? "");
    const h = parseFloat(svg.getAttribute("height") ?? "");
    return w > 0 && h > 0 ? [0, 0, w, h] : null;
}

/** The registry's background: a `currentColor` rect at 0.1 opacity as the first drawn child. */
function findBackground(svg: SVGSVGElement): Element | null {
    const first = [...svg.children].find(c => c.localName !== "title" && c.localName !== "desc");
    return first?.localName === "rect" && first.getAttribute("opacity") === "0.1" ? first : null;
}

/** Every paint value (fill / stroke / stop-color, attribute or inline style) in the tree. */
function paints(svg: Element): string[] {
    const out: string[] = [];
    for (const el of [svg, ...svg.querySelectorAll("*")]) {
        for (const a of ["fill", "stroke", "stop-color"]) {
            const v = el.getAttribute(a);
            if (v) out.push(v.trim());
        }
        const style = el.getAttribute("style") ?? "";
        for (const m of style.matchAll(/(?:^|;)\s*(fill|stroke|stop-color)\s*:\s*([^;]+)/gi)) out.push(m[2].trim());
    }
    return out;
}

/** Recolour to the registry palette: anything not none/white becomes currentColor. */
function recolor(svg: Element) {
    const paint = (v: string) => (KEEP_PAINT.test(v) || WHITE.test(v) || /^url\(/i.test(v) ? v : "currentColor");
    for (const el of svg.querySelectorAll("*")) {
        for (const a of ["fill", "stroke", "stop-color"]) {
            const v = el.getAttribute(a);
            if (v) el.setAttribute(a, paint(v.trim()));
        }
        // Inline paint moves to attributes; other inline styles are dropped (the registry has none).
        const style = el.getAttribute("style");
        if (style) {
            for (const m of style.matchAll(/(?:^|;)\s*(fill|stroke)\s*:\s*([^;]+)/gi)) el.setAttribute(m[1].toLowerCase(), paint(m[2].trim()));
            el.removeAttribute("style");
        }
        // Shapes with no paint of their own (and none inherited) would render black.
        if (DRAWABLE.has(el.localName) && !el.getAttribute("fill") && !el.closest("[fill]")) el.setAttribute("fill", "currentColor");
    }
}

function serializeChildren(svg: Element, skip: Set<Element>): string {
    const s = new XMLSerializer();
    return [...svg.childNodes]
        .filter(n => n.nodeType === 1 && !skip.has(n as Element))
        .map(n => s.serializeToString(n).replaceAll(` xmlns="${SVG_NS}"`, ""))
        .join("\n    ");
}

/** Fit an SVG into the registry frame: 48×48, padded square viewBox, background, title, palette. */
function fit(svg: SVGSVGElement, title: string): string {
    const bg = findBackground(svg);
    const skip = new Set<Element>([...svg.children].filter(c => c.localName === "title" || c.localName === "desc"));
    if (bg) skip.add(bg);
    recolor(svg);

    let box = readBox(svg) ?? [0, 0, 24, 24];
    if (!bg) {
        // Centre the glyph in a square, then pad it like the 24 → 44.5884 sample.
        const [x, y, w, h] = box;
        const size = Math.max(w, h);
        const offset = size / 2 + size * PAD_RATIO;
        box = [x + w / 2 - offset, y + h / 2 - offset, size * FRAME_RATIO, size * FRAME_RATIO];
    }
    const [x, y, w] = box;
    const rect = `<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(w)}" rx="${num(w * RX_RATIO)}" fill="currentColor" opacity="0.1"/>`;
    const body = serializeChildren(svg, skip);
    return `<svg width="48" height="48" viewBox="${box.map(num).join(" ")}" xmlns="${SVG_NS}">\n    ${rect}\n    <title>${escapeXml(title)}</title>${body ? `\n    ${body}` : ""}\n</svg>`;
}

/**
 * Sanitize, check and (optionally) fit an SVG for submission.
 * `taken` is the set of names already in the registry.
 */
export function analyze(input: string, opts: { name: string; title: string; fit: boolean; taken: Set<string> }): Analysis {
    const checks: Check[] = [];
    const add = (id: string, label: string, level: CheckLevel, note: string) => checks.push({ id, label, level, note });

    // Name rules apply even before an SVG is given.
    if (!opts.name) add("name", "name", "fail", "required, e.g. my-brand");
    else if (!isValidName(opts.name)) add("name", "name", "fail", "lowercase letters, digits and dashes");
    else if (opts.taken.has(opts.name)) add("name", "name", "fail", `"${opts.name}" is already in the registry`);
    else add("name", "name", "pass", `${opts.name}.json is free`);

    const raw = input.trim();
    if (!raw) {
        add("svg", "svg", "fail", "drop, pick or paste an .svg");
        return { clean: "", output: "", checks, foundTitle: null, ok: false };
    }

    const clean = DOMPurify.sanitize(raw, { USE_PROFILES: { svg: true, svgFilters: true }, FORBID_TAGS: ["style", "foreignObject"] });
    const root = clean ? parse(clean) : null;
    if (!root) {
        add("svg", "svg", "fail", "not a valid <svg> document");
        return { clean: "", output: "", checks, foundTitle: null, ok: false };
    }
    const stripped = /<script|<foreignObject|<style|\son\w+\s*=|javascript:/i.test(raw);
    add("svg", "svg", "pass", stripped ? "parsed · unsafe parts removed" : "parsed and sanitized");

    const foundTitle = root.querySelector("title")?.textContent?.trim() || null;
    const title = opts.title.trim() || foundTitle || opts.name;
    const output = opts.fit ? fit(root.cloneNode(true) as SVGSVGElement, title) : clean.trim();
    const out = parse(output) ?? root;

    // Report on what will actually be submitted.
    const box = readBox(out);
    add("viewbox", "viewBox", box ? "pass" : "fail", box ? box.map(num).join(" ") : "missing viewBox and width/height");
    const sized = out.getAttribute("width") === "48" && out.getAttribute("height") === "48";
    add("size", "48 × 48", sized ? "pass" : "warn", sized ? "registry size" : "turn on fit to registry style");
    add("frame", "background", findBackground(out) ? "pass" : "warn", findBackground(out) ? "rounded, 0.1 opacity" : "missing the 0.1 opacity backdrop");
    const hasTitle = !!out.querySelector("title")?.textContent?.trim();
    add("title", "<title>", hasTitle ? "pass" : "warn", hasTitle ? (out.querySelector("title")?.textContent ?? "") : "needed for accessibility and search");
    const off = [...new Set(paints(out).filter(v => !KEEP_PAINT.test(v) && !WHITE.test(v)))];
    add(
        "color",
        "colours",
        off.length ? "warn" : "pass",
        off.length ? `hard-coded: ${off.slice(0, 3).join(", ")}${off.length > 3 ? "…" : ""}` : "currentColor (+ white)"
    );
    const kb = new Blob([output]).size / 1024;
    add("weight", "weight", kb > 12 ? "warn" : "pass", `${kb.toFixed(1)} KB${kb > 12 ? " · consider simplifying paths" : ""}`);

    return { clean, output, checks, foundTitle, ok: !checks.some(c => c.level === "fail") };
}

/** The registry file for an icon, formatted like the existing ones. */
export const buildIconJson = (name: string, svg: string) => `${JSON.stringify({ name, files: [{ path: `${name}.svg`, content: svg }] }, null, 2)}\n`;

/**
 * GitHub's "create new file" editor, prefilled. People without write access are offered a
 * fork and a pull request from there. Past `MAX_PREFILL_URL` the content is left out.
 */
export function newFileUrl(category: SubmitCategory, name: string, json: string): { url: string; prefilled: boolean } {
    const base = `https://github.com/${ICONS_REPO}/new/${ICONS_BRANCH}/${category}?filename=${encodeURIComponent(`${name}.json`)}`;
    const full = `${base}&value=${encodeURIComponent(json)}`;
    return full.length <= MAX_PREFILL_URL ? { url: full, prefilled: true } : { url: base, prefilled: false };
}

/** An "Icon Request" issue, for people who only have a name and a link. */
export function requestIssueUrl(category: SubmitCategory, name: string, title: string) {
    const label = title || name || "[Brand/Icon Name]";
    const body = [
        "## Icon Name",
        name ? `\`${name}\`` : "",
        "",
        "## Category",
        category === "brands" ? "brand" : "regular",
        "",
        "## Icon Source / Website",
        "",
        "## Why should this icon be added?",
        "",
        "_Requested from registry.pphat.me/icons_",
    ].join("\n");
    return `https://github.com/${ICONS_REPO}/issues/new?${new URLSearchParams({ title: `Icon Request: ${label}`, labels: "enhancement,icon request", body })}`;
}
