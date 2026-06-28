"use client";
import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

type Entry = { id: string; date: string; lbs: number };
const KEY = "weight-log-v1";

export default function WeightPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [lbs, setLbs] = useState("");

  useEffect(() => {
    try { setEntries(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {}
  }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(entries)); }, [entries]);

  const add = () => {
    const n = parseFloat(lbs);
    if (!n || n < 50 || n > 500) return;
    setEntries([{ id: crypto.randomUUID(), date: new Date().toISOString(), lbs: n }, ...entries]);
    setLbs("");
  };
  const del = (id: string) => setEntries(entries.filter((e) => e.id !== id));

  const sorted = [...entries].sort((a, b) => +new Date(a.date) - +new Date(b.date));
  const data = sorted.slice(-30).map((e) => ({
    d: new Date(e.date).toLocaleDateString(undefined, { month: "numeric", day: "numeric" }),
    lbs: e.lbs,
  }));
  const latest = sorted.at(-1)?.lbs;
  const first = sorted.at(0)?.lbs;
  const delta = latest && first ? (latest - first).toFixed(1) : "—";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Bodyweight Monitor</h1>

      <div className="grid grid-cols-3 gap-4">
        <div className="card rounded-2xl p-4"><div className="text-xs text-zinc-500">Latest</div><div className="text-2xl font-semibold">{latest ? `${latest} lb` : "—"}</div></div>
        <div className="card rounded-2xl p-4"><div className="text-xs text-zinc-500">Δ all-time</div><div className="text-2xl font-semibold">{delta} lb</div></div>
        <div className="card rounded-2xl p-4"><div className="text-xs text-zinc-500">Entries</div><div className="text-2xl font-semibold">{entries.length}</div></div>
      </div>

      <div className="card rounded-2xl p-5 space-y-3">
        <div className="text-sm text-zinc-400">Log today's weigh-in</div>
        <div className="flex gap-2">
          <input
            value={lbs}
            onChange={(e) => setLbs(e.target.value)}
            placeholder="lbs"
            type="number"
            step="0.1"
            className="flex-1 bg-panel border border-edge rounded-xl px-3 py-2 outline-none focus:border-accent"
          />
          <button onClick={add} className="px-4 py-2 rounded-xl bg-accent hover:opacity-90">Log</button>
        </div>
      </div>

      {data.length > 1 && (
        <div className="card rounded-2xl p-5 h-72">
          <ResponsiveContainer>
            <LineChart data={data} margin={{ left: -10, right: 10, top: 10 }}>
              <CartesianGrid stroke="#1f1f24" />
              <XAxis dataKey="d" stroke="#666" fontSize={11} />
              <YAxis stroke="#666" fontSize={11} domain={["dataMin - 2", "dataMax + 2"]} />
              <Tooltip contentStyle={{ background: "#111114", border: "1px solid #1f1f24", borderRadius: 8 }} />
              <Line type="monotone" dataKey="lbs" stroke="#7c5cff" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="space-y-2">
        {sorted.slice().reverse().map((e) => (
          <div key={e.id} className="card rounded-xl p-3 flex items-center gap-3">
            <span className="text-xs text-zinc-500 w-32">{new Date(e.date).toLocaleString()}</span>
            <span className="flex-1 font-mono">{e.lbs} lb</span>
            <button onClick={() => del(e.id)} className="text-xs text-zinc-500 hover:text-red-400">×</button>
          </div>
        ))}
        {!entries.length && <div className="text-sm text-zinc-500">No weigh-ins yet.</div>}
      </div>
    </div>
  );
}
