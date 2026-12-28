# REDLINE — The Contest Agents That Remember Every Trap

**ContextCon: Remember Everything · Theme 08 — Do More With Fewer Tokens**

**Live demo:** https://yousemite1226.github.io/redline-contextcon/ (static
fixture run, badge labelled honestly) · **Repo:**
https://github.com/yousemite1226/redline-contextcon

Four agents scout prize contests through one shared Meko datapack. They stop
re-reading everything every night, and they stop repeating each other's
mistakes.

> 中文摘要：四个智能体（Scout 抽取 / Auditor 红线审查 / Economist 性价比 /
> Reviewer 复核）共用一个 Meko datapack 找比赛。规则库和教训存在 datapack 里
> 按需检索，不再把全部比赛页塞进每个智能体的 prompt。对照实验：同样决策、
> 同样 100% 准确率，上下文 token 从 929,976 降到 25,886（省 97.2%）。
> 学习闭环：新陷阱先被漏掉 → 教训写入 memory → memory_promote 晋升共享
> 知识 → 全新智能体靠 context_search 召回当场拦截。

## The problem

An indie builder running a multi-agent contest-scouting pipeline hits two
walls every night:

1. **Token burn.** Contest pages are thousands of words of boilerplate with
   one decisive clause buried inside ("registration fee of USD 49",
   "connect a Solana wallet", "submit your complete chat transcripts").
   The naive pipeline stuffs every page, the whole rulebook and the full
   decision history into every agent's prompt, every time.
2. **Repeated mistakes.** One agent learns that "winner assigns exclusive
   perpetual rights" is a trap. The next agent, in a fresh session, has
   never heard of it — and walks straight in.

REDLINE makes the red lines themselves the shared memory. The rulebook is
not hard-coded into the Auditor; it lives in the datapack as retrievable
knowledge. That is why the first miss in the learning loop is real: if the
datapack doesn't know a rule, the pipeline genuinely doesn't apply it.

## Results (measured, reproducible)

`npm run benchmark` — median of 3 runs over 14 synthetic contests, each
evaluated by all 4 agents:

| | Baseline stuffing | REDLINE + Meko |
|---|---|---|
| Context tokens | 929,976 | 25,886 (**−97.2%**) |
| Decision accuracy vs answer key | 100% | 100% |
| Decisions | 3 ENTER · 4 ASK · 7 SKIP | identical |

Method, stated plainly: tokens are estimated as `ceil(chars/4)` of the exact
context string each agent would receive. Baseline = every agent receives all
14 full briefs + the full rulebook + the growing decision history. Meko mode
= each agent receives the contest's decisive sections + the top entries
`context_search` retrieves + a short handoff. Same deterministic decision
logic in both modes; accuracy scored against a hidden answer key. This is an
estimate of LLM input cost, not billing — no LLM is called anywhere in this
repo. Raw per-round results: [`results/benchmark.json`](results/benchmark.json).

The learning loop is the second measurement: a trap type absent from the
rulebook (exclusive perpetual rights assignment) is **missed** on first
contact (ENTER), written to memory, promoted to shared knowledge, and then
**caught** (SKIP) by a brand-new agent session facing the same trap in
different wording.

## Architecture

```
                ┌────────────────────────────────────────────┐
                │           ONE MEKO DATAPACK                │
                │  knowledge: red-line rulebook (9 docs)     │
                │  memory:    private lessons → promoted     │
                │  conversations: scout runs + reasoning     │
                │  artifacts: nightly report, decision report│
                │  traces:    evidence + token cost / decision│
                │  Postgres:  contest_ledger (AMP in deploy) │
                └──────▲────────▲────────▲────────▲──────────┘
                       │        │        │        │
                    Scout   Auditor  Economist Reviewer
                  extracts  red-line  value/hr  evidence
                    facts    veto               check
```

Agents hand off through the datapack, not through stuffed prompts. Every
decision is ENTER / SKIP / ASK, cites the exact clause it rests on, and
marks missing facts UNKNOWN → ASK instead of inventing them.

### How each part of Meko is used

