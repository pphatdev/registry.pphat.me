"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";
import { GithubIcon } from "./icons/github";
import { Brackets } from "./Brackets";
import registryPkg from "@pphatdev/registry/package.json";

const REGISTRY_VERSION = registryPkg.version;

const links = [
    { label: "Blog", href: "/blog" },
    { label: "Doc", href: "/docs" },
    { label: "Icon", href: "/icons" },
    { label: "Home", href: "/", exact: true },
];

const GITHUB_URL = "https://github.com/pphatdev/registry";
/** Numbers count down so Home (last) is 01. */
const index = (i: number) => String(links.length - i).padStart(2, "0");
/** Text rotated 90°, reading bottom → top (book-spine style). */
const VERTICAL = "[writing-mode:vertical-rl] rotate-180";

function StatusLed() {
    return (
        <span className="relative flex w-1.5 h-1.5 shrink-0" aria-hidden>
            <span className="absolute inset-0 bg-primary/60 animate-ping motion-reduce:hidden" style={{ animationDuration: "2.4s" }} />
            <span className="relative w-1.5 h-1.5 bg-primary" />
        </span>
    );
}

/**
 * Navigation.
 *  - Home on wide, tall screens (`dock` variant: ≥82rem × ≥680px): a narrow
 *    vertical rail fixed to the left edge, with text rotated 90°.
 *  - Everywhere else: a horizontal bar fixed at the top centre.
 * Both are always dark (`dark` class) to match the hero.
 */
export default function Header() {
    const pathname = usePathname();
    const isHome = pathname === "/";
    const isActive = (l: (typeof links)[number]) => (l.exact ? pathname === l.href : pathname?.startsWith(l.href));

    return (
        <>
            {/* ---------- horizontal top bar ---------- */}
            <header className={`fixed top-3 sm:top-4 inset-x-0 z-50 flex justify-center px-3 pointer-events-none ${isHome ? "dock:hidden" : ""}`}>
                <nav
                    aria-label="Main"
                    className="dark pointer-events-auto relative h-12 flex items-stretch bg-card/85 text-foreground border border-border backdrop-blur-xl shadow-lg shadow-black/30 font-mono"
                >
                    <Brackets size={8} inset={-1} />

                    <Link
                        href="/"
                        aria-label="pphat registry home"
                        className="flex items-center gap-2 pl-3.5 pr-3 sm:pr-4 text-[11px] uppercase tracking-widest hover:bg-muted/30 transition-colors"
                    >
                        <StatusLed />
                        <span className="font-extrabold text-foreground">pphat</span>
                        <span className="hidden sm:inline -ml-1.5 text-muted-foreground">/registry</span>
                        <span className="hidden md:inline border border-border px-1 text-[9px] leading-4 tracking-normal normal-case text-muted-foreground">
                            v{REGISTRY_VERSION}
                        </span>
                    </Link>

                    <span className="w-px my-3 bg-border" aria-hidden />

                    {links.map((link, i) => {
                        const active = isActive(link);
                        return (
                            <Link
                                key={link.href}
                                href={link.href}
                                aria-current={active ? "page" : undefined}
                                className={`group relative inline-flex items-center gap-1.5 px-2.5 sm:px-4 text-[11px] font-bold uppercase tracking-widest transition-colors duration-200 ${active ? "text-foreground bg-muted/60" : "text-muted-foreground hover:text-foreground hover:bg-muted/30"}`}
                            >
                                <span className={`hidden sm:inline text-[9px] tabular-nums ${active ? "text-primary" : "text-muted-foreground/50"}`}>{index(i)}</span>
                                {link.label}
                                <span
                                    aria-hidden
                                    className={`absolute inset-x-2 bottom-0 h-0.5 origin-left transition-transform duration-300 ${active ? "bg-primary scale-x-100" : "bg-muted-foreground/50 scale-x-0 group-hover:scale-x-100"}`}
                                />
                            </Link>
                        );
                    })}

                    <span className="w-px my-3 bg-border" aria-hidden />

                    <div className="flex items-center gap-0.5 px-1.5">
                        <ThemeToggle className="w-8 h-8 text-muted-foreground hover:text-foreground hover:bg-muted/50" />
                        <a
                            href={GITHUB_URL}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-center w-8 h-8 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                            title="GitHub"
                            aria-label="GitHub repository"
                        >
                            <GithubIcon width={15} height={15} />
                        </a>
                    </div>
                </nav>
            </header>

            {/* ---------- vertical rail (home, wide screens): text rotated 90° ---------- */}
            {isHome && (
                <header className="hidden dock:block fixed left-6 top-1/2 -translate-y-1/2 z-50">
                    <nav
                        aria-label="Main"
                        className="dark relative w-12 flex flex-col items-stretch bg-card/85 text-foreground border border-border backdrop-blur-xl shadow-lg shadow-black/30 font-mono"
                    >
                        <Brackets size={8} inset={-1} />

                        <div className="flex flex-col py-1">
                            {links.map((link, i) => {
                                const active = isActive(link);
                                return (
                                    <Link
                                        key={link.href}
                                        href={link.href}
                                        aria-current={active ? "page" : undefined}
                                        className={`group relative flex justify-center py-4 transition-colors duration-200 ${active ? "text-foreground bg-muted/60" : "text-muted-foreground hover:text-foreground hover:bg-muted/30"}`}
                                    >
                                        <span className={`${VERTICAL} flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em]`}>
                                            <span className={`text-[9px] tracking-normal tabular-nums ${active ? "text-primary" : "text-muted-foreground/50"}`}>{index(i)}</span>
                                            {link.label}
                                        </span>
                                        {/* left indicator: brand on the active page, neutral on hover */}
                                        <span
                                            aria-hidden
                                            className={`absolute left-0 inset-y-2 w-0.5 origin-bottom transition-transform duration-300 ${active ? "bg-primary scale-y-100" : "bg-muted-foreground/50 scale-y-0 group-hover:scale-y-100"}`}
                                        />
                                    </Link>
                                );
                            })}
                        </div>

                        <span className="h-px mx-2 bg-border" aria-hidden />

                        <div className="flex flex-col items-center gap-0.5 py-1.5">
                            <ThemeToggle className="w-8 h-8 text-muted-foreground hover:text-foreground hover:bg-muted/50" />
                            <a
                                href={GITHUB_URL}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center justify-center w-8 h-8 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                                title="GitHub"
                                aria-label="GitHub repository"
                            >
                                <GithubIcon width={15} height={15} />
                            </a>
                        </div>
                    </nav>
                </header>
            )}
        </>
    );
}
