import Link from "next/link";
import { notFound } from "next/navigation";
import { getAgent } from "@/lib/agents";
import Chat from "@/components/Chat";

export default function AgentPage({ params }: { params: { id: string } }) {
  const agent = getAgent(params.id);
  if (!agent) return notFound();
  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <Link href="/" className="text-sm text-zinc-500 hover:text-white inline-flex items-center gap-1">
        <span>←</span> back
      </Link>
      <div className="flex items-center gap-4">
        <div className={`icon-tile bg-gradient-to-br ${agent.accent}`}>
          <span>{agent.icon || "◆"}</span>
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold leading-tight truncate">{agent.name}</h1>
          <p className="text-sm text-zinc-400 mt-0.5">{agent.blurb}</p>
        </div>
      </div>
      <Chat agentId={agent.id} accent={agent.accent} />
    </div>
  );
}
