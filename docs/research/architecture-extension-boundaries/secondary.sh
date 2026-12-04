#!/bin/sh
# Run from the bundle root with a fresh output directory.
set -eu
mkdir "$1"
out=$(cd "$1" && pwd)
fixture="$PWD/cobra-protocol"
tar xzf "$fixture/base.tar.gz" -C "$out"
cd "$out"
export GIT_CEILING_DIRECTORIES="$(dirname "$out")" GOPROXY=off GOTOOLCHAIN=local
git apply "$fixture/recovered.patch"
python3 - <<'PY'
from pathlib import Path
p = Path("command.go")
s = p.read_text()
for hook in ("PersistentPostRun", "PersistentPostRunE"):
    old = f"p.{hook}(c, args)"
    if s.count(old) != 1:
        raise SystemExit("unexpected post-hook dispatch")
    s = s.replace(old, f"p.{hook}(p, args)")
p.write_text(s)
PY
status=0
go test -count=1 -json ./... > tests.log || status=$?
test "$status" = 1
cp "$fixture/replay_public_contract_test.go" .
status=0
go test -count=1 -run '^TestReplayPublicContract$' . > probe.log || status=$?
test "$status" = 1
grep REPLAY_ORACLE_POST_TARGET probe.log
python3 - <<'PY'
import json
from pathlib import Path
events = [json.loads(line) for line in Path("tests.log").read_text().splitlines()]
failed = sorted(e["Test"] for e in events if e["Action"] == "fail" and "Test" in e)
root = "TestPersistentHookDispatch"
assert failed == [root, root + "/post_error", root + "/success"]
assert all(any(e.get("Test") == t and "post received command" in e.get("Output", "")
               for e in events) for t in failed[1:])
print(json.dumps(failed))
PY
