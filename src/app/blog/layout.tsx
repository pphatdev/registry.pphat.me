import { SideRulers } from "@/components/home/SideRulers";

/** Blog shell: page-edge rulers; the nav stays on the left rail (dock screens), so the page starts under where the top bar was. */
export default function BlogLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="relative pt-6 sm:pt-10 dock:-mt-24 dock:pt-16 pb-16 min-h-screen overflow-x-clip">
            <SideRulers />
            <div className="container mx-auto max-w-6xl px-4 sm:px-6 w-full">{children}</div>
        </div>
    );
}
