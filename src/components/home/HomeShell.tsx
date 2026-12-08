"use client";

import React, { useState } from "react";
import { HeroSection } from "@/components/home/HeroSection";
import { FeaturedSection } from "@/components/home/FeaturedSection";
import { QuickstartSection } from "@/components/home/QuickstartSection";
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

            <QuickstartSection copyToClipboard={copyToClipboard} copiedCommand={copiedCommand} />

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
