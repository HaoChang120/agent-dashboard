# Agent Dashboard — Multi-Agent Control Panel

A Next.js + TypeScript dashboard to launch and monitor multiple AI coding agents in parallel.

## Features
- Live **PTY terminals** (xterm.js + node-pty) streamed over WebSockets.
- Real-time agent state and usage analytics.
- Per-agent chat and terminal views.

## Run
```bash
npm install
echo "GROQ_API_KEY=your_key" > .env.local
npm run dev
```
