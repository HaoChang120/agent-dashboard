const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");
const { WebSocketServer } = require("ws");
const fs = require("fs");
const path = require("path");

// Load .env.local
try {
  const envPath = path.join(__dirname, ".env.local");
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
      const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
} catch {}

const GROQ_KEY = process.env.GROQ_API_KEY;
if (!GROQ_KEY) console.warn("WARN: GROQ_API_KEY not set");

const FAST_MODEL = "llama-3.1-8b-instant";
const SMART_MODEL = "llama-3.3-70b-versatile";

const dev = process.env.NODE_ENV !== "production";
const port = parseInt(process.env.PORT || "3000", 10);
const app = next({ dev });
const handle = app.getRequestHandler();

const AGENTS = require("./lib/agents.cjs");

function pickModel(agent) {
  // Sonnet-tier agents need the bigger model; everything else uses fast 8B.
  if (agent.model && agent.model.includes("sonnet")) return SMART_MODEL;
  return FAST_MODEL;
}

async function streamGroq(messages, model, onDelta, onDone, onError, signal, attempt = 0) {
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_KEY}`,
      },
      body: JSON.stringify({ model, messages, stream: true, temperature: 0.7, max_tokens: 800 }),
      signal,
    });
    if (res.status === 429 && attempt < 2) {
      const txt = await res.text();
      const m = txt.match(/try again in ([\d.]+)s/i);
      const waitMs = m ? Math.ceil(parseFloat(m[1]) * 1000) + 500 : 6000;
      await new Promise((r) => setTimeout(r, waitMs));
      return streamGroq(messages, model, onDelta, onDone, onError, signal, attempt + 1);
    }
    if (!res.ok) {
      const txt = await res.text();
      onError(`Groq ${res.status}: ${txt}`);
      return;
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf("\n")) !== -1) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") { onDone(); return; }
        try {
          const j = JSON.parse(data);
          const delta = j.choices?.[0]?.delta?.content;
          if (delta) onDelta(delta);
        } catch {}
      }
    }
    onDone();
  } catch (e) {
    if (e.name !== "AbortError") onError(String(e));
  }
}

app.prepare().then(() => {
  const server = createServer((req, res) => handle(req, res, parse(req.url, true)));
  const wss = new WebSocketServer({ server, path: "/chat" });

  wss.on("connection", (ws, req) => {
    const url = new URL(req.url, "http://localhost");
    const agentId = url.searchParams.get("agent");
    const agent = AGENTS.find((a) => a.id === agentId);
    if (!agent) {
      ws.send(JSON.stringify({ kind: "error", text: "Agent not found." }));
      ws.close();
      return;
    }

    const send = (obj) => { try { ws.send(JSON.stringify(obj)); } catch {} };
    const model = pickModel(agent);
    const history = [];
    if (agent.systemPrompt) history.push({ role: "system", content: agent.systemPrompt });

    let abortCtrl = null;
    let msgCounter = 0;

    const trimmed = () => {
      // Keep system prompt + last 10 turns to stay under free-tier 6k TPM.
      const sys = history.filter((m) => m.role === "system");
      const rest = history.filter((m) => m.role !== "system").slice(-10);
      return [...sys, ...rest];
    };

    const runTurn = async (userText) => {
      history.push({ role: "user", content: userText });
      const msgId = `m_${Date.now()}_${++msgCounter}`;
      send({ kind: "assistant_start", msgId });
      let acc = "";
      abortCtrl = new AbortController();
      await streamGroq(
        trimmed(),
        model,
        (delta) => { acc += delta; send({ kind: "delta", text: delta, msgId }); },
        () => {
          history.push({ role: "assistant", content: acc });
          send({ kind: "assistant_end", msgId });
          send({ kind: "turn_end", isError: false });
        },
        (err) => {
          send({ kind: "error", text: err });
          send({ kind: "turn_end", isError: true });
        },
        abortCtrl.signal,
      );
    };

    send({ kind: "ready" });

    ws.on("message", (raw) => {
      let msg;
      try { msg = JSON.parse(raw.toString()); } catch { return; }
      if (msg.kind === "user" && typeof msg.text === "string") {
        runTurn(msg.text);
      } else if (msg.kind === "kickoff" && agent.kickoff) {
        const text = agent.subagent
          ? `${agent.kickoff}. (You are acting as the ${agent.subagent}; stay strictly in scope.)`
          : agent.kickoff;
        runTurn(text);
      }
    });

    ws.on("close", () => { try { abortCtrl?.abort(); } catch {} });
  });

  server.listen(port, () => {
    console.log(`Agent Dashboard ready on http://localhost:${port} (Groq: ${FAST_MODEL} / ${SMART_MODEL})`);
  });
});
