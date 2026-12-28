// REDLINE server: zero dependencies. `node server.mjs` then open the URL.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { fullRun } from "./lib/engine.mjs";
import { MekoClient, syncRunToMeko } from "./lib/meko.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4177);
const meko = new MekoClient();
let cachedRun = null;
const getRun = () => (cachedRun ??= fullRun());

const json = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  try {
    if (url.pathname === "/" || url.pathname === "/index.html") {
      const html = await readFile(join(here, "public", "index.html"), "utf8");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }
    if (url.pathname === "/api/state") {
      json(res, 200, {
        mode: meko.configured ? "live-meko-configured" : "fixture",
        mekoUrl: meko.url,
        datapackConfigured: Boolean(meko.datapackId),
        run: getRun(),
      });
      return;
    }
    if (url.pathname === "/api/meko/status") {
      if (!meko.configured) {
        json(res, 200, { configured: false, note: "No MEKO_API_KEY set. Fixture mode. Set MEKO_API_KEY and MEKO_DATAPACK_ID to use live Meko." });
        return;
      }
      await meko.initialize();
      const tools = await meko.listTools();
      json(res, 200, { configured: true, url: meko.url, tools });
      return;
    }
    if (url.pathname === "/api/meko/sync" && req.method === "POST") {
      if (!meko.configured) {
        json(res, 400, { error: "MEKO_API_KEY is not set; refusing to pretend a sync happened." });
        return;
      }
      const log = await syncRunToMeko(meko, getRun());
      json(res, 200, { log });
      return;
    }
    json(res, 404, { error: "not found" });
  } catch (err) {
    json(res, 500, { error: String(err.message || err) });
  }
});

server.listen(port, () => {
  console.log(`REDLINE running at http://localhost:${port}`);
  console.log(meko.configured
    ? `Live Meko configured: ${meko.url} (datapack ${meko.datapackId ? "set" : "default"})`
    : "FIXTURE MODE — NOT LIVE MEKO. Set MEKO_API_KEY + MEKO_DATAPACK_ID for live Meko.");
});
