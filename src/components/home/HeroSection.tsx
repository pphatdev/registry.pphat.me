import React from "react";
import { RegistryFlow } from "./RegistryFlow";
import { TechField } from "./TechField";
import { FloatingGlyphs } from "./FloatingGlyphs";

/** The hero is always dark: the `dark` class scopes the dark theme tokens to this section. */
export function HeroSection() {
    return (
        <section id="hero" className="dark isolate relative bg-background text-foreground pt-6 sm:pt-10 pb-16 sm:pb-20 md:pb-24 overflow-hidden dock:-mt-24 dock:min-h-svh dock:flex dock:flex-col dock:justify-center dock:pt-20 dock:pb-16">
            {/* Backdrop: interactive blueprint HUD */}
            <div aria-hidden className="absolute inset-0 pointer-events-none -z-10 overflow-hidden select-none bg-background">
                <TechField className="mask-[linear-gradient(to_bottom,black_70%,transparent)]" />
                <FloatingGlyphs />
                <div className="absolute bottom-0 left-0 w-full h-px bg-linear-to-r from-transparent via-border to-transparent" />
            </div>

            <div className="container mx-auto max-w-6xl px-4 sm:px-6 relative z-10">
                {/* Page title kept for SEO and screen readers; the flow is the visual hero */}
                <h1 className="sr-only">@pphatdev/registry Documentation</h1>
                <p className="sr-only">
                    A fast CLI tool to download and manage UI components, icons, and AI agent skills on demand for Next.js, Nuxt 3, or raw SVG.
                </p>

                {/* HERO VISUAL: animated Cloud → Registry → Machine flow */}
                <RegistryFlow />
            </div>
        </section>
    );
}
