// Runs the baseline-vs-Meko benchmark and writes raw results to results/benchmark.json
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runBenchmark } from "../lib/engine.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const result = runBenchmark(3);
await mkdir(join(here, "..", "results"), { recursive: true });
await writeFile(join(here, "..", "results", "benchmark.json"), JSON.stringify(result, null, 2));
const m = result.median;
console.log(`Baseline context tokens (median of 3): ${m.baselineTokens.toLocaleString()}`);
console.log(`REDLINE + Meko context tokens:         ${m.mekoTokens.toLocaleString()}`);
console.log(`Saved: ${m.savedPct}%  |  Accuracy baseline ${m.baselineAccuracy} vs meko ${m.mekoAccuracy}`);
console.log("Raw results: results/benchmark.json");
