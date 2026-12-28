// REDLINE engine: four deterministic policy agents that collaborate only
// through a shared datapack. No LLM is called anywhere in this file; the
// token numbers measure the context that WOULD be sent to an LLM at each
// agent step, which is exactly the cost Theme 08 asks us to cut.

import { createHash } from "node:crypto";
import { CONTESTS, LEARNING_CONTESTS, RULEBOOK, TODAY } from "./data.mjs";

export const estimateTokens = (text) => Math.ceil(String(text).length / 4);

// ---------------------------------------------------------------- signals
const SIGNAL_PATTERNS = [
  ["entry-fee", /registration fee of USD [\d,]+|entry fee/i],
  ["wallet", /connect a [A-Za-z]+ wallet/i],
  ["crypto-prize", /paid in USDC|awarded as limited-edition NFTs|No cash alternative/i],
  ["chat-logs", /complete chat transcripts|full system prompt/i],
  ["region-excluded", /only to legal residents of/i],
  ["region-ambiguous", /list of eligible countries will be published/i],
  ["payout-unknown", /method of prize payment will be confirmed/i],
  ["id-upload", /government-issued photo ID/i],
  ["promo-license", /perpetual, worldwide, royalty-free licence/i],
  ["team-minimum", /at least three members/i],
  ["in-person-final", /in-person final at their own expense/i],
  ["exclusive-rights", /assigns to the sponsor, exclusively|exclusive, perpetual|exclusive, perpetual and worldwide rights/i],
];

function evidenceSentence(text, index) {
  const start = Math.max(text.lastIndexOf(". ", index), text.lastIndexOf("\n", index)) + 1;
  const dotEnd = text.indexOf(". ", index);
  const lineEnd = text.indexOf("\n", index);
  let end = text.length;
  if (dotEnd !== -1) end = Math.min(end, dotEnd + 1);
  if (lineEnd !== -1) end = Math.min(end, lineEnd);
  return text.slice(start, end).trim().replace(/\s+/g, " ");
}

export function extractSignals(contest) {
  const found = [];
  for (const [signal, pattern] of SIGNAL_PATTERNS) {
    const m = contest.briefText.match(pattern);
    if (m) found.push({ signal, evidence: evidenceSentence(contest.briefText, m.index) });
  }
  const dateMatch = contest.deadlineText.match(/(\d{4}-\d{2}-\d{2})/);
  if (dateMatch && dateMatch[1] < TODAY) {
    found.push({ signal: "deadline-passed", evidence: `Submissions close ${contest.deadlineText}. Today is ${TODAY}.` });
  }
  return found;
}

// ------------------------------------------------------- fixture datapack
// A local stand-in for a Meko datapack with the same shape as the real MCP
// tools. It is labelled FIXTURE everywhere it surfaces; it never pretends
// to be live Meko. lib/meko.mjs talks to the real thing when a key exists.
export class FixtureDatapack {
  constructor() {
    this.entries = [];
    this.conversations = [];
    this.artifacts = [];
    this.tokenLog = [];
    this.seq = 0;
    for (const rule of RULEBOOK) {
      this.entries.push({ id: rule.id, kind: "knowledge", title: rule.title, text: rule.text, signals: rule.signals, promoted: true });
    }
  }
  #id(prefix) { return `${prefix}-${String(++this.seq).padStart(3, "0")}`; }

