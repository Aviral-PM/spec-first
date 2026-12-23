"""The scoring process receives no mapping, prompts, logs or model metadata."""
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def read(path):
    return json.loads(path.read_text())


def run(source, inputs):
    command = ["node", "--permission", "--no-addons", "--max-old-space-size=192",
               str(ROOT / "run.js")]
    response = subprocess.run(command, input=json.dumps(dict(source=source, inputs=inputs)),
                              text=True, capture_output=True, check=True, env={
                                  "PATH": os.environ["PATH"]}, timeout=65)
    rows = json.loads(response.stdout)
    if len(rows) != len(inputs):
        raise ValueError("Missing results")
    return rows


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False)


def score(source, cases):
    rows = run(source, [c["input"] for c in cases])
    return [dict(id=c["id"], group=c["group"], **row,
                 passed="actual" in row and canonical(row["actual"]) == canonical(c["expected"]))
            for c, row in zip(cases, rows)]


def judge(folder):
    results = {}
    for task in read(ROOT / "plan/settings.json")["tasks"]:
        cases = read(ROOT / "plan" / task / "cases.json")
        for file in sorted((folder / task).glob("*.js")):
            results[file.stem] = score(file.read_text(), cases)
    return results


if __name__ == "__main__":
    print(json.dumps(judge(Path(sys.argv[1])), sort_keys=True, indent=2))
