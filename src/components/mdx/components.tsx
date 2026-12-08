import CopyCode from "@/components/CopyCode";
import DocsPre from "@/components/docs/DocsPre";
import React from "react";

/**
 * Shared MDX element styles for long-form pages (docs and blog posts):
 * numbered, anchored h2/h3; dark code blocks; note callouts; hairline tables.
 * Call `makeComponents(idMaker())` once per page so heading ids stay unique.
 */

/** Plain text of a heading's children, for its anchor id. */
function textOf(node: React.ReactNode): string {
    if (typeof node === "string" || typeof node === "number") return String(node);
    if (Array.isArray(node)) return node.map(textOf).join("");
    if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
    return "";
}
const slugify = (s: string) => s.toLowerCase().replace(/[`'"]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Hands out unique ids within one page: "options", "options-2", "options-3"… */
export function idMaker() {
    const seen = new Map<string, number>();
    return (text: string) => {
        const base = slugify(text) || "section";
        const n = (seen.get(base) ?? 0) + 1;
        seen.set(base, n);
        return n === 1 ? base : `${base}-${n}`;
    };
}

function Anchored({ as: Tag, className, children, makeId, ...rest }: { as: "h2" | "h3"; makeId: (text: string) => string } & React.HTMLAttributes<HTMLHeadingElement>) {
    const id = rest.id ?? makeId(textOf(children));
    return (
        <Tag id={id} className={`group scroll-mt-24 ${className}`} {...rest}>
            {children}
            <a href={`#${id}`} aria-label="Link to this section" className="ml-2 font-mono text-muted-foreground/40 opacity-0 group-hover:opacity-100 hover:text-primary transition-opacity no-underline">
                #
            </a>
        </Tag>
    );
}

export const makeComponents = (makeId: (text: string) => string, landing = false) => ({
    CopyCode,
    h1: (props: React.HTMLAttributes<HTMLHeadingElement>) =>
        landing ? (
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-4 text-foreground" {...props} />
        ) : (
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.08] mb-4 text-foreground" {...props} />
        ),
    h2: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
        <Anchored
            as="h2"
            makeId={makeId}
            className="flex items-baseline gap-3 mt-14 mb-4 pt-6 border-t border-border text-2xl font-bold tracking-tight text-foreground [counter-increment:h2] before:content-[counter(h2,decimal-leading-zero)] before:font-mono before:text-xs before:font-normal before:text-muted-foreground/60 before:tabular-nums"
            {...props}
        />
    ),
    h3: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
        <Anchored as="h3" makeId={makeId} className="mt-9 mb-3 text-lg font-bold tracking-tight text-foreground" {...props} />
    ),
    p: (props: React.HTMLAttributes<HTMLParagraphElement>) => (
        <p className="leading-7 not-first:mt-5 text-muted-foreground" {...props} />
    ),
    a: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
        <a className="font-medium text-foreground underline decoration-primary/60 decoration-1 underline-offset-4 hover:decoration-primary hover:decoration-2 transition-all" {...props} />
    ),
    strong: (props: React.HTMLAttributes<HTMLElement>) => <strong className="font-bold text-foreground" {...props} />,
    blockquote: (props: React.HTMLAttributes<HTMLElement>) => (
        <blockquote className="relative my-6 border border-border border-l-2 border-l-primary bg-muted/20 px-5 py-4 text-sm text-muted-foreground [&>p]:mt-0 before:content-['note'] before:block before:mb-1.5 before:font-mono before:text-[10px] before:uppercase before:tracking-widest before:text-primary" {...props} />
    ),
    ul: (props: React.HTMLAttributes<HTMLUListElement>) => (
        <ul className="my-5 flex flex-col gap-2 text-muted-foreground [&>li]:relative [&>li]:pl-5 [&>li]:before:absolute [&>li]:before:left-0 [&>li]:before:top-[0.7em] [&>li]:before:w-2 [&>li]:before:h-px [&>li]:before:bg-muted-foreground/60" {...props} />
    ),
    ol: (props: React.HTMLAttributes<HTMLOListElement>) => (
        <ol className="my-5 flex flex-col gap-2 text-muted-foreground [counter-reset:li] [&>li]:relative [&>li]:pl-8 [&>li]:[counter-increment:li] [&>li]:before:absolute [&>li]:before:left-0 [&>li]:before:content-[counter(li,decimal-leading-zero)] [&>li]:before:font-mono [&>li]:before:text-xs [&>li]:before:leading-7 [&>li]:before:text-muted-foreground/60" {...props} />
    ),
    li: (props: React.LiHTMLAttributes<HTMLLIElement>) => <li className="leading-7" {...props} />,
    code: (props: React.HTMLAttributes<HTMLElement>) => {
        if (props.className?.includes("language-")) return <code {...props} />;
        return <code className="px-1.5 py-0.5 border border-border bg-muted/50 font-mono text-[0.85em] text-foreground" {...props} />;
    },
    pre: (props: React.HTMLAttributes<HTMLPreElement>) => <DocsPre {...props} />,
    hr: (props: React.HTMLAttributes<HTMLHRElement>) => <hr className="my-8 border-0 border-t border-dashed border-border" {...props} />,
    table: (props: React.HTMLAttributes<HTMLTableElement>) => (
        <div className="relative my-6 w-full overflow-x-auto border border-border">
            <table className="w-full text-sm border-collapse" {...props} />
        </div>
    ),
    thead: (props: React.HTMLAttributes<HTMLTableSectionElement>) => <thead className="bg-muted/40" {...props} />,
    tr: (props: React.HTMLAttributes<HTMLTableRowElement>) => <tr className="border-t border-border first:border-t-0" {...props} />,
    th: (props: React.HTMLAttributes<HTMLTableCellElement>) => (
        <th className="px-4 h-9 text-left font-mono text-[10px] uppercase tracking-widest font-bold text-foreground border-l first:border-l-0 border-border whitespace-nowrap" {...props} />
    ),
    td: (props: React.HTMLAttributes<HTMLTableCellElement>) => (
        <td className="px-4 py-2.5 text-left align-top text-muted-foreground border-l first:border-l-0 border-border" {...props} />
    ),
});

