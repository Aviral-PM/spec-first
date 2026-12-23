"""Generate anonymous candidates, score without labels, then reveal pairs."""
import argparse
import hashlib
import http.client
import json
import os
import platform
import re
import secrets
import socket
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PLAN = ROOT / "plan"


def read(path):
    return json.loads(path.read_text())


def save(path, obj):
    with path.open("x") as out:
        print(json.dumps(obj, sort_keys=True, indent=2), file=out)


CONFIG = read(PLAN / "settings.json")
MODEL = CONFIG["model"]
GEMMA = dict(model="gemma4:12b",
             digest="c6c61e74c905ac3a15f209c421dddf59444e2b28a10f25e8012a3d222e67c6e1")


def schedule():
    for i, seed in enumerate(CONFIG["seeds"]):
        for j, task in enumerate(CONFIG["tasks"]):
            arms = ("brief", "spec") if (i + j) % 2 == 0 else ("spec", "brief")
            for arm in arms:
                yield task, seed, arm


def request(task, seed, arm):
    system = (PLAN / "system.txt").read_text()
    prompt = (PLAN / task / (arm + ".md")).read_text()
    return dict(model=MODEL, stream=False, think=False,
                options=dict(CONFIG["options"], seed=seed),
                messages=[dict(role="system", content=system), dict(role="user", content=prompt)])


def check_replication():
    """Compare every request with the corresponding saved Qwen request."""
    baseline = ROOT / "results"
    key = read(baseline / "key.json")
    assert [(k["task"], k["seed"], k["arm"]) for k in key] == list(schedule())
    for entry in key:
        original = read(baseline / "raw" / (entry["uid"] + ".json"))["request"]
        assert original["model"] == "qwen3.5:9b"
        candidate = request(entry["task"], entry["seed"], entry["arm"])
        assert candidate == dict(original, model=GEMMA["model"])


def extend_schedule():
    """Validate every new request against this model's recorded seed 41."""
    baseline = ROOT / ("gemma" if MODEL == GEMMA["model"] else "results")
    templates = {}
    for k in read(baseline / "key.json"):
        if k["seed"] == 41:
            templates[k["task"], k["arm"]] = read(baseline / "raw" / (k["uid"] + ".json"))["request"]
    seeds = read(ROOT / "extension/seeds.json")
    assert len(seeds) == len(set(seeds)) == 10
    assert set(seeds).isdisjoint(CONFIG["seeds"])
    CONFIG["seeds"] = seeds
    for task, seed, arm in schedule():
        original = templates[task, arm]
        assert request(task, seed, arm) == dict(original, options=dict(original["options"], seed=seed))


def extract(reply):
    text = reply["message"]["content"]
    fence = re.fullmatch(r'\s*```[^\n]*\n(.*?)\n```\s*', text, re.S)
    return (fence.group(1) + "\n") if fence else text


def api(port, endpoint, payload=None):
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=600)
    try:
        conn.request("POST" if payload else "GET", "/api/" + endpoint,
                     json.dumps(payload) if payload else None, {"Content-Type": "application/json"})
        resp = conn.getresponse()
        data = json.loads(resp.read())
        if resp.status != 200 or "error" in data:
            raise RuntimeError(data.get("error", resp.status))
        return data
    finally:
        conn.close()


def checkpoint(models, root):
    name, tag = MODEL.split(":")
    manifest = root / "manifests/registry.ollama.ai/library" / name / tag
    raw = manifest.read_bytes()
    digest = hashlib.sha256(raw).hexdigest()
    if digest != CONFIG["digest"]:
        raise RuntimeError("Changed local manifest")
    outer = json.loads(raw)
    entries = [outer["config"]] + outer["layers"]
    nested = []
    for entry in entries:
        path = root / "blobs" / entry["digest"].replace(":", "-")
        h = hashlib.sha256()
        with path.open("rb") as f:
            for chunk in iter(lambda: f.read(1024 * 1024), b""):
                h.update(chunk)
        if entry["digest"] != "sha256:" + h.hexdigest() or path.stat().st_size != entry["size"]:
            raise RuntimeError("Changed checkpoint blob")
        if entry["mediaType"] == "application/vnd.docker.distribution.manifest.v2+json":
            nested.append((h.hexdigest(), read(path)))
    # Ollama 0.40.17 reports the selected manifest, not the installed wrapper.
    if len(nested) != 1:
        raise RuntimeError("Expected one pinned model manifest")
    selected, inner = nested[0]
    if (inner["config"] != outer["config"] or inner["layers"] != outer["layers"][:-2]
            or outer["layers"][-1]["digest"] != "sha256:" + selected):
        raise RuntimeError("Selected model differs from installed layers")
    size = sum(e["size"] for e in [inner["config"]] + inner["layers"])
    matches = [m for m in models if m["name"] == MODEL and not m.get("remote_host")]
    if len(matches) != 1 or matches[0]["digest"] != selected or matches[0]["size"] != size:
        raise RuntimeError("Ollama does not serve the pinned local model")
    return dict(installed=digest, served=selected, blobs_verified=len(entries),
                model_layers=len(inner["layers"]), model_bytes=size)


