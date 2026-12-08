import DOMPurify from "dompurify";

/**
 * Sanitize an SVG string fetched from a remote source (e.g. the pphatdev/icons
 * repo on raw.githubusercontent.com) before it is injected with
 * `dangerouslySetInnerHTML`. Strips <script>, <foreignObject>, event-handler
 * attributes, and javascript: URLs so a tampered upstream file cannot execute
 * code on this origin.
 *
 * Client-only: returns "" when no DOM is available, so unsanitized markup is
 * never emitted during server rendering.
 */
export function sanitizeSvg(raw: string | undefined | null): string {
    if (!raw || typeof window === "undefined") return "";
    return DOMPurify.sanitize(raw, {
        USE_PROFILES: { svg: true, svgFilters: true },
        FORBID_TAGS: ["style", "foreignObject"],
    });
}