| Datapack part | Meko tool | Job in REDLINE |
|---|---|---|
| Conversations | `conversation_create`, `conversation_add_message` | Every scout run and learning episode is a stored thread with reasoning |
| Memory (private) | `memory_add` | A reviewer's lesson starts private, tagged with the trap signal |
| Learning & promotion | `memory_promote` | Promoted lessons become shared knowledge every future agent retrieves |
| Knowledge | `knowledgebase_search`, `context_search` | The red-line rulebook as retrievable documents |
| Artifacts | `artifact_put` | Nightly scout report + decision report, content-addressed |
| Decision traces | conversation turns + `track_token_usage` | Evidence clause, cited rule IDs, context-token cost per decision |
| Postgres in context | AMP database (deployment) | `contest_ledger` table; agents query SQL instead of re-reading prose |
| Shared collaboration | one datapack, four `agent_id`s | Handoffs through shared context |

Tool names and inputs verified against
[docs.mekodata.ai/reference/mcp-server](https://docs.mekodata.ai/reference/mcp-server/)
on 2026-12-24. The client capability-probes with `tools/list` and reports
any tool a deployment doesn't expose as unavailable — it never fakes a call.

## Run it

Requires Node.js ≥ 20. Zero dependencies.

```bash
npm start          # http://localhost:4177
npm test           # 10 tests: decisions, evidence, benchmark, learning loop
npm run benchmark  # writes results/benchmark.json
```

### Fixture mode vs live Meko

Without credentials the app runs in **FIXTURE MODE — NOT LIVE MEKO** (the
badge is on the page): a local datapack simulation with the same shape as
the real tools, so judges can run everything with no account and no keys.

For live Meko, create a free account at
[cloud.mekodata.ai/signup](https://cloud.mekodata.ai/signup) (no credit
card), make a datapack and an API key (Settings → API Keys), then:

```bash
MEKO_API_KEY=... MEKO_DATAPACK_ID=... npm start
curl -X POST http://localhost:4177/api/meko/sync   # push a full run into the datapack
curl http://localhost:4177/api/meko/status          # list tools the deployment exposes
```

Sync pushes the conversation thread, per-decision token usage, context
searches, the learning-loop lesson (`memory_add` → `memory_promote`), a
knowledge-base search and the report artifact. Synthetic data only.

## Honest limitations

- **Agents are deterministic policy agents, not LLMs.** The token figures
  measure the context that *would* be sent to an LLM at each step. Wiring a
  model into each agent role is the obvious next step; the context
  engineering being measured does not change.
- **Signal extraction is pattern-based** over the brief text. It is exact on
  this synthetic set by construction; real contest pages need an LLM
  extractor (which is precisely where the retrieved slice pays off).
- **The ledger is simulated locally** (in-memory table, SQL-equivalent
  queries, same schema). In deployment it belongs in the datapack's AMP
  Postgres. We do not claim an AMP connection we have not made.
- **Live Meko sync has run end-to-end (2026-12-27).** A free Meko account
  (no card) holds datapack `redline-contextcon-yousemite1226`. Creating it
  took a workaround worth knowing: the web UI repeatedly failed with "Could
  not create the datapack", and the MCP tools deadlock on a fresh account
  (`datapack_create`/`datapack_list` require a `conversation_id`;
  `conversation_create` requires a `datapack_id`) — until you pass a freshly
  generated UUID as `conversation_id` to `datapack_create`, which the server
  accepts. `scripts/meko_live.py --datapack-id <uuid>` then ran the full
  sequence against the live MCP server with zero errors: conversation_create
  → memory_add ×5 (four red-line rules + the exclusive-rights lesson) →
  memory_promote → context_search (recalled the lesson, score 0.65) →
  artifact_put (benchmark.json) → track_token_usage →
  conversation_add_message. A follow-up unique-marker write was recalled by
  context_search seconds later, proving fresh writes are retrievable. Raw
  logs: `results/meko-live.json`, `results/meko-marker-recall.json`. The web app still defaults to labelled fixture
  mode when no API key is configured, so judges need no account.
- Expected-value figures assume an 8× skill edge over the average entrant.
  That assumption is labelled wherever the number appears.

## Layout

```
server.mjs          zero-dependency HTTP server + API
lib/data.mjs        14 synthetic contests + answer key + red-line rulebook
lib/engine.mjs      agents, fixture datapack, benchmark, learning loop, ledger
lib/meko.mjs        real Meko MCP client (streamable HTTP JSON-RPC) + sync
public/index.html   the whole UI: stats, benchmark, replay, learning loop
scripts/benchmark.mjs
test/engine.test.mjs
results/benchmark.json
screenshots/
demo/redline-demo-v1.mp4    4:30 captioned demo draft (fixture mode)
demo/presentation-v1.html   8-slide deck, self-contained
```

All contests in this repo are fictional. No real contest, person or private
data is included.
