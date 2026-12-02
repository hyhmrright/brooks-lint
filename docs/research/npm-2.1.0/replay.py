"""Replay the public npm 2.1.0 acceptance cases in a fresh project."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
PROMPT = (
    "$brooks-verify Check shipping_bug.py and shipping_fix.py against shipping.contract.json. "
    "Use the installed .codex/skills/brooks-verify guide and unchanged checker, invoking it "
    "separately for each input. Save each JSON output as bug.json or fix.json. Replay both "
    "Lean certificates. Report original exit codes, statuses and witness. Leave inputs unchanged. "
    "This is a disposable validation directory. Do not commit or push anything."
)


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def install(project):
    def run(*args, **kwargs):
        return subprocess.run(args, cwd=project, check=True, **kwargs)

    for name in ("package.json", "package-lock.json"):
        shutil.copyfile(HERE / name, project / name)
    run("npm", "ci", "--cache", str(project / "cache"), "--registry=https://registry.npmjs.org",
        "--ignore-scripts", "--no-audit", "--no-fund")
    cli = str(project / "node_modules/.bin/brooks-lint")
    require(run(cli, "--version", capture_output=True, text=True).stdout.strip() == "2.1.0", "Wrong CLI version")
    run(cli, "install", "codex", "--project")


def replay_shipping(project, use_codex):
    for name in ("shipping_bug.py", "shipping_fix.py", "shipping.contract.json"):
        shutil.copyfile(HERE / name, project / name)
    checker = Path(".codex/skills/brooks-verify/scripts/lean_review.py")
    checker_digest = "fd9b7b62816a29d0bdcc3a42ea3693b5d08925225b1b0a0904c629d7e7243f76"
    require(hashlib.sha256((project / checker).read_bytes()).hexdigest() == checker_digest, "Installed checker differs")
    if use_codex:
        subprocess.run(["git", "init", "-q"], cwd=project, check=True)
        subprocess.run(["codex", "exec", "--ephemeral", "--sandbox", "workspace-write", PROMPT], cwd=project, check=True)

    for case, exit_code in (("bug", 1), ("fix", 0)):
        source = f"shipping_{case}.py"
        expected = json.loads((HERE / f"{case}.json").read_text())
        result = subprocess.run([sys.executable, "-I", checker, source, "shipping.contract.json"],
                                cwd=project, capture_output=True, text=True)
        require(result.returncode == exit_code, f"{source}: exit {result.returncode}, {result.stdout} {result.stderr}")
        require(json.loads(result.stdout) == expected, f"{source}: checker output differs from release record")
        if use_codex:
            actual = json.loads((project / f"{case}.json").read_text())
            # Codex may run the checker from the project or from the installed skill.
            target = (project / source).resolve()
            bases = (project, project / checker.parent, project / checker.parent.parent)
            require(any((base / actual["source"]).resolve() == target for base in bases),
                    f"{source}: Codex checked a different input")
            actual["source"] = source
            require(actual == expected, f"{source}: Codex output differs from release record")
        certificate = HERE / f"{case}.lean"
        require(certificate.read_bytes() == expected["lean_certificate"].encode(), f"{case}: certificate differs")
        subprocess.run(["lean", certificate], cwd=project, check=True)
        print(f"{source}: {expected['status']}, checker exit {exit_code}, Lean replay exit 0", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--codex", action="store_true", help="also run a signed-in Codex CLI on the installed skill")
    parser.add_argument("--case", choices=("shipping", "001"), default="shipping")
    args = parser.parse_args()
    if args.codex and args.case != "shipping":
        parser.error("--codex is available for the shipping example")
    with tempfile.TemporaryDirectory(prefix="brooks-npm-acceptance-") as temp:
        project = Path(temp)
        install(project)
        if args.case == "001":
            checker = project / ".codex/skills/brooks-verify/scripts/verify_batch.py"
            subprocess.run([sys.executable, "-I", HERE.parent / "logic-lens-001/replay.py",
                            "--installed-checker", checker,
                            "1f42670f9aa7890d8794ca873f4d78299b622cb9ba740413399f6550cfa082f1"],
                           cwd=project, check=True)
        else:
            replay_shipping(project, args.codex)
