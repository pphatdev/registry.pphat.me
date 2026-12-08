import DocsSidebar from "@/components/DocsSidebar";
import { SideRulers } from "@/components/home/SideRulers";

/** Docs shell: rulers on the page edges, contents on the left, the page (with its own "on this page" rail) on the right. */
export default function DocsLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="relative pt-6 sm:pt-10 dock:-mt-24 dock:pt-12 pb-16 min-h-screen overflow-x-clip">
            <SideRulers />
            <div className="w-full px-4 sm:px-6 dock:px-24 flex flex-col md:flex-row gap-8 lg:gap-10">
                <DocsSidebar />
                {/* ruler in the gutter between contents and article */}
                <div aria-hidden className="hidden md:block relative w-10 shrink-0 self-stretch -mx-4 lg:-mx-5">
                    <SideRulers edges="left" />
                </div>
                <main className="flex-1 min-w-0">{children}</main>
            </div>
        </div>
    );
}
