// Re-export the CJS catalog for client/server TS code.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const AGENTS = require("./agents.cjs");

export type Agent = {
  id: string;
  name: string;
  blurb: string;
  category: string;
  accent: string;
  icon?: string;
  topic?: string;
  subagent?: string;
  systemPrompt?: string;
  kickoff?: string;
  cwd?: string;
  disallow?: string[];
};

export const agents: Agent[] = AGENTS;
export const getAgent = (id: string): Agent | undefined => agents.find((a) => a.id === id);
