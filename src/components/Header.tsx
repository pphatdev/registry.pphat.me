"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";
import { GithubIcon } from "./icons/github";

/** Must match the `dock` custom variant in globals.css. */
const DOCK_QUERY = "(min-width: 64rem) and (min-height: 42.5rem)";
/** Docked bar: 48px tall, 20px above the bottom edge → top = 100svh - 68px. */
const DOCK_OFFSET = 68;
/** Fixed bar sits at top-4 (16px) on ≥sm screens. */
const STICK_TOP = 16;

const links = [
    { label: "Home", href: "/", exact: true },
    { label: "Icons", href: "/icons" },
    { label: "Docs", href: "/docs" },
    { label: "Blog", href: "/blog" },
];

export default function Header() {
    const pathname = usePathname();
    const isHome = pathname === "/";
    // Home only: the bar starts docked at the bottom-center of the first screen
    // and scrolls up with the page; once it reaches the top it sticks there.
    const [stuck, setStuck] = useState(false);

    useEffect(() => {
        const dockMQ = window.matchMedia(DOCK_QUERY);
        const update = () => setStuck(dockMQ.matches && window.scrollY >= window.innerHeight - DOCK_OFFSET - STICK_TOP);
        update();
        window.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        return () => {
            window.removeEventListener("scroll", update);
            window.removeEventListener("resize", update);
        };
    }, []);

    const docked = isHome && !stuck;

    return (
        <header
            className={`fixed top-3 sm:top-4 inset-x-0 z-50 flex justify-center px-3 pointer-events-none ${docked ? "dock:absolute! dock:top-[calc(100svh-4.25rem)]!" : ""}`}
        >
            <nav
                aria-label="Main"
                className="pointer-events-auto h-12 flex items-center gap-1 p-1.5 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/20 ring-1 ring-inset ring-white/15"
            >
                {links.map((link) => {
                    const isActive = link.exact ? pathname === link.href : pathname?.startsWith(link.href);
                    return (
                        <Link
                            key={link.href}
                            href={link.href}
                            aria-current={isActive ? "page" : undefined}
                            className={`h-9 px-3.5 sm:px-4 inline-flex items-center rounded-full text-[13px] font-bold transition-colors duration-200 ${isActive
                                ? "bg-primary-foreground text-primary shadow-sm"
                                : "text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/12"
                                }`}
                        >
                            {link.label}
                        </Link>
                    );
                })}

                <span className="w-px h-5 bg-primary-foreground/25 mx-1" aria-hidden />

                <ThemeToggle className="w-9 h-9 rounded-full text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/12" />
                <a
                    href="https://github.com/pphatdev/registry"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center w-9 h-9 rounded-full text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/12 transition-colors"
                    title="GitHub"
                    aria-label="GitHub repository"
                >
                    <GithubIcon width={16} height={16} />
                </a>
            </nav>
        </header>
    );
}