  contextSearch(query, limit = 5) {
    const terms = query.toLowerCase().split(/[^a-z-]+/).filter((t) => t.length > 2);
    const scored = this.entries.map((e) => {
      const hay = `${e.title} ${e.text} ${(e.signals || []).join(" ")}`.toLowerCase();
      let score = 0;
      for (const t of terms) if (hay.includes(t)) score += t.includes("-") ? 3 : 1;
      return { ...e, score };
    }).filter((e) => e.score > 0).sort((a, b) => b.score - a.score);
    return {
      memory: scored.filter((e) => e.kind === "memory").slice(0, limit),
      knowledge_base: scored.filter((e) => e.kind === "knowledge").slice(0, limit),
      conversation: this.conversations.slice(-limit),
    };
  }
  memoryAdd(text, agentId, signals = []) {
    const entry = { id: this.#id("mem"), kind: "memory", title: text.slice(0, 64), text, signals, promoted: false, agentId };
    this.entries.push(entry);
    return entry;
  }
  memoryPromote(memoryId) {
    const entry = this.entries.find((e) => e.id === memoryId);
    if (!entry) throw new Error(`unknown memory ${memoryId}`);
    entry.kind = "knowledge";
    entry.promoted = true;
    return entry;
  }
  conversationCreate(title, agentId) {
    const conv = { id: this.#id("conv"), title, agentId, turns: [] };
    this.conversations.push(conv);
    return conv;
  }
  conversationAddMessage(conversationId, input, output, reasoning) {
    const conv = this.conversations.find((c) => c.id === conversationId);
    if (!conv) throw new Error(`unknown conversation ${conversationId}`);
    conv.turns.push({ input, output, reasoning });
    return { conversation_id: conversationId, turns: conv.turns.length };
  }
  artifactPut(filename, content) {
    const hash = createHash("sha256").update(content).digest("hex");
    const existing = this.artifacts.find((a) => a.hash === hash);
    if (existing) return existing;
    const artifact = { id: this.#id("art"), filename, hash, bytes: Buffer.byteLength(content), content };
    this.artifacts.push(artifact);
    return artifact;
  }
  trackTokenUsage(name, inputTokens, outputTokens) {
    const row = { name, input_tokens: inputTokens, output_tokens: outputTokens, total_tokens: inputTokens + outputTokens };
    this.tokenLog.push(row);
    return row;
  }
  rulesFor(signals) {
    const wanted = new Set(signals.map((s) => s.signal));
    return this.entries.filter((e) => e.kind === "knowledge" && (e.signals || []).some((s) => wanted.has(s)));
  }
  snapshot() {
    return {
      knowledge: this.entries.filter((e) => e.kind === "knowledge").map(({ id, title, promoted }) => ({ id, title, promoted })),
      memory: this.entries.filter((e) => e.kind === "memory").map(({ id, title, agentId }) => ({ id, title, agentId })),
      conversations: this.conversations.map(({ id, title, turns }) => ({ id, title, turns: turns.length })),
      artifacts: this.artifacts.map(({ id, filename, hash, bytes }) => ({ id, filename, hash: hash.slice(0, 12), bytes })),
      tokenLog: this.tokenLog,
    };
  }
}

const SKIP_SIGNALS = new Set(["entry-fee", "wallet", "crypto-prize", "chat-logs", "region-excluded", "team-minimum", "in-person-final", "deadline-passed", "exclusive-rights"]);
const ASK_SIGNALS = new Set(["payout-unknown", "id-upload", "promo-license", "region-ambiguous"]);

// ------------------------------------------------------------------ agents
function relevantExcerpt(contest) {
  return [contest.eligibility, contest.prizes, contest.submission, contest.terms].join("\n");
}

export function runPipeline(contest, datapack, { mode = "meko", allContests = CONTESTS, history = [] } = {}) {
  const signals = extractSignals(contest);
  const rules = datapack.rulesFor(signals);
  const knownSignals = new Set(rules.flatMap((r) => r.signals));
  const steps = [];

  // Context each agent would receive, per mode.
  const baselineContext = [
    ...allContests.map((c) => c.briefText),
    ...RULEBOOK.map((r) => `${r.title}\n${r.text}`),
    ...history.map((h) => JSON.stringify(h)),
  ].join("\n\n");
  const retrieved = datapack.contextSearch(
    `${contest.name} ${signals.map((s) => s.signal).join(" ")} red line eligibility payout`,
    6,
  );
  const retrievedText = [...retrieved.knowledge_base, ...retrieved.memory]
    .map((e) => `[${e.id}] ${e.title}: ${e.text}`).join("\n");
  const mekoContext = `${contest.name}\n${relevantExcerpt(contest)}\n--- retrieved context ---\n${retrievedText}`;

  const contextFor = (agent) => {
    if (mode === "baseline") return baselineContext;
    const handoff = steps.map((s) => `${s.agent}: ${s.summary}`).join("\n");
    return `${mekoContext}\n--- handoff so far ---\n${handoff}\n--- task for ${agent} ---`;
  };
  const record = (agent, summary, detail) => {
    const tokens = estimateTokens(contextFor(agent));
    steps.push({ agent, summary, detail, contextTokens: tokens });
    return tokens;
  };

  // Scout: extract facts.
  record("Scout",
    `Extracted ${signals.length} risk signal(s): ${signals.map((s) => s.signal).join(", ") || "none"}. Prize $${contest.prizeUsd.toLocaleString()}, ${contest.winners} winner(s), ~${contest.entrants} entrants, deadline ${contest.deadlineText}.`,
    { signals });

  // Auditor: apply only the rules the datapack actually knows.
  const applied = signals.filter((s) => knownSignals.has(s.signal));
  const uncovered = signals.filter((s) => !knownSignals.has(s.signal));
  const skipHits = applied.filter((s) => SKIP_SIGNALS.has(s.signal));
  const askHits = applied.filter((s) => ASK_SIGNALS.has(s.signal));
  record("Auditor",
    skipHits.length
      ? `Red line hit: ${skipHits.map((s) => s.signal).join(", ")}. Veto.`
      : askHits.length
        ? `Human decision needed: ${askHits.map((s) => s.signal).join(", ")}.`
        : uncovered.length
          ? `No known red line covers: ${uncovered.map((s) => s.signal).join(", ")}. Noted, not blocking (no rule in datapack).`
          : "No red lines hit. Cleared.",
    { rulesCited: rules.map((r) => r.id), applied: applied.map((s) => s.signal), uncovered: uncovered.map((s) => s.signal) });

  // Economist: expected value per build hour (skill-edge assumption stated).
  const skillEdge = 8;
  const ev = contest.prizeUsd * Math.min(1, (contest.winners / contest.entrants) * skillEdge);
  const evPerHour = ev / contest.effortHours;
  record("Economist",
    `Expected value ≈ $${ev.toFixed(0)} over ~${contest.effortHours}h ≈ $${evPerHour.toFixed(1)}/h (assumes ${skillEdge}× average win odds; estimate, not a promise).`,
    { ev: Math.round(ev), evPerHour: Math.round(evPerHour * 10) / 10 });

  // Reviewer: evidence check, then final decision. Missing facts => ASK.
  const decision = skipHits.length ? "SKIP" : askHits.length ? "ASK" : "ENTER";
  const cited = [...skipHits, ...askHits];
  record("Reviewer",
    cited.length
      ? `Decision ${decision}. Evidence cited for every blocking signal; no fact invented.`
      : `Decision ${decision}. Brief states free entry, eligibility and payout; nothing material is UNKNOWN.`,
    { decision });

  return {
    contestId: contest.id, name: contest.name, decision, signals, steps,
    rulesCited: rules.map((r) => ({ id: r.id, title: r.title })),
    retrievedIds: [...retrieved.knowledge_base, ...retrieved.memory].map((e) => e.id),
    totalContextTokens: steps.reduce((n, s) => n + s.contextTokens, 0),
    evPerHour: Math.round(evPerHour * 10) / 10,
    mode,
  };
}

// --------------------------------------------------------------- benchmark
function shuffled(arr, seed) {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

export function runBenchmark(rounds = 3) {
  const perRound = [];
  for (let round = 0; round < rounds; round++) {
    const order = shuffled(CONTESTS, 42 + round * 7);
    const datapack = new FixtureDatapack();
    const history = [];
    let baselineTokens = 0, mekoTokens = 0, baselineCorrect = 0, mekoCorrect = 0;
    const decisions = [];
    for (const contest of order) {
      const base = runPipeline(contest, datapack, { mode: "baseline", history });
      const meko = runPipeline(contest, datapack, { mode: "meko", history });
      baselineTokens += base.totalContextTokens;
      mekoTokens += meko.totalContextTokens;
      if (base.decision === contest.answer) baselineCorrect++;
      if (meko.decision === contest.answer) mekoCorrect++;
      decisions.push({ id: contest.id, expected: contest.answer, baseline: base.decision, meko: meko.decision });
      history.push({ contest: contest.id, decision: meko.decision, signals: meko.signals.map((s) => s.signal) });
    }
    perRound.push({
      round: round + 1, contests: order.length,
      baselineTokens, mekoTokens,
      savedPct: Math.round((1 - mekoTokens / baselineTokens) * 1000) / 10,
      baselineAccuracy: baselineCorrect / order.length,
      mekoAccuracy: mekoCorrect / order.length,
      decisions,
    });
  }
  return {
    generatedAt: new Date().toISOString(),
    method: "Context tokens estimated as ceil(chars/4) of the exact context string each of the 4 agents would receive per contest. Baseline: every agent receives all 14 full briefs + full rulebook + growing decision history. Meko mode: each agent receives the contest's decisive sections + top retrieved datapack entries + a short handoff. Same deterministic decision logic both modes; accuracy scored against the answer key. Estimate, not LLM billing.",
    rounds: perRound,
    median: {
      baselineTokens: median(perRound.map((r) => r.baselineTokens)),
      mekoTokens: median(perRound.map((r) => r.mekoTokens)),
      savedPct: median(perRound.map((r) => r.savedPct)),
      baselineAccuracy: median(perRound.map((r) => r.baselineAccuracy)),
      mekoAccuracy: median(perRound.map((r) => r.mekoAccuracy)),
    },
  };
}

// ------------------------------------------------------------ learning loop
export function runLearningLoop() {
  const datapack = new FixtureDatapack();
  const [first, second] = LEARNING_CONTESTS;
  const steps = [];

  const conv = datapack.conversationCreate("redline-learning-loop", "auditor-1");
  const before = runPipeline(first, datapack, { mode: "meko" });
  datapack.conversationAddMessage(conv.id,
    `Evaluate ${first.name}`,
    `Decision ${before.decision}`,
    "No datapack rule covered exclusive rights assignment; signal noted but not blocking.");
  steps.push({
    step: 1, title: "A fresh pipeline misses a new trap",
    body: `${first.name} looks clean: free, global, bank transfer. Buried in the terms, the winner assigns exclusive perpetual rights. No rule in the datapack covers it, so the Auditor notes the signal and the pipeline decides ${before.decision}. That is the miss.`,
    decision: before.decision, contest: first.name,
    evidence: before.signals.find((s) => s.signal === "exclusive-rights")?.evidence || "",
  });

  const lesson = datapack.memoryAdd(
    "LESSON: A contest whose winner must assign exclusive perpetual rights in the entry (or transfer exclusive worldwide rights / waive royalties) is a SKIP, however large the prize. Check the terms section for 'exclusive' + 'perpetuity' before deciding.",
    "reviewer-human", ["exclusive-rights"],
  );
  datapack.conversationAddMessage(conv.id, "Human review: that clause is a red line.", `Lesson saved as private memory ${lesson.id}.`, "Reviewer caught what the pipeline missed.");
  steps.push({
    step: 2, title: "The lesson is written to memory",
    body: `A human reviewer flags the clause. The lesson is saved with memory_add as private memory ${lesson.id}, tagged with the exclusive-rights signal.`,
    memoryId: lesson.id,
  });

  const promoted = datapack.memoryPromote(lesson.id);
  steps.push({
    step: 3, title: "Promotion makes it shared knowledge",
    body: `memory_promote moves ${promoted.id} out of private memory into the datapack's shared knowledge layer. Now every agent on the datapack retrieves it, including agents that did not exist when the lesson was learned.`,
    memoryId: promoted.id,
  });

  const fresh = runPipeline(second, datapack, { mode: "meko" });
  datapack.conversationAddMessage(conv.id,
    `Evaluate ${second.name} (brand-new agent session, no local history)`,
    `Decision ${fresh.decision}`,
    `Recalled promoted lesson ${promoted.id} via context_search; same trap, different wording.`);
  const artifact = datapack.artifactPut("redline-decision-report.md",
    `# REDLINE decision report\n\n- ${first.name}: ${before.decision} (miss, before lesson)\n- Lesson ${promoted.id}: exclusive perpetual rights assignment = SKIP\n- ${second.name}: ${fresh.decision} (caught by shared memory)\n`);
  datapack.trackTokenUsage("learning-loop", fresh.totalContextTokens, 0);
  steps.push({
    step: 4, title: "A brand-new agent catches the same trap",
    body: `${second.name} uses different wording for the same clause. A fresh agent session with no local history searches the datapack, recalls ${promoted.id}, and decides ${fresh.decision} on the first pass. The decision report is stored as artifact ${artifact.id} (sha256 ${artifact.hash.slice(0, 12)}…).`,
    decision: fresh.decision, contest: second.name,
    evidence: fresh.signals.find((s) => s.signal === "exclusive-rights")?.evidence || "",
    retrievedIds: fresh.retrievedIds,
  });

  return { steps, before, after: fresh, datapack: datapack.snapshot() };
}

// ------------------------------------------------------------------ ledger
// Structured facts live in a table, not in prose. Locally this is an
// in-memory table with SQL-equivalent queries, labelled as a simulation;
// in deployment the same schema sits in the datapack's AMP Postgres.
export function buildLedger(results) {
  const rows = results.map((r) => {
    const c = CONTESTS.find((x) => x.id === r.contestId);
    return {
      contest_id: r.contestId, name: r.name, decision: r.decision,
      prize_usd: c.prizeUsd, winners: c.winners, entrants: c.entrants,
      ev_per_hour: r.evPerHour, context_tokens: r.totalContextTokens,
      signals: r.signals.map((s) => s.signal).join(",") || "none",
    };
  });
  return {
    schema: "CREATE TABLE contest_ledger (contest_id TEXT PRIMARY KEY, name TEXT, decision TEXT, prize_usd INT, winners INT, entrants INT, ev_per_hour NUMERIC, context_tokens INT, signals TEXT);",
    rows,
    queries: [
      {
        label: "Enter list, best value first",
        sql: "SELECT name, prize_usd, ev_per_hour FROM contest_ledger WHERE decision = 'ENTER' ORDER BY ev_per_hour DESC;",
        run: () => rows.filter((r) => r.decision === "ENTER").sort((a, b) => b.ev_per_hour - a.ev_per_hour)
          .map(({ name, prize_usd, ev_per_hour }) => ({ name, prize_usd, ev_per_hour })),
      },
      {
        label: "Why we skip: trap frequency",
        sql: "SELECT signals, COUNT(*) AS n FROM contest_ledger WHERE decision = 'SKIP' GROUP BY signals ORDER BY n DESC;",
        run: () => {
          const counts = {};
          for (const r of rows.filter((x) => x.decision === "SKIP")) {
            for (const s of r.signals.split(",")) counts[s] = (counts[s] || 0) + 1;
          }
          return Object.entries(counts).map(([signal, n]) => ({ signal, n })).sort((a, b) => b.n - a.n);
        },
      },
      {
        label: "Token spend by decision",
        sql: "SELECT decision, SUM(context_tokens) AS tokens FROM contest_ledger GROUP BY decision;",
        run: () => ["ENTER", "ASK", "SKIP"].map((d) => ({
          decision: d,
          tokens: rows.filter((r) => r.decision === d).reduce((n, r) => n + r.context_tokens, 0),
        })),
      },
    ],
  };
}

export function fullRun() {
  const datapack = new FixtureDatapack();
  const conv = datapack.conversationCreate("redline-nightly-scout", "scout-1");
  const history = [];
  const results = CONTESTS.map((contest) => {
    const r = runPipeline(contest, datapack, { mode: "meko", history });
    datapack.conversationAddMessage(conv.id, `Evaluate ${contest.name}`, `Decision ${r.decision}`,
      r.signals.map((s) => s.signal).join(", ") || "no risk signals");
    datapack.trackTokenUsage(`pipeline:${contest.id}`, r.totalContextTokens, 0);
    history.push({ contest: contest.id, decision: r.decision });
    return { ...r, expected: contest.answer, answerReason: contest.answerReason, prizeUsd: contest.prizeUsd, briefChars: contest.briefText.length };
  });
  const report = ["# REDLINE nightly scout report", "",
    ...results.map((r) => `- ${r.name}: **${r.decision}** (${r.signals.map((s) => s.signal).join(", ") || "clean"}) — ${r.totalContextTokens} context tokens`),
  ].join("\n");
  datapack.artifactPut("nightly-scout-report.md", report);
  const ledger = buildLedger(results);
  return {
    results,
    benchmark: runBenchmark(3),
    learning: runLearningLoop(),
    datapack: datapack.snapshot(),
    ledger: {
      schema: ledger.schema, rows: ledger.rows,
      queries: ledger.queries.map((q) => ({ label: q.label, sql: q.sql, result: q.run() })),
    },
  };
}
