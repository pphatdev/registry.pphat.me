"use client";

import React, { useState } from "react";
import { HeroSection } from "@/components/home/HeroSection";
import { FeaturedSection } from "@/components/home/FeaturedSection";
import { FramedContainer } from "@/components/home/FramedContainer";
import { TerminalShowcase } from "@/components/TerminalShowcase";
import { InteractivePlayground } from "@/components/home/InteractivePlayground";
import { FaqSection } from "@/components/home/FaqSection";

export default function HomeShell() {
    const [copiedCommand, setCopiedCommand] = useState<string | null>(null);

    const copyToClipboard = async (text: string, id: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedCommand(id);
            setTimeout(() => setCopiedCommand(null), 12000);
        } catch (err) {
            console.error("Failed to copy", err);
        }
    };

    return (
        <main className="flex-1 w-full flex flex-col gap-0">
            <HeroSection />

            {/* Terminal replay of the same flow, moved out of the hero */}
            <section className="relative pb-16 md:pb-20">
                <div className="container mx-auto max-w-5xl px-4 sm:px-6">
                    <FramedContainer>
                        <div className="flex flex-col items-center text-center gap-1.5 mb-6">
                            <span className="text-[11px] font-mono uppercase tracking-wider text-primary font-bold">In your terminal</span>
                            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">From install to your first icon</h2>
                        </div>
                        <TerminalShowcase
                            heroPkgManager="npm"
                            copyToClipboard={copyToClipboard}
                            copiedCommand={copiedCommand}
                        />
                    </FramedContainer>
                </div>
            </section>

            <FeaturedSection
                copyToClipboard={copyToClipboard}
                copiedCommand={copiedCommand}
            />

            <InteractivePlayground
                copyToClipboard={copyToClipboard}
                copiedCommand={copiedCommand}
            />

            <FaqSection />
        </main>
    );
}
