import Link from "next/link";
import { Brackets } from "../Brackets";
import { SideRulers } from "../home/SideRulers";
import { SKILL_AGENTS } from "@/lib/skills";

const STEPS = [
    ["detect", "Finds the agents configured in your project, or uses the ones you pass with -a."],
    ["fetch", "Clones the repo and reads each SKILL.md's name and description."],
    ["write", "Copies the skill folders into each agent's skills directory."],
    ["lock", "Records the source and content hash in skills-lock.json."],
] as const;

/**
 * Where skills land: the install pipeline as four numbered steps, then a hairline table
 * of every agent the CLI supports with its `-a` id and project skills folder.
 */
export default function SkillTargets() {
    return (
        <section id="targets" className="relative py-16 sm:py-20">
            <SideRulers edges="top" />
            <div className="container mx-auto max-w-6xl px-4 sm:px-6 flex flex-col gap-10">
                <div className="flex flex-col gap-3 max-w-xl">
                    <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground">
                        <span className="text-primary">{"//"}</span> targets
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1] text-foreground">Installs where your agent looks</h2>
                    <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                        One command, {SKILL_AGENTS.length} agents. Each skill is copied into the folder its agent reads, and the lockfile keeps your team on the same revision.
                    </p>
                </div>

                {/* pipeline */}
                <ol className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border">
                    <Brackets size={10} inset={-1} />
                    {STEPS.map(([title, text], i) => (
                        <li key={title} className="flex flex-col gap-2 p-5 bg-background">
                            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                                <span className="tabular-nums text-muted-foreground/60">[{String(i + 1).padStart(2, "0")}]</span> {title}
                            </span>
                            <span className="text-[13px] leading-relaxed text-muted-foreground">{text}</span>
                        </li>
                    ))}
                </ol>

                {/* agent table */}
                <div className="relative border border-border bg-card/40">
                    <Brackets size={12} inset={-1} />
                    <div className="flex items-center gap-2 px-4 h-10 border-b border-dashed border-border font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                        <span className="text-foreground font-bold">agents</span>
                        <span className="text-muted-foreground/50">/</span>
                        <span>project directory</span>
                        <span className="ml-auto tabular-nums">{String(SKILL_AGENTS.length).padStart(2, "0")}</span>
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border font-mono">
                        {SKILL_AGENTS.map(a => (
                            <li key={a.id} className="flex items-center gap-3 px-4 h-12 bg-background text-xs">
                                <span className="font-bold text-foreground truncate">{a.name}</span>
                                <span className="ml-auto shrink-0 text-[10px] text-muted-foreground/70">-a {a.id}</span>
                                <code className="shrink-0 px-1.5 border border-border text-[10px] text-muted-foreground">{a.dir}/</code>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-muted-foreground">
                    <Link href="/docs/skills/management" className="hover:text-foreground transition-colors">
                        cli reference →
                    </Link>
                    <Link href="/docs/skills/lockfile" className="hover:text-foreground transition-colors">
                        the lockfile →
                    </Link>
                    <a href="https://github.com/pphatdev/skills" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">
                        pphatdev/skills ↗
                    </a>
                </div>
            </div>
        </section>
    );
}
