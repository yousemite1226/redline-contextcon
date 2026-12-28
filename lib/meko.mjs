// Real Meko MCP client (streamable HTTP, JSON-RPC 2.0).
// Tool names and inputs verified against https://docs.mekodata.ai/reference/mcp-server/
// on 2026-12-24. Capability-probes with tools/list and degrades gracefully:
// a tool the deployment does not expose is reported as unavailable, never faked.

export class MekoClient {
  constructor({ url, apiKey, datapackId } = {}) {
    this.url = url || process.env.MEKO_MCP_URL || "https://mcp.mekodata.ai/mcp";
    this.apiKey = apiKey || process.env.MEKO_API_KEY || "";
    this.datapackId = datapackId || process.env.MEKO_DATAPACK_ID || "";
    this.seq = 0;
    this.tools = null;
    this.sessionId = null;
  }
  get configured() { return Boolean(this.apiKey); }

  async #rpc(method, params) {
    const headers = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (this.apiKey) headers.Authorization = `Bearer ${this.apiKey}`;
    if (this.sessionId) headers["Mcp-Session-Id"] = this.sessionId;
    const res = await fetch(this.url, {
      method: "POST",
      headers,
      body: JSON.stringify({ jsonrpc: "2.0", id: ++this.seq, method, params }),
      signal: AbortSignal.timeout(20000),
    });
    const sid = res.headers.get("mcp-session-id");
    if (sid) this.sessionId = sid;
    const text = await res.text();
    if (!res.ok) throw new Error(`Meko MCP HTTP ${res.status}: ${text.slice(0, 300)}`);
    // Streamable HTTP may answer as JSON or as an SSE frame.
    let payload = text;
    if (text.includes("data:")) {
      const line = text.split("\n").filter((l) => l.startsWith("data:")).pop();
      payload = line.slice(5).trim();
    }
    const msg = JSON.parse(payload);
    if (msg.error) throw new Error(`Meko MCP error ${msg.error.code}: ${msg.error.message}`);
    return msg.result;
  }

  async initialize() {
    const result = await this.#rpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "redline", version: "1.0.0" },
    });
    // Notification: no response expected; ignore failures.
    try {
      await fetch(this.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
          ...(this.sessionId ? { "Mcp-Session-Id": this.sessionId } : {}),
        },
        body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
        signal: AbortSignal.timeout(10000),
      });
    } catch { /* best effort */ }
    return result;
  }

  async listTools() {
    if (!this.tools) {
      const result = await this.#rpc("tools/list", {});
      this.tools = (result.tools || []).map((t) => t.name);
    }
    return this.tools;
  }

  async callTool(name, args = {}) {
    const available = await this.listTools();
    if (!available.includes(name)) {
      return { unavailable: true, tool: name, note: `Tool ${name} is not exposed by this Meko deployment; skipped, not faked.` };
    }
    const finalArgs = { ...args };
    if (this.datapackId && finalArgs.datapack_id === undefined) finalArgs.datapack_id = this.datapackId;
    const result = await this.#rpc("tools/call", { name, arguments: finalArgs });
    return result;
  }

  // Convenience wrappers matching the documented tool inputs.
  contextSearch(query, agentId = "redline-auditor") {
    return this.callTool("context_search", { query, agent_id: agentId, limit: 6 });
  }
  knowledgebaseSearch(query, agentId = "redline-auditor") {
    return this.callTool("knowledgebase_search", { query, agent_id: agentId, limit: 6 });
  }
  memoryAdd(text, agentId = "redline-reviewer", metadata = {}) {
    return this.callTool("memory_add", { text, agent_id: agentId, metadata });
  }
  memoryPromote(memoryIds, agentId = "redline-reviewer") {
    return this.callTool("memory_promote", { memory_ids: memoryIds, agent_id: agentId });
  }
  conversationCreate(title, sessionId, agentId = "redline-scout") {
    return this.callTool("conversation_create", { title, session_id: sessionId, agent_id: agentId });
  }
  conversationAddMessage(conversationId, input, output, reasoning, agentId = "redline-scout") {
    return this.callTool("conversation_add_message", {
      conversation_id: conversationId, input, output, reasoning, agent_id: agentId,
    });
  }
  artifactPut(filename, content, agentId = "redline-reviewer") {
    return this.callTool("artifact_put", {
      filename,
      content_base64: Buffer.from(content, "utf8").toString("base64"),
      content_type: "text/markdown",
      agent_id: agentId,
    });
  }
  trackTokenUsage(conversationId, name, inputTokens, outputTokens = 0) {
    return this.callTool("track_token_usage", {
      conversation_id: conversationId, name,
      input_tokens: inputTokens, output_tokens: outputTokens,
      total_tokens: inputTokens + outputTokens, model: "redline-context-estimate",
    });
  }
}

// Push one full REDLINE run into a real datapack. Only called when a key is
// configured and the user explicitly triggers sync. Synthetic data only.
export async function syncRunToMeko(client, run) {
  const log = [];
  const step = async (label, fn) => {
    try {
      const r = await fn();
      log.push({ label, ok: !r?.unavailable, detail: r?.unavailable ? r.note : "ok" });
      return r;
    } catch (err) {
      log.push({ label, ok: false, detail: String(err.message || err).slice(0, 300) });
      return null;
    }
  };

  await step("initialize", () => client.initialize());
  const tools = await step("tools/list", () => client.listTools());
  log.push({ label: "tools available", ok: Array.isArray(tools), detail: Array.isArray(tools) ? tools.join(", ") : "none" });

  const conv = await step("conversation_create", () =>
    client.conversationCreate("REDLINE nightly scout", `redline-${Date.now()}`));
  const conversationId = conv?.structuredContent?.conversation_id || conv?.conversation_id || null;

  for (const r of run.results.slice(0, 14)) {
    if (conversationId) {
      await step(`conversation_add_message:${r.contestId}`, () =>
        client.conversationAddMessage(conversationId, `Evaluate ${r.name}`, `Decision ${r.decision}`,
          r.signals.map((s) => s.signal).join(", ") || "no risk signals"));
      await step(`track_token_usage:${r.contestId}`, () =>
        client.trackTokenUsage(conversationId, `pipeline:${r.contestId}`, r.totalContextTokens, 0));
    }
    await step(`context_search:${r.contestId}`, () =>
      client.contextSearch(`${r.name} ${r.signals.map((s) => s.signal).join(" ")} red line`));
  }

  const lesson = await step("memory_add:lesson", () =>
    client.memoryAdd("LESSON: A contest whose winner must assign exclusive perpetual rights in the entry is a SKIP, however large the prize.",
      "redline-reviewer", { signals: ["exclusive-rights"], source: "redline-learning-loop" }));
  const memoryId = lesson?.structuredContent?.memory_id || lesson?.structuredContent?.id || lesson?.memory_id || null;
  if (memoryId) {
    await step("memory_promote:lesson", () => client.memoryPromote([memoryId]));
  } else {
    log.push({ label: "memory_promote:lesson", ok: false, detail: "No memory id returned by memory_add; promotion skipped, not faked." });
  }

  await step("knowledgebase_search:red-lines", () =>
    client.knowledgebaseSearch("red line free entry wallet chat logs eligibility payout"));
  await step("artifact_put:report", () =>
    client.artifactPut("nightly-scout-report.md",
      ["# REDLINE nightly scout report", "",
       ...run.results.map((r) => `- ${r.name}: **${r.decision}** (${r.signals.map((s) => s.signal).join(", ") || "clean"})`)].join("\n")));

  return log;
}