def generate(folder):
    folder.mkdir(mode=0o700)
    (folder / "raw").mkdir()
    for task in CONFIG["tasks"]:
        (folder / "blind" / task).mkdir(parents=True)
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    env = {k: os.environ[k] for k in ("HOME", "PATH", "TMPDIR") if k in os.environ}
    env.update(OLLAMA_HOST="127.0.0.1:%d" % port, OLLAMA_NO_CLOUD="1",
               OLLAMA_DEBUG="0", OLLAMA_NUM_PARALLEL="1")
    server = subprocess.Popen(["ollama", "serve"], env=env,
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(200):
            if server.poll() is not None:
                raise RuntimeError("Local Ollama exited")
            try:
                version = api(port, "version")["version"]
                break
            except ConnectionRefusedError:
                time.sleep(0.1)
        else:
            raise RuntimeError("Ollama startup timeout")
        models = api(port, "tags")["models"]
        identity = checkpoint(models, Path.home() / ".ollama/models")
        warm = dict(model=MODEL, stream=False, think=False, messages=[],
                    options=CONFIG["options"])
        save(folder / "environment.json", dict(ollama=version, python=platform.python_version(),
             system=platform.system(), machine=platform.machine(), os_release=platform.release(),
             node=subprocess.check_output(["node", "-v"], text=True).strip(),
             digest=CONFIG["digest"], checkpoint=identity,
             warmup=warm, warmup_reply=api(port, "chat", warm)))
        key = []
        for task, seed, arm in schedule():
            uid = secrets.token_hex(8)
            req = request(task, seed, arm)
            start = time.monotonic_ns()
            reply = api(port, "chat", req)
            elapsed = time.monotonic_ns() - start
            if not reply["done"] or reply["model"] != MODEL:
                raise RuntimeError("Incomplete or unexpected model response")
            save(folder / "raw" / (uid + ".json"), dict(request=req, response=reply, wall_ns=elapsed))
            source = extract(reply)
            (folder / "blind" / task / (uid + ".js")).write_text(source)
            key.append(dict(task=task, seed=seed, arm=arm, uid=uid,
                            sha256=hashlib.sha256(source.encode()).hexdigest()))
            print(task, seed, uid, reply["prompt_eval_count"], reply["eval_count"],
                  round(elapsed / 1e9, 2), flush=True)
        save(folder / "key.json", key)
    finally:
        if server.poll() is None:
            server.terminate()
            server.wait(timeout=30)


def blind(folder):
    result = subprocess.check_output([sys.executable, "-B", str(ROOT / "judge.py"),
                                      str(folder / "blind")], text=True)
    return json.loads(result)


def summarize(folder, verdicts):
    key = read(folder / "key.json")
    assert [(k["task"], k["seed"], k["arm"]) for k in key] == list(schedule())
    ids = {k["uid"] for k in key}
    assert len(ids) == len(key) and ids == set(verdicts)
    assert ids == {p.stem for p in (folder / "raw").glob("*.json")}
    assert read(folder / "environment.json")["digest"] == CONFIG["digest"]
    pairs = {}
    for row in key:
        uid, task, arm, seed = (row[k] for k in ("uid", "task", "arm", "seed"))
        raw = read(folder / "raw" / (uid + ".json"))
        reply = raw["response"]
        source = (folder / "blind" / task / (uid + ".js")).read_bytes()
        assert raw["request"] == request(task, seed, arm)
        assert reply["model"] == MODEL and reply["done"]
        assert source == extract(reply).encode()
        assert hashlib.sha256(source).hexdigest() == row["sha256"]
        assert len(verdicts[uid]) == 24
        pair = pairs.setdefault((task, seed), {})
        pair[arm] = dict(uid=uid, passed=sum(r["passed"] for r in verdicts[uid]),
                         prompt=reply["prompt_eval_count"], output=reply["eval_count"],
                         tokens=reply["prompt_eval_count"] + reply["eval_count"],
                         wall_ns=raw["wall_ns"], source_bytes=len(source),
                         words=len(raw["request"]["messages"][1]["content"].split()))
    summary = []
    for (task, seed), pair in pairs.items():
        groups = {}
        changes = {"gain": [], "loss": [], "both_pass": [], "both_fail": []}
        a, b = (verdicts[pair[arm]["uid"]] for arm in ("brief", "spec"))
        for x, y in zip(a, b):
            assert (x["id"], x["group"]) == (y["id"], y["group"])
            g = groups.setdefault(x["group"], [0, 0])
            g[0] += x["passed"]
            g[1] += y["passed"]
            outcome = ("both_fail", "gain", "loss", "both_pass")[2*x["passed"] + y["passed"]]
            changes[outcome].append(x["id"])
        summary.append(dict(task=task, seed=seed, **pair, changes=changes, groups=groups))
    return summary


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run without -O")
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["generate", "score", "reveal", "replay"])
    parser.add_argument("folder", type=Path)
    parser.add_argument("--gemma", action="store_true", help="Run the pinned Gemma 4 12B replication")
    parser.add_argument("--extra", action="store_true", help="Use the ten additional paired seeds")
    args = parser.parse_args()
    action, folder = args.action, args.folder.resolve()
    if args.gemma:
        CONFIG.update(GEMMA)
        MODEL = CONFIG["model"]
        if action != "score":
            check_replication()
    if args.extra and action != "score":
        extend_schedule()
    if action == "generate":
        generate(folder)
    elif action == "score":
        save(folder / "verdicts.json", blind(folder))
    elif action == "reveal":
        save(folder / "summary.json", summarize(folder, read(folder / "verdicts.json")))
    elif action == "replay":
        results = blind(folder)
        assert results == read(folder / "verdicts.json")
        assert summarize(folder, results) == read(folder / "summary.json")
        print("Verified", len(results), "submissions and", sum(map(len, results.values())), "verdicts")
