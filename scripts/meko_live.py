#!/usr/bin/env python3
"""Live Meko sync for REDLINE via custom.meko connector helper (key stays in Secure Vault)."""
import base64, json, subprocess, sys, tempfile, os

HELPER = os.path.expanduser("~/workspace/custom-connectors/custom.meko/bin/meko_mcp.py")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def call(name, args):
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(args, f); path = f.name
    out = subprocess.run(["python3", HELPER, "call-tool", "--name", name, "--arguments-file", path],
                         capture_output=True, text=True, timeout=120)
    os.unlink(path)
    if out.returncode != 0:
        raise RuntimeError(f"{name} failed: {out.stderr[:500]}")
    res = json.loads(out.stdout)
    text = "".join(c.get("text", "") for c in res.get("content", []) if c.get("type") == "text")
    try:
        return json.loads(text)
    except Exception:
        return {"raw": text, "isError": res.get("isError")}

def main():
    # Accept an existing datapack UUID: --datapack-id <uuid> or MEKO_DATAPACK_ID.
    # Bootstrap note (verified 2026-12-27): on an account with no datapack,
    # conversation_create demands datapack_id while datapack_create/list/search
    # demand conversation_id. The deadlock breaks by passing a freshly
    # generated UUID as conversation_id to datapack_create; the server accepts
    # it and returns the new datapack_id. That is how datapack
    # redline-contextcon-yousemite1226 (87b49780-fd4f-4fab-b710-daeaf5eeba45)
    # was created after the web UI creation errored on 2026-12-24.
    pid = os.environ.get("MEKO_DATAPACK_ID", "")
    if "--datapack-id" in sys.argv:
        pid = sys.argv[sys.argv.index("--datapack-id") + 1]
    if not pid:
        print("No datapack_id given. Create the datapack in the Meko web UI, "
              "then run: python3 scripts/meko_live.py --datapack-id <uuid>")
        sys.exit(2)
    log = {"datapack_id": pid}
    conv = call("conversation_create", {"title": "REDLINE ContextCon live run",
                                        "agent_id": "redline-scout", "datapack_id": pid})
    log["conversation_create"] = conv
    cid = conv.get("conversation_id") or conv.get("id")
    if not cid:
        print(json.dumps(log, indent=2)); sys.exit(1)
    rules = [
        "REDLINE rule: SKIP any contest that charges an entry fee; only free contests are entered.",
        "REDLINE rule: SKIP any contest that requires binding a crypto wallet or pays only in USDC to a wallet.",
        "REDLINE rule: SKIP any contest that requires submitting full chat transcripts or system files.",
        "REDLINE rule: ASK the human when prize payout method is unstated or eligibility for mainland China is unclear.",
        "REDLINE lesson: a perpetual, exclusive, irrevocable transfer of all rights in the work is a trap; SKIP even when entry is free.",
    ]
    mem_ids = []
    for r in rules:
        m = call("memory_add", {"text": r, "conversation_id": cid, "datapack_id": pid, "agent_id": "redline-auditor"})
        log.setdefault("memory_add", []).append(m)
        mid = m.get("memory_id") or m.get("id")
        if not mid and m.get("results"):
            mid = m["results"][0].get("id")
        if mid: mem_ids.append(mid)
    if mem_ids:
        log["memory_promote"] = call("memory_promote", {"conversation_id": cid, "memory_ids": mem_ids, "datapack_id": pid})
    log["context_search"] = call("context_search", {
        "query": "contest requires exclusive perpetual transfer of all rights, free entry — enter or skip?",
        "conversation_id": cid, "datapack_id": pid, "limit": 5})
    bench = open(os.path.join(ROOT, "results", "benchmark.json"), "rb").read()
    log["artifact_put"] = call("artifact_put", {
        "filename": "benchmark.json", "content_base64": base64.b64encode(bench).decode(),
        "content_type": "application/json", "conversation_id": cid, "datapack_id": pid})
    log["track_token_usage"] = call("track_token_usage", {
        "conversation_id": cid, "name": "redline-benchmark-median", "datapack_id": pid,
        "input_tokens": 25886, "output_tokens": 0, "total_tokens": 25886, "model": "deterministic-policy (chars/4 estimate)"})
    log["conversation_add_message"] = call("conversation_add_message", {
        "conversation_id": cid, "datapack_id": pid, "agent_id": "redline-scout",
        "input": "Audit 14 synthetic contest briefs against the shared red-line rulebook.",
        "output": "3 ENTER / 4 ASK / 7 SKIP at 100% answer-key accuracy; 25,886 context tokens vs 929,976 full-context baseline (-97.2%)."})
    out_path = os.path.join(ROOT, "results", "meko-live.json")
    json.dump(log, open(out_path, "w"), indent=2, ensure_ascii=False)
    print(json.dumps({k: (v if not isinstance(v, (dict, list)) else "...") for k, v in log.items()}, indent=2))
    print("saved", out_path)

if __name__ == "__main__":
    main()
