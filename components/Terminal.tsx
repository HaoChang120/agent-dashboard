"use client";
import { useEffect, useRef } from "react";
import { Terminal as XTerm } from "xterm";
import { FitAddon } from "xterm-addon-fit";
import "xterm/css/xterm.css";

export default function Terminal({ agentId }: { agentId: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!hostRef.current) return;

    const term = new XTerm({
      fontFamily: "ui-monospace, Menlo, monospace",
      fontSize: 13,
      theme: {
        background: "#0a0a0d",
        foreground: "#e7e7ea",
        cursor: "#7c5cff",
        selectionBackground: "#7c5cff55",
      },
      cursorBlink: true,
      convertEol: true,
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(hostRef.current);
    fit.fit();
    term.focus();
    const focusHandler = () => term.focus();
    hostRef.current.addEventListener("click", focusHandler);

    const proto = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${location.host}/pty?agent=${encodeURIComponent(agentId)}`);
    wsRef.current = ws;

    const sendResize = () => {
      try { ws.send(`\x01RESIZE:${term.cols},${term.rows}`); } catch {}
    };
    let ro: ResizeObserver | null = null;

    ws.onmessage = (ev) => term.write(typeof ev.data === "string" ? ev.data : "");
    ws.onopen = () => {
      sendResize();
      ro = new ResizeObserver(() => { fit.fit(); sendResize(); });
      ro.observe(hostRef.current!);
    };
    ws.onclose = () => term.write("\r\n\x1b[2m[session closed]\x1b[0m\r\n");

    term.onData((d) => { if (ws.readyState === 1) ws.send(d); });

    const host = hostRef.current;
    return () => {
      try { host?.removeEventListener("click", focusHandler); } catch {}
      try { ro?.disconnect(); } catch {}
      try { ws.close(); } catch {}
      try { term.dispose(); } catch {}
    };
  }, [agentId]);

  return (
    <div
      ref={hostRef}
      className="rounded-2xl border border-edge bg-[#0a0a0d] p-3 h-[70vh] overflow-hidden"
    />
  );
}
