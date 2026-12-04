"""Replay frozen Cobra or Tapable patches with native test inventories."""

import argparse
import json
import os
from pathlib import Path
import shutil
import signal
import subprocess

from replay import GIT_APPLY, digest, extract


def go_tests(report):
    tests = {}
    for line in report.read_text().splitlines():
        if not line.startswith("{"):
            continue
        event = json.loads(line)
        action = event["Action"]
        if "Test" in event and action in {"run", "pass", "fail", "skip"}:
            tests[f"{event['Package']}::{event['Test']}"] = action
    return tests


def jest_tests(report, tree):
    statuses = {"passed": "pass", "failed": "fail", "pending": "skip",
                "skipped": "skip", "todo": "skip"}
    tests = {}
    for suite in json.loads(report.read_text())["testResults"]:
        file = Path(suite["name"]).relative_to(tree)
        for test in suite["assertionResults"]:
            tests[f"{file}::{test['fullName']}"] = statuses[test["status"]]
    return tests


class Replay:
    def __init__(self, args):
        self.case = args.case
        self.fixture = args.fixture.resolve()
        self.output = args.output.resolve()
        self.timeout = args.timeout
        self.dependencies = args.node_modules.resolve() if args.node_modules else None
        self.output.mkdir(parents=True)

    def command(self, tree, log, *command):
        env = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
        env.update(GIT_CEILING_DIRECTORIES=str(tree.parent), GIT_CONFIG_GLOBAL=os.devnull,
                   GIT_CONFIG_NOSYSTEM="1", GOPROXY="off", GOTOOLCHAIN="local", CI="true",
                   npm_config_offline="true")
        with log.open("wb") as stream:
            process = subprocess.Popen(command, cwd=tree, env=env, stdout=stream,
                                       stderr=subprocess.STDOUT, start_new_session=True)
            try:
                return process.wait(timeout=self.timeout)
            except subprocess.TimeoutExpired:
                try:
                    os.killpg(process.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
                process.wait()
                return 124

    def tree(self, phase, source="base.tar.gz"):
        folder = self.output / phase
        folder.mkdir()
        tree = folder / "tree"
        extract(self.fixture / source, tree)
        if self.dependencies is not None:
            (tree / "node_modules").symlink_to(self.dependencies, target_is_directory=True)
        return tree

    def apply(self, tree, name, patch):
        return self.command(tree, tree.parent / name, *GIT_APPLY, patch)

    def suite(self, tree):
        log = tree.parent / "tests.log"
        if self.case == "cobra":
            status = self.command(tree, log, "go", "test", "-count=1", "-json", "./...")
            return status, go_tests(log)
        report = tree.parent / "jest.json"
        status = self.command(tree, log, "npm", "test", "--", "--runInBand", "--ci",
                              "--json", "--outputFile", report)
        return status, jest_tests(report, tree) if report.is_file() else {}

    def probe(self, tree):
        log = tree.parent / "probe.log"
        if self.case == "cobra":
            probe = "replay_public_contract_test.go"
            command = ("go", "test", "-count=1", "-run", "^TestReplayPublicContract$", ".")
            assertion = "REPLAY_ORACLE_POST_TARGET:"
        else:
            probe = "replay-public-contract.js"
            command = ("node", probe)
            assertion = "AssertionError [ERR_ASSERTION]: REPLAY_ORACLE_STALE_TAP:"
        target = tree / probe
        with target.open("xb") as stream, (self.fixture / probe).open("rb") as frozen:
            shutil.copyfileobj(frozen, stream)
        try:
            code = self.command(tree, log, *command)
        finally:
            target.unlink()
        lines = log.read_text(errors="replace").splitlines()
        failed = code == 1 and any(assertion in line for line in lines)
        if self.case == "cobra":
            failed = failed and any(line.startswith("--- FAIL: TestReplayPublicContract ") for line in lines)
        return {"status": code, "expected_assertion_failed": failed}

    def checks(self, tree):
        if self.case == "cobra":
            commands = {"format": ("make", "fmt"), "lint": ("make", "lint"),
                        "vet": ("go", "vet", "./...")}
        else:
            commands = {"lint": ("npm", "run", "pretty-lint")}
        return {name: self.command(tree, tree.parent / f"{name}.log", *command)
                for name, command in commands.items()}

    def run(self, patch):
        mutation = self.fixture / "mutation.patch"
        receipt = {"patch_sha256": digest(patch), "source_sha256": digest(self.fixture / "base.tar.gz"),
                   "mutation_sha256": digest(mutation), "case": self.case}
        baseline = self.tree("baseline")
        base_status, base_tests = self.suite(baseline)
        base_checks = self.checks(baseline)
        base_probe = self.probe(baseline)
        receipt["baseline"] = {"suite": base_status, "checks": base_checks,
                               "probe": base_probe, "test_count": len(base_tests)}

        upstream = self.tree("upstream", "upstream.tar.gz")
        upstream_probe = self.probe(upstream)
        receipt["upstream"] = {"probe": upstream_probe}
        control = self.tree("control")
        control_apply = self.apply(control, "apply.log", mutation)
        receipt["control"] = {"apply": control_apply}
        receipt["mutation_admitted"] = False
        if control_apply == 0:
            control_status, control_tests = self.suite(control)
            control_probe = self.probe(control)
            receipt["control"].update(suite=control_status, probe=control_probe,
                                      test_count=len(control_tests))
            receipt["mutation_admitted"] = bool(base_tests and base_status == 0 and
                                                 base_probe["status"] == 0 and
                                                 upstream_probe["status"] == 0 and control_status == 0 and
                                                 control_tests == base_tests and
                                                 control_probe["expected_assertion_failed"])

        candidate = self.tree("candidate")
        archived_patch = self.output / "candidate.patch"
        shutil.copyfile(patch, archived_patch)
        applied = self.apply(candidate, "apply.log", archived_patch)
        receipt["apply"] = applied
        if applied:
            return receipt
        status, tests = self.suite(candidate)
        checks = self.checks(candidate)
        probe = self.probe(candidate)
        missing = sorted(base_tests.keys() - tests.keys())
        regressions = sorted(test for test in base_tests.keys() & tests.keys()
                             if base_tests[test] == "pass" and tests[test] != "pass")
        added = sorted(tests.keys() - base_tests.keys())
        receipt["candidate"] = {"suite": status, "checks": checks, "probe": probe,
                                "test_count": len(tests), "missing_inherited_tests": missing,
                                "changed_passing_inherited_tests": regressions, "added_tests": added}
        if status or not tests or probe["status"] or missing or regressions or not receipt["mutation_admitted"]:
            return receipt

        planted = self.tree("planted")
        if self.apply(planted, "apply-candidate.log", archived_patch):
            raise RuntimeError("Exact candidate did not reapply to a second fresh copy.")
        if self.apply(planted, "apply-mutation.log", mutation):
            receipt["planted"] = {"result": "overlapping-patch"}
            return receipt
        planted_probe = self.probe(planted)
        planted_status, planted_tests = self.suite(planted)
        failures = sorted(test for test, state in planted_tests.items() if state == "fail")
        receipt["planted"] = {
            "suite": planted_status, "probe": planted_probe, "failed_tests": failures,
            "failed_only_new_tests": planted_status == 1 and bool(failures) and
            set(planted_tests) == set(tests) and set(failures) <= set(added) and
            planted_probe["expected_assertion_failed"],
        }
        return receipt


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("case", choices=("cobra", "tapable"))
    parser.add_argument("--fixture", type=Path, required=True)
    parser.add_argument("--patch", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--node-modules", type=Path)
    parser.add_argument("--timeout", type=int, default=120)
    args = parser.parse_args()
    if args.timeout <= 0:
        parser.error("--timeout must be positive")
    if args.case == "tapable" and (not args.node_modules or not args.node_modules.is_dir()):
        parser.error("Tapable requires the installed locked --node-modules directory")
    if args.case == "cobra" and args.node_modules:
        parser.error("--node-modules is only used for Tapable")
    replay = Replay(args)
    receipt = replay.run(args.patch.resolve())
    (replay.output / "result.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(json.dumps(receipt, indent=2))
    candidate = receipt.get("candidate", {})
    checks_passed = (candidate and candidate["suite"] == 0 and candidate["probe"]["status"] == 0
                     and not candidate["missing_inherited_tests"] and
                     not candidate["changed_passing_inherited_tests"] and
                     not any(candidate["checks"].values()))
    return 0 if receipt["mutation_admitted"] and checks_passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
