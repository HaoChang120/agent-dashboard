import Link from "next/link";
import { agents } from "@/lib/agents";

const TOOLS = [
  { href: "/tools/fitness", icon: "🏋️", name: "Fitness Tracker", blurb: "Log lifts, runs, conditioning. Local-only.", accent: "from-orange-500 to-red-500" },
  { href: "/tools/weight", icon: "⚖️", name: "Bodyweight Monitor", blurb: "Daily weigh-ins, 30-day trend.", accent: "from-blue-500 to-cyan-500" },
];

export default function Home() {
  const cats = Array.from(new Set(agents.map((a) => a.category)));

  return (
    <div className="space-y-12">
      <section className="pt-2">
        <div className="flex items-end justify-between gap-6 flex-wrap">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight">Hey Hao.</h1>
            <p className="text-zinc-400 mt-2 max-w-xl">
              Specialist agents — each one locked to a single domain. Pick one to open a live, scoped Claude session.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="badge text-emerald-400"><span className="badge-dot" /> live</span>
            <span className="badge">{agents.length} agents</span>
          </div>
        </div>
      </section>

      {cats.map((cat) => {
        const list = agents.filter((a) => a.category === cat);
        return (
          <section key={cat}>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="section-title">{cat}</h2>
              <span className="text-xs text-zinc-600">{list.length}</span>
            </div>
            <div className="grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
              {list.map((a) => (
                <Link key={a.id} href={`/agent/${a.id}`} className="card p-5 group flex flex-col min-h-[170px]">
                  <div className="flex items-start gap-3">
                    <div className={`icon-tile bg-gradient-to-br ${a.accent}`}>
                      <span className="drop-shadow">{(a as any).icon || "◆"}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-[15px] leading-tight group-hover:text-white truncate">{a.name}</div>
                      <div className="text-[13px] text-zinc-400 mt-1 leading-snug">{a.blurb}</div>
                    </div>
                  </div>
                  <div className="mt-auto pt-4 flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider text-zinc-600">
                      {a.subagent ? "subagent" : "scoped session"}
                    </span>
                    <span className="text-zinc-600 group-hover:text-accent transition-colors text-sm">→</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}

      <section>
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="section-title">Tools</h2>
          <span className="text-xs text-zinc-600">{TOOLS.length}</span>
        </div>
        <div className="grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
          {TOOLS.map((t) => (
            <Link key={t.href} href={t.href} className="card p-5 flex flex-col min-h-[170px]">
              <div className="flex items-start gap-3">
                <div className={`icon-tile bg-gradient-to-br ${t.accent}`}>
                  <span>{t.icon}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-[15px] leading-tight truncate">{t.name}</div>
                  <div className="text-[13px] text-zinc-400 mt-1 leading-snug">{t.blurb}</div>
                </div>
              </div>
              <div className="mt-auto pt-4 flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wider text-zinc-600">local-only</span>
                <span className="text-zinc-600 text-sm">→</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
