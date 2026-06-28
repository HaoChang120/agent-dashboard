"use client";
import { useEffect, useRef, useState, useCallback } from "react";

type Msg = {
  id: string;
  role: "user" | "assistant" | "system";
  text: string;
  streaming?: boolean;
};

export default function Chat({ agentId, accent }: { agentId: string; accent: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const [thinking, setThinking] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    });
  }, []);

  useEffect(() => {
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${location.host}/chat?agent=${encodeURIComponent(agentId)}`);
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);

    ws.onmessage = (ev) => {
      let msg: any;
      try { msg = JSON.parse(ev.data); } catch { return; }

      if (msg.kind === "ready") {
        // No auto-kickoff: don't burn a turn before the user types.
        return;
      }
      if (msg.kind === "assistant_start") {
        setMessages((m) => [...m, { id: msg.msgId, role: "assistant", text: "", streaming: true }]);
        setThinking(true);
        scrollToBottom();
        return;
      }
      if (msg.kind === "delta") {
        setMessages((m) => {
          const idx = m.findIndex((x) => x.id === msg.msgId);
          if (idx === -1) {
            return [...m, { id: msg.msgId, role: "assistant", text: msg.text, streaming: true }];
          }
          const next = m.slice();
          next[idx] = { ...next[idx], text: next[idx].text + msg.text };
          return next;
        });
        scrollToBottom();
        return;
      }
      if (msg.kind === "assistant_full") {
        setMessages((m) => {
          const idx = m.findIndex((x) => x.id === msg.msgId);
          if (idx === -1) {
            return [...m, { id: msg.msgId, role: "assistant", text: msg.text }];
          }
          // If streaming already filled it, skip; otherwise fill.
          if (m[idx].text.length >= msg.text.length) return m;
          const next = m.slice();
          next[idx] = { ...next[idx], text: msg.text, streaming: false };
          return next;
        });
        scrollToBottom();
        return;
      }
      if (msg.kind === "assistant_end") {
        setMessages((m) => m.map((x) => x.id === msg.msgId ? { ...x, streaming: false } : x));
        return;
      }
      if (msg.kind === "turn_end") {
        setThinking(false);
        return;
      }
      if (msg.kind === "error") {
        setMessages((m) => [...m, { id: `err-${Date.now()}`, role: "system", text: `Error: ${msg.text}` }]);
        setThinking(false);
        return;
      }
      if (msg.kind === "session_end") {
        setMessages((m) => [...m, { id: `end-${Date.now()}`, role: "system", text: "Session ended." }]);
        setThinking(false);
        return;
      }
    };

    return () => { try { ws.close(); } catch {} };
  }, [agentId, scrollToBottom]);

  const send = () => {
    const text = input.trim();
    if (!text || !connected) return;
    const ws = wsRef.current;
    if (!ws || ws.readyState !== 1) return;
    setMessages((m) => [...m, { id: `u-${Date.now()}`, role: "user", text }]);
    ws.send(JSON.stringify({ kind: "user", text }));
    setInput("");
    setThinking(true);
    scrollToBottom();
    if (taRef.current) taRef.current.style.height = "auto";
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const onInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 180) + "px";
  };

  return (
    <div className="flex flex-col h-[75vh] rounded-2xl border border-edge bg-[#0c0c10] overflow-hidden">
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-6 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-zinc-600 text-sm pt-8">
            {connected ? "Connected. Waiting for first message…" : "Connecting…"}
          </div>
        )}
        {messages.map((m) => (
          <Bubble key={m.id} msg={m} accent={accent} />
        ))}
        {thinking && (
          <div className="flex items-center gap-2 text-zinc-500 text-sm pl-1">
            <Dots />
            <span className="text-xs">thinking…</span>
          </div>
        )}
      </div>
      <div className="border-t border-edge bg-[#0a0a0d] px-3 py-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={taRef}
            value={input}
            onChange={onInput}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder={connected ? "Message…" : "Connecting…"}
            disabled={!connected}
            className="flex-1 resize-none bg-[#15151b] border border-edge rounded-2xl px-4 py-3 text-[14px] outline-none focus:border-zinc-500 placeholder-zinc-600"
          />
          <button
            onClick={send}
            disabled={!connected || !input.trim()}
            className={`shrink-0 h-11 px-4 rounded-full text-sm font-medium bg-gradient-to-br ${accent} disabled:opacity-30 disabled:cursor-not-allowed`}
          >
            Send
          </button>
        </div>
        <div className="text-[10px] text-zinc-600 mt-2 px-1">
          Enter to send · Shift+Enter newline · Close tab to end session
        </div>
      </div>
    </div>
  );
}

function Bubble({ msg, accent }: { msg: Msg; accent: string }) {
  if (msg.role === "system") {
    return (
      <div className="text-center text-xs text-zinc-500 italic">{msg.text}</div>
    );
  }
  const isUser = msg.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={
          isUser
            ? `max-w-[78%] rounded-2xl rounded-br-md px-4 py-2.5 text-[14px] leading-relaxed bg-gradient-to-br ${accent} text-white shadow-sm`
            : "max-w-[78%] rounded-2xl rounded-bl-md px-4 py-2.5 text-[14px] leading-relaxed bg-[#1a1a21] border border-edge text-zinc-100 whitespace-pre-wrap"
        }
      >
        {msg.text || (msg.streaming ? <Dots /> : "")}
      </div>
    </div>
  );
}

function Dots() {
  return (
    <span className="inline-flex gap-1">
      <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-pulse" style={{ animationDelay: "0ms" }} />
      <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-pulse" style={{ animationDelay: "150ms" }} />
      <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-pulse" style={{ animationDelay: "300ms" }} />
    </span>
  );
}
