// Build docs/index.html: static GitHub Pages demo with the fixture run
// embedded, so judges can open it with no server. Honest fixture badge kept.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fullRun } from "../lib/engine.mjs";
const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
const state = { mode: "fixture", mekoUrl: "https://mcp.mekodata.ai/mcp", datapackConfigured: false, run: fullRun() };
const embedded = html.replace(
  'const res = await fetch("/api/state");\n  STATE = await res.json();',
  `STATE = ${JSON.stringify(state)}; // embedded fixture run (static demo)`);
if (embedded === html) throw new Error("fetch hook not found");
await mkdir(new URL("../docs", import.meta.url), { recursive: true });
await writeFile(new URL("../docs/index.html", import.meta.url), embedded);
console.log("docs/index.html written", embedded.length, "bytes");
