import { test } from "node:test";
import assert from "node:assert/strict";
import { CONTESTS, LEARNING_CONTESTS } from "../lib/data.mjs";
import {
  FixtureDatapack, estimateTokens, extractSignals,
  runPipeline, runBenchmark, runLearningLoop, fullRun,
} from "../lib/engine.mjs";

test("dataset: at least 12 synthetic contests with an answer key", () => {
  assert.ok(CONTESTS.length >= 12);
  for (const c of CONTESTS) {
    assert.ok(["ENTER", "SKIP", "ASK"].includes(c.answer), c.id);
    assert.ok(c.briefText.length > 3000, `${c.id} brief should be long like a real contest page`);
  }
});

test("pipeline decisions match the answer key for every contest", () => {
  const datapack = new FixtureDatapack();
  for (const contest of CONTESTS) {
    const r = runPipeline(contest, datapack, { mode: "meko" });
    assert.equal(r.decision, contest.answer, `${contest.id}: got ${r.decision}, want ${contest.answer}`);
  }
});

test("every SKIP/ASK cites evidence from the brief itself", () => {
  const datapack = new FixtureDatapack();
  for (const contest of CONTESTS) {
    const r = runPipeline(contest, datapack, { mode: "meko" });
    if (r.decision !== "ENTER") {
      assert.ok(r.signals.length > 0, `${contest.id} must name its trap`);
      for (const s of r.signals) assert.ok(s.evidence.length > 10);
    }
  }
});

test("missing facts become ASK, never an invented ENTER", () => {
  const datapack = new FixtureDatapack();
  const ambiguous = CONTESTS.find((c) => c.id === "eligible-countries-cup");
  const unknownPayout = CONTESTS.find((c) => c.id === "mystery-prize-lab");
  assert.equal(runPipeline(ambiguous, datapack).decision, "ASK");
  assert.equal(runPipeline(unknownPayout, datapack).decision, "ASK");
});

test("token estimate is deterministic chars/4", () => {
  assert.equal(estimateTokens("12345678"), 2);
  assert.equal(estimateTokens("12345"), 2);
  assert.equal(estimateTokens(""), 0);
});

test("benchmark: Meko mode saves >80% context at equal accuracy", () => {
  const b = runBenchmark(3);
  assert.equal(b.rounds.length, 3);
  assert.ok(b.median.savedPct > 80, `saved ${b.median.savedPct}%`);
  assert.equal(b.median.mekoAccuracy, 1);
  assert.equal(b.median.baselineAccuracy, 1);
  assert.ok(b.median.mekoTokens < b.median.baselineTokens);
});

test("learning loop: miss -> memory -> promote -> fresh agent catches it", () => {
  const loop = runLearningLoop();
  assert.equal(loop.before.decision, "ENTER", "first pass must miss the unknown trap");
  assert.equal(loop.after.decision, "SKIP", "fresh agent must catch it via shared memory");
  assert.equal(loop.steps.length, 4);
  const promoted = loop.datapack.knowledge.find((k) => k.id.startsWith("mem-"));
  assert.ok(promoted, "lesson must end up in shared knowledge");
  assert.ok(loop.after.retrievedIds.includes(promoted.id), "fresh agent must retrieve the promoted lesson");
});

test("signal extraction finds the exclusive-rights trap in both wordings", () => {
  for (const c of LEARNING_CONTESTS) {
    assert.ok(extractSignals(c).some((s) => s.signal === "exclusive-rights"), c.id);
  }
});

test("fixture datapack: promote moves memory to knowledge, artifacts are content-addressed", () => {
  const dp = new FixtureDatapack();
  const mem = dp.memoryAdd("lesson text", "agent-x", ["exclusive-rights"]);
  assert.equal(dp.snapshot().memory.length, 1);
  dp.memoryPromote(mem.id);
  assert.equal(dp.snapshot().memory.length, 0);
  assert.ok(dp.snapshot().knowledge.some((k) => k.id === mem.id));
  const a1 = dp.artifactPut("r.md", "hello");
  const a2 = dp.artifactPut("r.md", "hello");
  assert.equal(a1.hash, a2.hash);
  assert.equal(dp.artifacts.length, 1);
});

test("full run: ledger queries and datapack state are populated", () => {
  const run = fullRun();
  assert.equal(run.results.length, CONTESTS.length);
  assert.ok(run.ledger.rows.length === CONTESTS.length);
  assert.ok(run.ledger.queries.every((q) => Array.isArray(q.result)));
  assert.ok(run.datapack.artifacts.length >= 1);
  assert.ok(run.datapack.tokenLog.length >= CONTESTS.length);
});
