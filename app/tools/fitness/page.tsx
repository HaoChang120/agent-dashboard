"use client";
import { useEffect, useState } from "react";

type Entry = { id: string; date: string; type: string; detail: string; intensity: number };
const KEY = "fitness-log-v1";

export default function FitnessPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [type, setType] = useState("Lift");
  const [detail, setDetail] = useState("");
  const [intensity, setIntensity] = useState(7);

  useEffect(() => {
    try { setEntries(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {}
  }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(entries)); }, [entries]);

  const add = () => {
    if (!detail.trim()) return;
    setEntries([
      { id: crypto.randomUUID(), date: new Date().toISOString(), type, detail, intensity },
      ...entries,
    ]);
    setDetail("");
  };
  const del = (id: string) => setEntries(entries.filter((e) => e.id !== id));

  const week = entries.filter((e) => Date.now() - new Date(e.date).getTime() < 7 * 864e5);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Fitness Tracker</h1>
      <div className="grid grid-cols-3 gap-4">
        <div className="card rounded-2xl p-4"><div className="text-xs text-zinc-500">This week</div><div className="text-2xl font-semibold">{week.length}</div><div className="text-xs text-zinc-500">sessions</div></div>
        <div className="card rounded-2xl p-4"><div className="text-xs text-zinc-500">Avg intensity</div><div className="text-2xl font-semibold">{week.length ? (week.reduce((s, e) => s + e.intensity, 0) / week.length).toFixed(1) : "—"}</div><div className="text-xs text-zinc-500">/10</div></div>
        <div className="card rounded-2xl p-4"><div className="text-xs text-zinc-500">Total logged</div><div className="text-2xl font-semibold">{entries.length}</div></div>
      </div>

      <div className="card rounded-2xl p-5 space-y-3">
        <div className="text-sm text-zinc-400">Log a session</div>
        <div className="flex flex-wrap gap-2">
          {["Lift", "Run", "Conditioning", "Sport", "Mobility"].map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`px-3 py-1.5 rounded-full text-sm border ${type === t ? "bg-accent text-white border-accent" : "border-edge text-zinc-300 hover:border-zinc-500"}`}
            >{t}</button>
          ))}
        </div>
        <input
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          placeholder="Bench 5x5 @ 185, 3mi @ 7:30, etc."
          className="w-full bg-panel border border-edge rounded-xl px-3 py-2 outline-none focus:border-accent"
        />
        <div className="flex items-center gap-3">
          <span className="text-sm text-zinc-400 w-28">Intensity {intensity}/10</span>
          <input type="range" min={1} max={10} value={intensity} onChange={(e) => setIntensity(+e.target.value)} className="flex-1" />
          <button onClick={add} className="px-4 py-2 rounded-xl bg-accent hover:opacity-90">Log</button>
        </div>
      </div>

      <div className="space-y-2">
        {entries.map((e) => (
          <div key={e.id} className="card rounded-xl p-3 flex items-center gap-3">
            <span className="text-xs text-zinc-500 w-32">{new Date(e.date).toLocaleString()}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-edge">{e.type}</span>
            <span className="flex-1 text-sm">{e.detail}</span>
            <span className="text-xs text-zinc-400">{e.intensity}/10</span>
            <button onClick={() => del(e.id)} className="text-xs text-zinc-500 hover:text-red-400">×</button>
          </div>
        ))}
        {!entries.length && <div className="text-sm text-zinc-500">No sessions yet.</div>}
      </div>
    </div>
  );
}
