import React from "react";

/** Same GitHub-dark palette as the icon popup's code panes. */
const COLOR = {
    comment: "#6a737d",
    string: "#a5d6ff",
    punct: "#8b949e",
    tag: "#7ee787",
    keyword: "#ff7b72",
    type: "#79c0ff",
    attr: "#d2a8ff",
    number: "#f2cc60",
} as const;

const TOKEN =
    /(<!--[\s\S]*?-->|\/\/[^\n]*)|("[^"\n]*"|'[^'\n]*')|(<\/?)([A-Za-z][\w.-]*)|(\/?>)|\b(import|from|export|default|function|return|const|setup)\b|\b([A-Z][A-Za-z0-9]*)\b|([A-Za-z_:][\w:.-]*)(?==)|\b(\d+(?:\.\d+)?)\b/g;

/**
 * Tiny server-side highlighter for the TSX / Vue / HTML / SVG snippets on the icon
 * pages. Returns React nodes (no HTML strings), so nothing is injected unescaped.
 */
export function highlight(code: string): React.ReactNode[] {
    const out: React.ReactNode[] = [];
    let last = 0;
    let k = 0;
    const span = (text: string, color: string) => <span key={k++} style={{ color }}>{text}</span>;

    for (const m of code.matchAll(TOKEN)) {
        const at = m.index ?? 0;
        if (at > last) out.push(code.slice(last, at));
        const [whole, comment, str, open, tag, close, keyword, type, attr, num] = m;
        if (comment) out.push(span(comment, COLOR.comment));
        else if (str) out.push(span(str, COLOR.string));
        else if (open) {
            out.push(span(open, COLOR.punct));
            out.push(span(tag, /^[A-Z]/.test(tag) ? COLOR.type : COLOR.tag));
        } else if (close) out.push(span(close, COLOR.punct));
        else if (keyword) out.push(span(keyword, COLOR.keyword));
        else if (type) out.push(span(type, COLOR.type));
        else if (attr) out.push(span(attr, COLOR.attr));
        else if (num) out.push(span(num, COLOR.number));
        else out.push(whole);
        last = at + whole.length;
    }
    if (last < code.length) out.push(code.slice(last));
    return out;
}
