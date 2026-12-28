# ContextCon submission draft — REDLINE

> Draft only. Nothing here has been submitted, published or registered.
> Deadline: 2027-01-17 23:59 PT = 2027-01-18 15:59 Asia/Shanghai.
> HackerEarth registration done (LinkedIn optional, left blank); email
> verification returned 403 and is still unconfirmed — resolve before
> submitting.

## Title

REDLINE — The Contest Agents That Remember Every Trap

## Theme

08 — Token Efficiency: Do More With Fewer Tokens
(secondary strength: 07 auditability — every decision replays with evidence)

## One-line summary

Four agents scout prize contests through one shared Meko datapack: same
decisions, same 100% accuracy, 97.2% fewer context tokens — and a trap
learned once is never fallen for again.

## Short description (for the submission form)

Indie builders running multi-agent pipelines burn tokens re-reading the
same pages every night, and their agents repeat each other's mistakes
because lessons die with the session. REDLINE is a contest-scouting team —
Scout, Auditor, Economist, Reviewer — that collaborates only through one
Meko datapack. The red-line rulebook (free entry only, no wallet binding,
no chat-log handovers, confirmed eligibility, known payout…) lives in the
datapack as retrievable knowledge, not hard-coded prompts. Each agent gets
the decisive sections of a brief plus the slice context_search retrieves,
instead of all 14 briefs + rulebook + history stuffed into every prompt.

Measured over 14 synthetic contests with a hidden answer key (median of 3
runs): baseline stuffing 929,976 context tokens vs REDLINE 25,886 —
97.2% fewer — at identical 100% decision accuracy. Tokens estimated as
chars/4 of the exact context strings; method and raw results in the repo.

The learning loop shows shared memory improving quality, not just cost: a
trap type absent from the rulebook (winner assigns exclusive perpetual
rights) is missed on first contact, written to memory, promoted to shared
knowledge, and caught by a brand-new agent session facing the same clause
in different wording. Every decision replays with its evidence clause,
cited datapack entries and token cost; missing facts become ASK, never an
invented ENTER. Structured facts land in a contest_ledger table (AMP
Postgres in deployment) that agents query instead of re-reading prose.

## Submission checklist (from official page + FAQ)

- [x] Demo video v3 approved by author 2026-12-28: `demo/redline-demo-v3.mp4`
      (3:34, 1920×1080, 30fps, slide-by-slide, burned-in English captions,
      no voiceover, live Meko evidence page; upload link pending)
- [ ] Public GitHub repository (creation pending: GitHub App lacks create permission, browser step needed) with setup instructions:
      https://github.com/yousemite1226/redline-contextcon
- [x] Project presentation: `demo/presentation-v3.html` (11 slides,
      self-contained, arrow-key navigation)
- [ ] Working demo link (Pages deploy pending repo creation): https://yousemite1226.github.io/redline-contextcon/
      (static fixture run embedded via scripts/build-static.mjs, fixture
      badge labelled; live Meko needs a free account + API key, see README)
- [ ] Documentation: architecture + Meko usage + token metrics (README)
- [x] Register on HackerEarth (done; LinkedIn optional, left blank)
- [ ] Confirm HackerEarth email verification (403 earlier) before submitting
- [x] Create free Meko account + datapack, run live sync (done 2026-12-27:
      datapack `redline-contextcon-yousemite1226` created via MCP after the
      web UI kept failing — passing a fresh UUID as conversation_id to
      datapack_create breaks the fresh-account deadlock; full live sequence
      conversation → memory_add ×5 → memory_promote → context_search recall
      → artifact_put → track_token_usage → add_message ran with zero errors,
      raw log in results/meko-live.json)
- [ ] Screenshot the datapack in the Meko web UI (conversations, promoted
      lesson, artifact) as visual evidence — UI verified live 2026-12-27
      (1 datapack redline-contextcon-yousemite1226, UUID
      87b49780-fd4f-4fab-b710-daeaf5eeba45; Conversations 1, Memories 7,
      Collective Memory 5, Artifacts 1 benchmark.json); browser-session
      screenshots taken but not yet saved as a file in screenshots/
- [ ] Finalists demo live online — keep the fixture path runnable offline

## Demo video script (≤5:00)

- 0:00–0:30 Hook. "Every night my agents read 14 contest pages. 930,000
  tokens. And they still nearly entered a contest that takes your wallet."
  Show hero stats: −97.2%, 100% = 100%.
- 0:30–1:15 The problem. Scroll a brief: boilerplate, then the buried
  clause. Baseline bar vs REDLINE bar. Method in one sentence.
- 1:15–2:15 One decision replay. ChainQuest (wallet + USDC): Scout signals,
  Auditor veto citing kb-no-wallet, evidence clause, per-agent token cost.
  Then PromptProof (chat transcripts) — the trap this team refuses on
  principle.
- 2:15–3:30 Learning loop. Run it live: miss → memory_add → memory_promote
  → fresh agent catches BrandForge. This is the shared-memory story.
- 3:30–4:15 Every part of the datapack. Mapping table; ledger SQL queries;
  fixture badge honesty + live sync command.
- 4:15–5:00 Close. Numbers again, limitations in one breath (deterministic
  agents, chars/4 estimate), what an LLM in each seat would change: nothing
  about the context engineering.

## Presentation outline (8 slides)

1. Title: REDLINE — agents that remember every trap
2. The nightly burn: 930k tokens to re-read what we already know
3. Traps are clauses: fee / wallet / chat logs / region / payout / rights
4. Architecture: 4 agents, 1 datapack, handoffs through shared context
5. Benchmark: method, −97.2%, accuracy held, raw results in repo
6. Learning loop: miss → memory → promote → caught by a stranger agent
7. Every part of Meko doing a job (mapping table) + Postgres ledger
8. Limitations & next step: LLM seats, live datapack evidence, AMP ledger

## Judge's 60-second path

1. Open the demo → hero numbers (−97.2%, 100% = 100%).
2. Click ChainQuest Buildathon → replay with evidence clause.
3. Run the learning loop → ENTER miss becomes SKIP catch.
4. `npm test` → 10/10. `npm run benchmark` → same numbers, raw JSON.
